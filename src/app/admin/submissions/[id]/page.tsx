import Link from "next/link";
import { notFound } from "next/navigation";
import { FinalBadge, RagBadge } from "@/components/status-badge";
import { prisma } from "@/lib/db";
import {
  FINAL_LABEL,
  FIT_LABEL,
  temperatureNote,
  VRC_LABEL,
} from "@/lib/scoring";

export const metadata = { title: "Detail Submission" };

const SECTION_LABEL: Record<string, string> = {
  VRC_MOTOR: "VRC Sepeda Motor",
  VRC_MOBIL: "VRC Mobil",
  FIT_A: "FIT-CHECK Bagian A",
  FIT_C: "FIT-CHECK Bagian C",
};

export default async function SubmissionDetail({ params }: PageProps<"/admin/submissions/[id]">) {
  const { id } = await params;
  const submission = await prisma.submission.findUnique({
    where: { id },
    include: { answers: { orderBy: [{ section: "asc" }, { sortOrder: "asc" }] } },
  });
  if (!submission) notFound();

  const sections = [...new Set(submission.answers.map((a) => a.section))];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="display-2">{submission.name}</h1>
          <p className="text-sm ink-muted">
            {submission.position} · {submission.branchNameSnapshot} ({submission.citySnapshot})
          </p>
        </div>
        <Link
          href="/admin/submissions"
          className="btn-base btn-secondary"
        >
          Kembali
        </Link>
      </div>

      <section className="panel flex flex-wrap items-center gap-3 p-4">
        <FinalBadge status={submission.finalStatus} label={FINAL_LABEL[submission.finalStatus]} />
        <RagBadge status={submission.vrcStatus} label={`VRC ${VRC_LABEL[submission.vrcStatus]}`} solid />
        <RagBadge status={submission.fitStatus} label={`FIT ${FIT_LABEL[submission.fitStatus]}`} solid />
        <span className="font-mono text-sm">
          VRC {submission.vrcScore}/{submission.vrcMax} ({submission.vrcPercent}%) · FIT{" "}
          {submission.fitScore}/{submission.fitMax} · Suhu{" "}
          {Number(submission.temperature).toFixed(1).replace(".", ",")} °C (
          {temperatureNote(Number(submission.temperature))})
        </span>
      </section>

      {(submission.vrcReason || submission.fitReason) && (
        <section className="border-l-2 border-[color:var(--color-warn)] bg-[color:var(--color-warn-bg)] p-4 text-sm text-[color:var(--color-warn)]">
          {submission.vrcReason && <p>{submission.vrcReason}</p>}
          {submission.fitReason && <p>{submission.fitReason}</p>}
        </section>
      )}

      {sections.map((section) => (
        <section key={section} className="panel p-4">
          <h2 className="label-caps mb-3">{SECTION_LABEL[section] ?? section}</h2>
          <ul className="divide-y divide-[color:var(--line)]">
            {submission.answers
              .filter((a) => a.section === section)
              .map((answer) => (
                <li key={answer.id} className="flex items-start gap-3 py-3 text-sm">
                  <span
                    className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 font-mono text-xs font-bold text-white ${
                      answer.score === 2
                        ? "bg-[color:var(--color-ok)]"
                        : answer.score === 1
                          ? "bg-[color:var(--color-warn)]"
                          : "bg-[color:var(--color-stop)]"
                    }`}
                  >
                    {answer.score}
                  </span>
                  <span className="flex-1">
                    <span className="font-semibold text-[color:var(--ink)]">
                      {answer.questionTextSnapshot}
                    </span>
                    {answer.isCriticalSnapshot && (
                      <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-[color:var(--color-stop)]">
                        Kritikal
                      </span>
                    )}
                    <span className="block ink-muted">{answer.optionLabelSnapshot}</span>
                  </span>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
