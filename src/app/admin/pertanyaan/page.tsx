import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import {
  createQuestion,
  deleteQuestion,
  moveQuestion,
  toggleQuestion,
  updateQuestion,
} from "./actions";

export const metadata = { title: "CMS Pertanyaan" };

const SECTIONS = [
  { key: "VRC_MOTOR", label: "VRC Sepeda Motor" },
  { key: "VRC_MOBIL", label: "VRC Mobil" },
  { key: "FIT_A", label: "FIT-CHECK Bagian A" },
  { key: "FIT_C", label: "FIT-CHECK Bagian C" },
] as const;

type SectionKey = (typeof SECTIONS)[number]["key"];

const INPUT = "field text-[14px]";

export default async function QuestionCmsPage({ searchParams }: PageProps<"/admin/pertanyaan">) {
  const params = await searchParams;
  const rawTab = Array.isArray(params.bagian) ? params.bagian[0] : params.bagian;
  const active: SectionKey =
    SECTIONS.find((s) => s.key === rawTab)?.key ?? "VRC_MOTOR";

  const [questions, settings] = await Promise.all([
    prisma.question.findMany({
      where: { section: active },
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { answers: true } } },
    }),
    getSettings(),
  ]);

  const activeQuestions = questions.filter((q) => q.isActive);
  const maxScore = activeQuestions.length * 2;
  const criticalCount = activeQuestions.filter((q) => q.isCritical).length;

  // Ambang FIT bersifat absolut, jadi harus ikut dicek saat jumlah pertanyaan berubah.
  const fitActive = await prisma.question.count({
    where: { isActive: true, section: { in: ["FIT_A", "FIT_C"] } },
  });
  const fitMax = fitActive * 2 + 2; // termasuk skor suhu
  const fitWarning = settings.fit.greenScore > fitMax || settings.fit.yellowScore > fitMax;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display-2">Pertanyaan</h1>
          <p className="text-sm ink-muted">
            Skor tiap opsi tetap 2, 1, dan 0 agar logika penilaian konsisten.
          </p>
        </div>
        <Link href="/admin/pertanyaan/pratinjau" className="btn-base btn-primary">
          Pratinjau form
        </Link>
      </div>

      <nav aria-label="Bagian pertanyaan" className="flex flex-wrap gap-2">
        {SECTIONS.map((section) => (
          <Link
            key={section.key}
            href={`/admin/pertanyaan?bagian=${section.key}`}
            aria-current={section.key === active ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-[14px] font-medium transition ${
              section.key === active
                ? "bg-[color:var(--color-astra-500)] text-white"
                : "border border-[color:var(--line)] bg-[color:var(--surface)] text-[color:var(--ink)] hover:bg-[color:var(--color-astra-50)]"
            }`}
          >
            {section.label}
          </Link>
        ))}
      </nav>

      <section className="panel flex flex-wrap gap-6 p-4 text-sm">
        <Stat label="Item aktif" value={activeQuestions.length} />
        <Stat label="Skor maksimum" value={maxScore} />
        <Stat label="Item kritikal" value={criticalCount} />
      </section>

      <p className="bg-[color:var(--color-astra-50)] px-4 py-3 text-sm text-[color:var(--ink)]">
        FIT-CHECK Bagian B (suhu tubuh) bersifat tetap dan tidak dapat dihapus. Teks panduan dan
        batas suhunya diubah di halaman Pengaturan.
      </p>

      {fitWarning && (
        <p role="alert" className="border-l-2 border-[color:var(--color-warn)] bg-[color:var(--color-warn-bg)] px-4 py-3 text-sm text-[color:var(--color-warn)]">
          Ambang FIT-CHECK saat ini (hijau {settings.fit.greenScore}, kuning{" "}
          {settings.fit.yellowScore}) melebihi skor maksimum baru ({fitMax}). Perbarui ambang di
          halaman Pengaturan agar status tetap masuk akal.
        </p>
      )}

      <section className="panel p-4">
        <h2 className="label-caps mb-3">Tambah pertanyaan</h2>
        <ActionForm action={createQuestion} className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <input type="hidden" name="section" value={active} />
          <Labeled label="Teks pertanyaan / nama item">
            <input name="text" required maxLength={300} className={INPUT} />
          </Labeled>
          <Labeled label="Cara memeriksa (opsional)">
            <input name="howToCheck" maxLength={600} className={INPUT} />
          </Labeled>
          <Labeled label="Label Skor 2">
            <input name="label2" required maxLength={300} className={INPUT} />
          </Labeled>
          <Labeled label="Label Skor 1">
            <input name="label1" required maxLength={300} className={INPUT} />
          </Labeled>
          <Labeled label="Label Skor 0">
            <input name="label0" required maxLength={300} className={INPUT} />
          </Labeled>
          <label className="flex items-center gap-2 self-end text-sm font-semibold">
            <input type="checkbox" name="isCritical" className="size-4 accent-[color:var(--color-astra-500)]" />
            Item kritikal
          </label>
          <div className="lg:col-span-2">
            <SubmitButton >Tambah pertanyaan</SubmitButton>
          </div>
        </ActionForm>
      </section>

      <section className="flex flex-col gap-3">
        {questions.length === 0 && (
          <p className="panel px-4 py-10 text-center text-sm ink-muted">
            Belum ada pertanyaan pada bagian ini.
          </p>
        )}

        {questions.map((question, index) => (
          <article key={question.id} className="panel p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 label-caps">
                <span className="font-mono">#{index + 1}</span>
                <span
                  className={`px-2 py-0.5 font-mono text-[10px] tracking-wider uppercase ${
                    question.isActive
                      ? "bg-[color:var(--color-ok-bg)] text-[color:var(--color-ok)]"
                      : "bg-[color:var(--surface-sunken)] ink-muted"
                  }`}
                >
                  {question.isActive ? "Aktif" : "Nonaktif"}
                </span>
                {question._count.answers > 0 && (
                  <span>{question._count.answers} jawaban tersimpan</span>
                )}
              </span>
              <div className="flex flex-wrap gap-2">
                <ActionForm action={moveQuestion}>
                  <input type="hidden" name="id" value={question.id} />
                  <input type="hidden" name="arah" value="naik" />
                  <SubmitButton variant="secondary">Naik</SubmitButton>
                </ActionForm>
                <ActionForm action={moveQuestion}>
                  <input type="hidden" name="id" value={question.id} />
                  <input type="hidden" name="arah" value="turun" />
                  <SubmitButton variant="secondary">Turun</SubmitButton>
                </ActionForm>
                <ActionForm action={toggleQuestion}>
                  <input type="hidden" name="id" value={question.id} />
                  <SubmitButton variant="secondary">
                    {question.isActive ? "Nonaktifkan" : "Aktifkan"}
                  </SubmitButton>
                </ActionForm>
                <ActionForm action={deleteQuestion}>
                  <input type="hidden" name="id" value={question.id} />
                  <SubmitButton variant="danger">Hapus</SubmitButton>
                </ActionForm>
              </div>
            </div>

            <ActionForm action={updateQuestion} className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <input type="hidden" name="id" value={question.id} />
              <Labeled label="Teks pertanyaan / nama item">
                <input name="text" defaultValue={question.text} maxLength={300} className={INPUT} />
              </Labeled>
              <Labeled label="Cara memeriksa (opsional)">
                <input
                  name="howToCheck"
                  defaultValue={question.howToCheck ?? ""}
                  maxLength={600}
                  className={INPUT}
                />
              </Labeled>
              <Labeled label="Label Skor 2">
                <input name="label2" defaultValue={question.label2} maxLength={300} className={INPUT} />
              </Labeled>
              <Labeled label="Label Skor 1">
                <input name="label1" defaultValue={question.label1} maxLength={300} className={INPUT} />
              </Labeled>
              <Labeled label="Label Skor 0">
                <input name="label0" defaultValue={question.label0} maxLength={300} className={INPUT} />
              </Labeled>
              <label className="flex items-center gap-2 self-end text-sm font-semibold">
                <input
                  type="checkbox"
                  name="isCritical"
                  defaultChecked={question.isCritical}
                  className="size-4 accent-[color:var(--color-astra-500)]"
                />
                Item kritikal
              </label>
              <div className="lg:col-span-2">
                <SubmitButton variant="secondary">Simpan perubahan</SubmitButton>
              </div>
            </ActionForm>
          </article>
        ))}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <span className="flex flex-col">
      <span className="label-caps">{label}</span>
      <span className="font-mono text-lg font-extrabold text-[color:var(--ink)]">{value}</span>
    </span>
  );
}

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 label-caps">
      {label}
      {children}
    </label>
  );
}
