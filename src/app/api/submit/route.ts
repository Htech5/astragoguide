import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { countRecentAttempts, recordAttempt } from "@/lib/rate-limit";
import { requireRole, SessionError } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import {
  computeFit,
  computeVrc,
  finalStatus,
  parseTemperature,
  temperatureNote,
  temperatureScore,
  type Score,
  type ScoredItem,
} from "@/lib/scoring";

const MAX_BODY_BYTES = 200_000;
const SUBMIT_LIMIT = 20; // per karyawan per 15 menit
const SUBMIT_WINDOW_MINUTES = 15;

const BodySchema = z.object({
  name: z.string().trim().min(1).max(100),
  position: z.string().trim().min(1).max(100),
  branchId: z.string().min(1).max(50),
  vehicleType: z.enum(["MOTOR", "MOBIL"]),
  temperature: z.union([z.string(), z.number()]),
  answers: z.record(z.string(), z.union([z.literal(0), z.literal(1), z.literal(2)])),
});

export async function POST(req: Request) {
  let session;
  try {
    session = await requireRole("EMPLOYEE");
  } catch (e) {
    const status = e instanceof SessionError ? e.status : 500;
    return NextResponse.json(
      { error: "Hanya akun karyawan yang dapat mengirim form." },
      { status },
    );
  }

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Data terlalu besar." }, { status: 413 });
  }

  const rateKey = `submit|${session.userId}`;
  if ((await countRecentAttempts(rateKey, SUBMIT_WINDOW_MINUTES)) >= SUBMIT_LIMIT) {
    return NextResponse.json(
      { error: "Terlalu banyak pengiriman. Coba lagi beberapa menit lagi." },
      { status: 429 },
    );
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(parsedBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Data form tidak lengkap atau tidak valid." }, { status: 400 });
  }
  const body = parsed.data;

  const temperature = parseTemperature(body.temperature);
  if (temperature === null) {
    return NextResponse.json(
      { error: "Suhu tubuh harus berada di rentang 30,0 sampai 45,0 °C." },
      { status: 400 },
    );
  }

  const branch = await prisma.branch.findFirst({
    where: { id: body.branchId, isActive: true },
    select: { id: true, name: true, city: true },
  });
  if (!branch) {
    return NextResponse.json({ error: "Cabang tidak ditemukan atau tidak aktif." }, { status: 400 });
  }

  const vrcSection = body.vehicleType === "MOTOR" ? "VRC_MOTOR" : "VRC_MOBIL";
  const questions = await prisma.question.findMany({
    where: { isActive: true, section: { in: [vrcSection, "FIT_A", "FIT_C"] } },
    orderBy: [{ section: "asc" }, { sortOrder: "asc" }],
  });

  const missing = questions.find((q) => body.answers[q.id] === undefined);
  if (missing) {
    return NextResponse.json(
      { error: `Pertanyaan "${missing.text}" belum dijawab.` },
      { status: 400 },
    );
  }

  const labelFor = (q: (typeof questions)[number], score: Score) =>
    score === 2 ? q.label2 : score === 1 ? q.label1 : q.label0;

  const vrcQuestions = questions.filter((q) => q.section === vrcSection);
  const fitQuestions = questions.filter((q) => q.section === "FIT_A" || q.section === "FIT_C");

  const settings = await getSettings();
  const tempScore = temperatureScore(temperature, settings.temp);

  const vrcItems: ScoredItem[] = vrcQuestions.map((q) => ({
    label: q.text,
    score: body.answers[q.id] as Score,
    isCritical: q.isCritical,
  }));

  const fitItems: ScoredItem[] = [
    ...fitQuestions
      .filter((q) => q.section === "FIT_A")
      .map((q) => ({
        label: q.text,
        score: body.answers[q.id] as Score,
        isCritical: q.isCritical,
      })),
    { label: "Suhu tubuh", score: tempScore, isCritical: true },
    ...fitQuestions
      .filter((q) => q.section === "FIT_C")
      .map((q) => ({
        label: q.text,
        score: body.answers[q.id] as Score,
        isCritical: q.isCritical,
      })),
  ];

  const vrc = computeVrc(vrcItems, settings.vrc);
  const fit = computeFit(fitItems, settings.fit);
  const final = finalStatus(vrc.status, fit.status);

  const submission = await prisma.submission.create({
    data: {
      name: body.name,
      position: body.position,
      branchId: branch.id,
      branchNameSnapshot: branch.name,
      citySnapshot: branch.city,
      vehicleType: body.vehicleType,
      createdById: session.userId,
      vrcScore: vrc.score,
      vrcMax: vrc.max,
      vrcPercent: vrc.percent,
      vrcStatus: vrc.status,
      vrcReason: vrc.reason,
      fitScore: fit.score,
      fitMax: fit.max,
      fitStatus: fit.status,
      fitReason: fit.reason,
      finalStatus: final,
      temperature,
      temperatureScore: tempScore,
      answers: {
        create: [
          ...vrcQuestions.map((q, index) => ({
            questionId: q.id,
            section: q.section,
            questionTextSnapshot: q.text,
            optionLabelSnapshot: labelFor(q, body.answers[q.id] as Score),
            score: body.answers[q.id] as Score,
            isCriticalSnapshot: q.isCritical,
            sortOrder: index + 1,
          })),
          ...fitQuestions.map((q, index) => ({
            questionId: q.id,
            section: q.section,
            questionTextSnapshot: q.text,
            optionLabelSnapshot: labelFor(q, body.answers[q.id] as Score),
            score: body.answers[q.id] as Score,
            isCriticalSnapshot: q.isCritical,
            sortOrder: index + 1,
          })),
        ],
      },
    },
    select: { id: true },
  });

  await recordAttempt(rateKey);

  return NextResponse.json({
    id: submission.id,
    tempNote: temperatureNote(temperature, settings.temp),
  });
}
