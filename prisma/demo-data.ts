/**
 * Mengisi submission contoh agar dashboard bisa diuji.
 * Jalankan: npm run db:demo -- [jumlah]
 * Hapus kembali dengan: npm run db:demo -- bersihkan
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { normalizeSslMode } from "../src/lib/pg-url";
import {
  computeFit,
  computeVrc,
  finalStatus,
  temperatureScore,
  type Score,
  type ScoredItem,
} from "../src/lib/scoring";

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionString) throw new Error("DIRECT_URL atau DATABASE_URL wajib diatur di .env");
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: normalizeSslMode(connectionString) }),
});

const NAMES = [
  "Rizky Pramudya",
  "Dinda Larasati",
  "Bagus Wicaksono",
  "Nadia Pertiwi",
  "Fajar Nugroho",
  "Intan Maheswari",
  "Yoga Prasetyo",
  "Salsabila Rahma",
  "Reza Alfarizi",
  "Melati Anggraini",
  "Hendra Kurniawan",
  "Citra Ayuningtyas",
];
const POSITIONS = ["Sales Officer", "Field Collector", "Technician", "Survey Officer"];

function pick<T>(list: T[], i: number): T {
  return list[i % list.length];
}

function scoreFor(seed: number, index: number): Score {
  const n = (seed * 7 + index * 13) % 100;
  if (n < 72) return 2;
  if (n < 92) return 1;
  return 0;
}

async function main() {
  const arg = process.argv[2] ?? "12";

  if (arg === "bersihkan") {
    const { count } = await prisma.submission.deleteMany({});
    console.log(`Menghapus ${count} submission contoh.`);
    return;
  }

  const total = Number(arg) || 12;
  const employee = await prisma.user.findFirst({ where: { role: "EMPLOYEE" } });
  if (!employee) throw new Error("Akun karyawan belum ada. Jalankan npm run db:seed dahulu.");

  const branches = await prisma.branch.findMany({ where: { isActive: true } });
  if (branches.length === 0) throw new Error("Belum ada cabang aktif.");

  const questions = await prisma.question.findMany({ where: { isActive: true } });
  const motor = questions.filter((q) => q.section === "VRC_MOTOR");
  const mobil = questions.filter((q) => q.section === "VRC_MOBIL");
  const fitA = questions.filter((q) => q.section === "FIT_A");
  const fitC = questions.filter((q) => q.section === "FIT_C");

  for (let i = 0; i < total; i++) {
    const vehicleType = i % 3 === 0 ? "MOBIL" : "MOTOR";
    const vrcQuestions = vehicleType === "MOTOR" ? motor : mobil;
    const branch = pick(branches, i);
    const temperature = [36.5, 36.8, 37.0, 37.3, 37.6, 36.1][i % 6];
    const tempScore = temperatureScore(temperature);

    const label = (q: (typeof questions)[number], s: Score) =>
      s === 2 ? q.label2 : s === 1 ? q.label1 : q.label0;

    const vrcScores = vrcQuestions.map((q, idx) => ({ q, score: scoreFor(i + 1, idx) }));
    const fitAScores = fitA.map((q, idx) => ({ q, score: scoreFor(i + 5, idx) }));
    const fitCScores = fitC.map((q, idx) => ({ q, score: scoreFor(i + 9, idx) }));

    const vrcItems: ScoredItem[] = vrcScores.map(({ q, score }) => ({
      label: q.text,
      score,
      isCritical: q.isCritical,
    }));
    const fitItems: ScoredItem[] = [
      ...fitAScores.map(({ q, score }) => ({ label: q.text, score, isCritical: q.isCritical })),
      { label: "Suhu tubuh", score: tempScore, isCritical: true },
      ...fitCScores.map(({ q, score }) => ({ label: q.text, score, isCritical: q.isCritical })),
    ];

    const vrc = computeVrc(vrcItems);
    const fit = computeFit(fitItems);

    await prisma.submission.create({
      data: {
        name: pick(NAMES, i),
        position: pick(POSITIONS, i),
        branchId: branch.id,
        branchNameSnapshot: branch.name,
        citySnapshot: branch.city,
        vehicleType,
        createdById: employee.id,
        vrcScore: vrc.score,
        vrcMax: vrc.max,
        vrcPercent: vrc.percent,
        vrcStatus: vrc.status,
        vrcReason: vrc.reason,
        fitScore: fit.score,
        fitMax: fit.max,
        fitStatus: fit.status,
        fitReason: fit.reason,
        finalStatus: finalStatus(vrc.status, fit.status),
        temperature,
        temperatureScore: tempScore,
        createdAt: new Date(Date.now() - (i % 10) * 86_400_000 - i * 3_600_000),
        answers: {
          create: [
            ...vrcScores.map(({ q, score }, idx) => ({
              questionId: q.id,
              section: q.section,
              questionTextSnapshot: q.text,
              optionLabelSnapshot: label(q, score),
              score,
              isCriticalSnapshot: q.isCritical,
              sortOrder: idx + 1,
            })),
            ...[...fitAScores, ...fitCScores].map(({ q, score }, idx) => ({
              questionId: q.id,
              section: q.section,
              questionTextSnapshot: q.text,
              optionLabelSnapshot: label(q, score),
              score,
              isCriticalSnapshot: q.isCritical,
              sortOrder: idx + 1,
            })),
          ],
        },
      },
    });
  }

  console.log(`Menambahkan ${total} submission contoh.`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
