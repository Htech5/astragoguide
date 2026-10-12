import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { statusAccent } from "@/components/status-badge";
import { prisma } from "@/lib/db";
import { FIT_FOLLOW_UP, NO_BLAME_TEXT, VRC_FOLLOW_UP } from "@/lib/follow-up";
import {
  FINAL_LABEL,
  FINAL_MEANING,
  FIT_LABEL,
  temperatureNote,
  VRC_LABEL,
  type Rag,
} from "@/lib/scoring";
import { getSession } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { PrintReport } from "./print-report";
import { ResultActions } from "./result-actions";

export const metadata = { title: "Hasil Siap Jalan Check" };

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export default async function ResultPage({ params }: PageProps<"/form/hasil/[id]">) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { id } = await params;
  const [submission, settings] = await Promise.all([
    prisma.submission.findUnique({
      where: { id },
      include: { answers: { orderBy: [{ section: "asc" }, { sortOrder: "asc" }] } },
    }),
    getSettings(),
  ]);

  if (!submission) notFound();
  // Hanya pembuat submission atau admin yang boleh melihat hasil.
  if (session.role !== "ADMIN" && submission.createdById !== session.userId) notFound();

  const vrcFollowUp = VRC_FOLLOW_UP[submission.vrcStatus];
  const fitFollowUp = FIT_FOLLOW_UP[submission.fitStatus];
  const issues = submission.answers
    .filter((a) => a.score < 2)
    .sort((a, b) => a.score - b.score || Number(b.isCriticalSnapshot) - Number(a.isCriticalSnapshot));

  const finalTone: Rag =
    submission.finalStatus === "SIAP_JALAN"
      ? "HIJAU"
      : submission.finalStatus === "HOLD"
        ? "KUNING"
        : "MERAH";

  const summaryText = [
    `${FINAL_LABEL[submission.finalStatus]} - ${submission.name} (${submission.position})`,
    `${submission.branchNameSnapshot}, ${submission.citySnapshot}`,
    `Kendaraan: ${submission.vehicleType === "MOTOR" ? "Sepeda Motor" : "Mobil"}`,
    `VRC: ${submission.vrcScore}/${submission.vrcMax} (${submission.vrcPercent}%) - ${VRC_LABEL[submission.vrcStatus]}`,
    `FIT-CHECK: ${submission.fitScore}/${submission.fitMax} - ${FIT_LABEL[submission.fitStatus]}`,
    `Suhu tubuh: ${Number(submission.temperature).toFixed(1).replace(".", ",")} C (skor ${submission.temperatureScore})`,
    `Waktu: ${formatDateTime(submission.createdAt)}`,
    issues.length > 0
      ? `Perlu tindak lanjut: ${issues.map((i) => `${i.questionTextSnapshot} (skor ${i.score})`).join("; ")}`
      : "Tidak ada item yang perlu ditindaklanjuti.",
  ].join("\n");

  return (
    <>
      <div className="no-print">
        <AppHeader username={session.username} />
      </div>

      <main className="no-print mx-auto w-full max-w-4xl flex-1 px-4 py-6 pb-16 sm:px-6 sm:py-8">
        <div className="flex flex-col gap-5">
          {/* Keputusan */}
          <section
            className="relative overflow-hidden rounded-[var(--radius-lg)] p-6 text-white sm:p-8"
            style={{ background: statusAccent(finalTone) }}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 400 200"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <circle cx="350" cy="20" r="120" fill="#ffffff" opacity="0.1" />
              <circle cx="300" cy="190" r="80" fill="#ffffff" opacity="0.08" />
            </svg>
            <div className="relative">
              <p className="label-caps text-white/75">Keputusan hari ini</p>
              <h1 className="display-1 mt-2 text-white sm:text-[44px]">
                {FINAL_LABEL[submission.finalStatus]}
              </h1>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/90">
                {FINAL_MEANING[submission.finalStatus]}
              </p>
            </div>
          </section>

          {/* Identitas */}
          <section className="panel">
            <h2 className="label-caps border-b border-[color:var(--line)] bg-[color:var(--surface-sunken)] px-4 py-3 sm:px-5">
              Identitas
            </h2>
            <dl className="grid grid-cols-2 gap-px bg-[color:var(--line)] lg:grid-cols-3">
              <Cell label="Nama" value={submission.name} />
              <Cell label="Posisi / Jabatan" value={submission.position} />
              <Cell
                label="Cabang"
                value={`${submission.branchNameSnapshot} (${submission.citySnapshot})`}
              />
              <Cell
                label="Jenis kendaraan"
                value={submission.vehicleType === "MOTOR" ? "Sepeda Motor" : "Mobil"}
              />
              <Cell label="Waktu" value={formatDateTime(submission.createdAt)} />
              <Cell
                label="Suhu tubuh"
                value={`${Number(submission.temperature).toFixed(1).replace(".", ",")} °C · ${temperatureNote(
                  Number(submission.temperature),
                )}`}
                mono
              />
            </dl>
          </section>

          {/* Skor */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <ScoreCard
              title="VRC · Kesiapan kendaraan"
              score={`${submission.vrcScore}/${submission.vrcMax}`}
              extra={`${submission.vrcPercent}%`}
              tone={submission.vrcStatus}
              badge={
                <span className="inline-flex rounded-full bg-white/20 px-3 py-1 text-[12px] font-semibold text-white">
                  {VRC_LABEL[submission.vrcStatus]}
                </span>
              }
              reason={submission.vrcReason}
            />
            <ScoreCard
              title="FIT-CHECK · Kondisi tubuh"
              score={`${submission.fitScore}/${submission.fitMax}`}
              tone={submission.fitStatus}
              badge={
                <span className="inline-flex rounded-full bg-white/20 px-3 py-1 text-[12px] font-semibold text-white">
                  {FIT_LABEL[submission.fitStatus]}
                </span>
              }
              reason={submission.fitReason}
            />
          </div>

          {/* Temuan */}
          <section className="panel">
            <h2 className="label-caps border-b border-[color:var(--line)] bg-[color:var(--surface-sunken)] px-4 py-3 sm:px-5">
              Item yang perlu ditindaklanjuti ({issues.length})
            </h2>
            {issues.length === 0 ? (
              <p className="px-4 py-6 text-sm text-[color:var(--color-ok)] sm:px-5">
                Tidak ada item bernilai 0 atau 1. Seluruh pemeriksaan dalam kondisi baik.
              </p>
            ) : (
              <ul className="divide-y divide-[color:var(--line)]">
                {issues.map((item) => (
                  <li key={item.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
                    <span
                      className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold text-white"
                      style={{
                        background: item.score === 0 ? "var(--color-stop)" : "var(--color-warn)",
                      }}
                      aria-hidden="true"
                    >
                      {item.score}
                    </span>
                    <span className="flex-1 text-[14px]">
                      <span className="font-medium">
                        {item.questionTextSnapshot}
                        {item.isCriticalSnapshot && (
                          <span className="ml-2 font-mono text-[10px] tracking-wider text-[color:var(--color-stop)] uppercase">
                            Kritikal
                          </span>
                        )}
                      </span>
                      <span className="block ink-muted">{item.optionLabelSnapshot}</span>
                    </span>

                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Tindak lanjut */}
          <section className="panel">
            <h2 className="label-caps border-b border-[color:var(--line)] bg-[color:var(--surface-sunken)] px-4 py-3 sm:px-5">
              Tindak lanjut
            </h2>
            <FollowUpBlock
              title={`VRC · ${VRC_LABEL[submission.vrcStatus]}`}
              tone={submission.vrcStatus}
              karyawan={vrcFollowUp.karyawan}
              atasan={vrcFollowUp.atasan}
            />
            <FollowUpBlock
              title={`FIT-CHECK · ${FIT_LABEL[submission.fitStatus]}`}
              tone={submission.fitStatus}
              karyawan={fitFollowUp.karyawan}
              atasan={fitFollowUp.atasan}
            />
          </section>

          <section className="rounded-[var(--radius-md)] bg-[color:var(--color-astra-500)] px-5 py-5 text-white">
            <h2 className="label-caps text-white/75">Prinsip no-blame</h2>
            <p className="mt-2 max-w-3xl text-[14px] leading-relaxed text-white/95">
              {NO_BLAME_TEXT}
            </p>
          </section>

          <div className="no-print flex flex-col gap-3 sm:flex-row">
            <ResultActions summaryText={summaryText} />
            <Link
              href={session.role === "EMPLOYEE" ? "/form" : "/admin/submissions"}
              className="btn-base btn-quiet border-[color:var(--line-strong,var(--line))] sm:ml-auto"
            >
              {session.role === "EMPLOYEE" ? "Isi ulang dari awal" : "Kembali ke daftar"}
            </Link>
          </div>
        </div>
      </main>

      <PrintReport
        submission={{
          ...submission,
          temperature: Number(submission.temperature),
        }}
        answers={submission.answers}
        settings={settings}
      />
    </>
  );
}

function Cell({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="bg-[color:var(--surface)] px-4 py-3 sm:px-5">
      <dt className="label-caps">{label}</dt>
      <dd className={`mt-1 text-[14px] font-medium ${mono ? "font-mono" : ""}`}>{value}</dd>
    </div>
  );
}

function ScoreCard({
  title,
  score,
  extra,
  tone,
  badge,
  reason,
}: {
  title: string;
  score: string;
  extra?: string;
  tone: Rag;
  badge: React.ReactNode;
  reason: string | null;
}) {
  return (
    <section
      className="rounded-[var(--radius-md)] p-5 text-white"
      style={{ background: statusAccent(tone) }}
    >
      <h2 className="label-caps text-white/75">{title}</h2>
      <p className="mt-2 font-mono text-[34px] leading-none font-semibold">
        {score}
        {extra && <span className="ml-2 text-[16px] text-white/80">{extra}</span>}
      </p>
      <div className="mt-3">{badge}</div>
      {reason && <p className="mt-3 text-[13px] leading-relaxed text-white/90">{reason}</p>}
    </section>
  );
}

function FollowUpBlock({
  title,
  tone,
  karyawan,
  atasan,
}: {
  title: string;
  tone: Rag;
  karyawan: string;
  atasan: string;
}) {
  return (
    <div className="border-b border-[color:var(--line)] px-4 py-4 last:border-0 sm:px-5">
      <h3
        className="font-display text-[15px] font-semibold"
        style={{ color: statusAccent(tone) }}
      >
        {title}
      </h3>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-[var(--radius-md)] bg-[color:var(--surface-sunken)] p-4">
          <p className="label-caps">Tindakan karyawan</p>
          <p className="mt-1.5 text-[14px] leading-relaxed">{karyawan}</p>
        </div>
        <div className="rounded-[var(--radius-md)] bg-[color:var(--surface-sunken)] p-4">
          <p className="label-caps">Tindakan atasan / PIC Safety</p>
          <p className="mt-1.5 text-[14px] leading-relaxed">{atasan}</p>
        </div>
      </div>
    </div>
  );
}
