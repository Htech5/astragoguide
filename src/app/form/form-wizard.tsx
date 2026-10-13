"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BranchCombobox, branchLabel } from "@/components/branch-combobox";
import { Spinner } from "@/components/spinner";
import {
  parseTemperature,
  temperatureNote,
  temperatureScore,
  type Score,
  type TempThresholds,
} from "@/lib/scoring";

export interface WizardQuestion {
  id: string;
  section: "VRC_MOTOR" | "VRC_MOBIL" | "FIT_A" | "FIT_C";
  text: string;
  howToCheck: string | null;
  label2: string;
  label1: string;
  label0: string;
  isCritical: boolean;
}

export interface WizardBranch {
  id: string;
  name: string;
  city: string;
}

interface Props {
  questions: WizardQuestion[];
  branches: WizardBranch[];
  tempThresholds: TempThresholds;
  /** Mode pratinjau admin: form bisa dicoba tetapi tidak mengirim submission. */
  preview?: boolean;
}

type VehicleType = "MOTOR" | "MOBIL";

interface DraftState {
  name: string;
  position: string;
  branchId: string;
  branchLabel: string;
  vehicleType: VehicleType | "";
  answers: Record<string, Score>;
  temperature: string;
}

const STORAGE_KEY = "goguide-form-draft";

const EMPTY_DRAFT: DraftState = {
  name: "",
  position: "",
  branchId: "",
  branchLabel: "",
  vehicleType: "",
  answers: {},
  temperature: "",
};

// Bagian pengisian memakai satu keluarga warna biru. Perbedaan skor dibaca dari
// angka dan keterangannya, bukan dari warna.
const SCORE_COLOR = "var(--color-astra-500)";
const SCORE_SOFT = "var(--color-astra-50)";

function readDraft(): DraftState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_DRAFT;
    return { ...EMPTY_DRAFT, ...(JSON.parse(raw) as Partial<DraftState>) };
  } catch {
    return EMPTY_DRAFT;
  }
}

function saveDraft(draft: DraftState) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Penyimpanan sesi tidak tersedia (mode privat). Form tetap berjalan tanpa simpan progres.
  }
}

function clearDraft() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // abaikan
  }
}

export function FormWizard({ questions, branches, tempThresholds, preview = false }: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState<DraftState>(EMPTY_DRAFT);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Draft hanya ada di sessionStorage milik browser, jadi baru bisa dibaca setelah mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft(readDraft());
  }, []);

  useEffect(() => {
    saveDraft(draft);
  }, [draft]);

  const update = (patch: Partial<DraftState>) => setDraft((d) => ({ ...d, ...patch }));

  const vrcQuestions = useMemo(
    () =>
      draft.vehicleType
        ? questions.filter(
            (q) => q.section === (draft.vehicleType === "MOTOR" ? "VRC_MOTOR" : "VRC_MOBIL"),
          )
        : [],
    [questions, draft.vehicleType],
  );
  const fitA = useMemo(() => questions.filter((q) => q.section === "FIT_A"), [questions]);
  const fitC = useMemo(() => questions.filter((q) => q.section === "FIT_C"), [questions]);

  const steps = [
    { key: "identitas", title: "Data diri", short: "Data" },
    { key: "vrc", title: "Pemeriksaan kendaraan", short: "VRC" },
    { key: "fitA", title: "Kesiapan fisik", short: "FIT A" },
    { key: "fitB", title: "Suhu tubuh", short: "FIT B" },
    { key: "fitC", title: "Uji keseimbangan", short: "FIT C" },
    { key: "ringkasan", title: "Ringkasan", short: "Kirim" },
  ] as const;

  const tempValue = parseTemperature(draft.temperature);
  const tempScore = tempValue === null ? null : temperatureScore(tempValue, tempThresholds);

  function focusFirstError(nextErrors: Record<string, string>) {
    const firstKey = Object.keys(nextErrors)[0];
    if (!firstKey) return;
    const el = document.querySelector<HTMLElement>(`[data-field="${firstKey}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    el?.focus({ preventScroll: true });
  }

  function validateStep(index: number): boolean {
    const next: Record<string, string> = {};

    if (index === 0) {
      if (!draft.name.trim()) next.name = "Nama wajib diisi.";
      if (!draft.position.trim()) next.position = "Posisi atau jabatan wajib diisi.";
      if (!draft.branchId) next.branchId = "Pilih cabang dari daftar.";
      if (!draft.vehicleType) next.vehicleType = "Pilih jenis kendaraan.";
    }

    if (index === 1) {
      for (const q of vrcQuestions) {
        if (draft.answers[q.id] === undefined) next[q.id] = "Pertanyaan ini wajib dijawab.";
      }
    }

    if (index === 2) {
      for (const q of fitA) {
        if (draft.answers[q.id] === undefined) next[q.id] = "Pertanyaan ini wajib dijawab.";
      }
    }

    if (index === 3 && tempValue === null) {
      next.temperature =
        "Isi angka hasil pengukuran, misalnya 36,8. Nilai yang diterima 30,0 sampai 45,0 °C.";
    }

    if (index === 4) {
      for (const q of fitC) {
        if (draft.answers[q.id] === undefined) next[q.id] = "Pertanyaan ini wajib dijawab.";
      }
    }

    setErrors(next);
    if (Object.keys(next).length > 0) {
      focusFirstError(next);
      return false;
    }
    return true;
  }

  function goNext() {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(s + 1, steps.length - 1));
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function goBack() {
    setErrors({});
    setStep((s) => Math.max(s - 1, 0));
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function handleSubmit() {
    setFormError(null);
    for (let i = 0; i < steps.length - 1; i++) {
      if (!validateStep(i)) {
        setStep(i);
        return;
      }
    }
    if (preview) {
      setFormError("Mode pratinjau: data tidak disimpan.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draft.name.trim(),
          position: draft.position.trim(),
          branchId: draft.branchId,
          vehicleType: draft.vehicleType,
          temperature: draft.temperature,
          answers: draft.answers,
        }),
      });
      const data = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !data.id) {
        setFormError(data.error ?? "Gagal mengirim. Coba lagi.");
        return;
      }
      clearDraft();
      router.push(`/form/hasil/${data.id}`);
    } catch {
      setFormError("Gagal mengirim. Periksa koneksi lalu coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section ref={topRef} className="panel scroll-mt-4">
      {/* Penanda langkah */}
      <ol className="flex gap-2 overflow-x-auto border-b border-[color:var(--line)] px-3 py-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {steps.map((s, index) => {
          const state = index === step ? "aktif" : index < step ? "selesai" : "menunggu";
          return (
            <li key={s.key} className="shrink-0">
              <div
                aria-current={state === "aktif" ? "step" : undefined}
                className="flex items-center gap-2 rounded-full px-3.5 py-1.5 whitespace-nowrap"
                style={{
                  background:
                    state === "aktif"
                      ? "var(--color-accent)"
                      : state === "selesai"
                        ? "var(--color-astra-500)"
                        : "var(--surface-sunken)",
                  color: state === "menunggu" ? "var(--ink-muted)" : "#ffffff",
                }}
              >
                <span className="font-mono text-[11px]">{String(index + 1).padStart(2, "0")}</span>
                <span className="text-[12px] font-medium">{s.short}</span>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="border-b border-[color:var(--line)] px-4 py-4 sm:px-6">
        <p className="label-caps">
          Langkah {step + 1} dari {steps.length}
        </p>
        <h2 className="display-2 mt-1">{steps[step].title}</h2>
      </div>

      <div className="px-4 py-5 sm:px-6 sm:py-6">
        {step === 0 && (
          <IdentityStep draft={draft} branches={branches} errors={errors} onChange={update} />
        )}

        {step === 1 && (
          <QuestionList
            questions={vrcQuestions}
            draft={draft}
            errors={errors}
            onAnswer={(id, score) =>
              setDraft((d) => ({ ...d, answers: { ...d.answers, [id]: score } }))
            }
          />
        )}

        {step === 2 && (
          <>
            <Note>
              Jawab dengan jujur. Kuesioner ini bukan alat penilaian kinerja dan jawaban tidak
              digunakan sebagai dasar sanksi.
            </Note>
            <div className="mt-4">
              <QuestionList
                questions={fitA}
                draft={draft}
                errors={errors}
                onAnswer={(id, score) =>
                  setDraft((d) => ({ ...d, answers: { ...d.answers, [id]: score } }))
                }
              />
            </div>
          </>
        )}

        {step === 3 && (
          <TemperatureStep
            value={draft.temperature}
            error={errors.temperature}
            score={tempScore}
            parsed={tempValue}
            thresholds={tempThresholds}
            onChange={(temperature) => update({ temperature })}
          />
        )}

        {step === 4 && (
          <>
            <Note>
              Siapkan lintasan lurus 5–10 meter di area datar dan tidak licin. Berjalan
              tumit-ke-ujung-jari kaki mengikuti garis, didampingi PIC Safety.
            </Note>
            <div className="mt-4">
              <QuestionList
                questions={fitC}
                draft={draft}
                errors={errors}
                onAnswer={(id, score) =>
                  setDraft((d) => ({ ...d, answers: { ...d.answers, [id]: score } }))
                }
              />
            </div>
          </>
        )}

        {step === 5 && (
          <SummaryStep
            draft={draft}
            vrcQuestions={vrcQuestions}
            fitA={fitA}
            fitC={fitC}
            tempValue={tempValue}
            tempScore={tempScore}
          />
        )}

        {formError && (
          <p
            role="alert"
            className="mt-5 border border-[color:var(--color-stop)]/35 bg-[color:var(--color-stop-bg)] px-4 py-3 text-sm text-[color:var(--color-stop)]"
          >
            {formError}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-[color:var(--line)] px-4 py-3 sm:px-6">
        {step > 0 ? (
          <button type="button" onClick={goBack} className="btn-base btn-secondary">
            Kembali
          </button>
        ) : (
          <span />
        )}

        {step < steps.length - 1 ? (
          <button type="button" onClick={goNext} className="btn-base btn-primary">
            Lanjut
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="btn-base btn-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? <Spinner label="Mengirim…" /> : "Kirim pemeriksaan"}
          </button>
        )}
      </div>
    </section>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-[var(--radius-md)] bg-[color:var(--color-astra-50)] px-4 py-3 text-[14px] leading-relaxed">
      {children}
    </p>
  );
}

function IdentityStep({
  draft,
  branches,
  errors,
  onChange,
}: {
  draft: DraftState;
  branches: WizardBranch[];
  errors: Record<string, string>;
  onChange: (patch: Partial<DraftState>) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      <Field label="Nama" error={errors.name} htmlFor="name">
        <input
          id="name"
          data-field="name"
          value={draft.name}
          maxLength={100}
          onChange={(e) => onChange({ name: e.target.value })}
          className="field"
          autoComplete="name"
        />
      </Field>

      <Field label="Posisi atau jabatan" error={errors.position} htmlFor="position">
        <input
          id="position"
          data-field="position"
          value={draft.position}
          maxLength={100}
          onChange={(e) => onChange({ position: e.target.value })}
          className="field"
          placeholder="Contoh: Sales Officer"
        />
      </Field>

      <div className="sm:col-span-2">
        <Field
          label="Cabang"
          error={errors.branchId}
          htmlFor="branch"
          hint="Ketik nama cabang atau kota, lalu pilih dari daftar."
        >
          <BranchCombobox
            inputId="branch"
            branches={branches}
            valueId={draft.branchId}
            valueLabel={draft.branchLabel}
            invalid={Boolean(errors.branchId)}
            onSelect={(branch) =>
              onChange({
                branchId: branch?.id ?? "",
                branchLabel: branch ? branchLabel(branch) : "",
              })
            }
          />
        </Field>
      </div>

      <fieldset data-field="vehicleType" tabIndex={-1} className="sm:col-span-2">
        <legend className="label-caps mb-2">Jenis kendaraan</legend>
        <div className="grid grid-cols-2 gap-3">
          {(["MOTOR", "MOBIL"] as const).map((type) => {
            const active = draft.vehicleType === type;
            return (
              <button
                key={type}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ vehicleType: type })}
                className="flex items-center gap-3 rounded-[var(--radius-md)] border px-4 py-4 text-left transition-colors"
                style={{
                  background: active ? "var(--color-astra-500)" : "var(--surface)",
                  borderColor: active ? "var(--color-astra-500)" : "var(--line)",
                  color: active ? "#ffffff" : "var(--ink)",
                }}
              >
                <span style={{ color: active ? "#ffffff" : "var(--ink-muted)" }}>
                  {type === "MOTOR" ? <MotorIcon /> : <CarIcon />}
                </span>
                <span>
                  <span className="block text-[15px] font-semibold">
                    {type === "MOTOR" ? "Sepeda Motor" : "Mobil"}
                  </span>
                  <span
                    className="block text-xs"
                    style={{ color: active ? "rgba(255,255,255,0.8)" : "var(--ink-muted)" }}
                  >
                    {type === "MOTOR" ? "10 titik periksa" : "12 titik periksa"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        {errors.vehicleType && (
          <p role="alert" className="mt-2 text-[13px] text-[color:var(--color-stop)]">
            {errors.vehicleType}
          </p>
        )}
      </fieldset>
    </div>
  );
}

function QuestionList({
  questions,
  draft,
  errors,
  onAnswer,
}: {
  questions: WizardQuestion[];
  draft: DraftState;
  errors: Record<string, string>;
  onAnswer: (id: string, score: Score) => void;
}) {
  if (questions.length === 0) {
    return (
      <p className="rounded-[var(--radius-md)] border border-dashed border-[color:var(--line)] px-4 py-10 text-center text-sm ink-muted">
        Belum ada pertanyaan aktif pada bagian ini.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {questions.map((q, index) => (
        <QuestionCard
          key={q.id}
          index={index + 1}
          question={q}
          value={draft.answers[q.id]}
          error={errors[q.id]}
          onAnswer={onAnswer}
        />
      ))}
    </div>
  );
}

function QuestionCard({
  index,
  question,
  value,
  error,
  onAnswer,
}: {
  index: number;
  question: WizardQuestion;
  value: Score | undefined;
  error?: string;
  onAnswer: (id: string, score: Score) => void;
}) {
  const options: Array<{ score: Score; label: string }> = [
    { score: 2, label: question.label2 },
    { score: 1, label: question.label1 },
    { score: 0, label: question.label0 },
  ];

  return (
    <article
      data-field={question.id}
      tabIndex={-1}
      className="overflow-hidden rounded-[var(--radius-md)] border border-[color:var(--line)] bg-[color:var(--surface)]"
      style={{
        borderLeftWidth: 4,
        borderLeftColor: value === undefined ? "var(--line)" : SCORE_COLOR,
        outline: error ? "2px solid var(--color-stop)" : undefined,
      }}
    >
      <div className="border-b border-[color:var(--line)] px-4 py-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 font-mono text-[11px] ink-muted">
            {String(index).padStart(2, "0")}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-[15px] leading-snug font-semibold">
              {question.text}
              {question.isCritical && (
                <span className="ml-2 align-middle rounded-full bg-[color:var(--surface-sunken)] px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase ink-muted">
                  Kritikal
                </span>
              )}
            </h3>
            {question.howToCheck && (
              <p className="mt-1.5 text-[13px] leading-relaxed ink-muted">
                <span className="font-medium">Cara memeriksa. </span>
                {question.howToCheck}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="divide-y divide-[color:var(--line)]">
        {options.map((opt) => {
          const checked = value === opt.score;
          return (
            <label
              key={opt.score}
              className="flex cursor-pointer items-start gap-3 px-4 py-3 text-[14px] transition-colors"
              style={{
                background: checked ? "var(--color-astra-50)" : undefined,
                boxShadow: checked ? "inset 3px 0 0 var(--color-astra-500)" : undefined,
              }}
            >
              <input
                type="radio"
                name={question.id}
                checked={checked}
                onChange={() => onAnswer(question.id, opt.score)}
                className="mt-1 size-4 accent-[color:var(--color-astra-500)]"
              />
              <span
                className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] font-semibold"
                style={{
                  background: checked ? SCORE_COLOR : "transparent",
                  borderColor: checked ? SCORE_COLOR : "var(--line)",
                  color: checked ? "#ffffff" : "var(--ink-muted)",
                }}
                aria-hidden="true"
              >
                {opt.score}
              </span>
              <span className="flex-1">
                <span className="font-mono text-[11px] ink-muted">SKOR {opt.score}</span>
                <span className="block leading-snug">{opt.label}</span>
              </span>
            </label>
          );
        })}
      </div>

      {error && (
        <p
          role="alert"
          className="border-t border-[color:var(--line)] px-4 py-2 text-[13px] text-[color:var(--color-stop)]"
        >
          {error}
        </p>
      )}
    </article>
  );
}

function TemperatureStep({
  value,
  error,
  score,
  parsed,
  thresholds,
  onChange,
}: {
  value: string;
  error?: string;
  score: Score | null;
  parsed: number | null;
  thresholds: TempThresholds;
  onChange: (value: string) => void;
}) {
  const feverMin = thresholds.feverMin;
  const [tipsOpen, setTipsOpen] = useState(false);

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      <Field
        label="Hasil pengukuran suhu tubuh (°C)"
        error={error}
        htmlFor="temperature"
        hint="Ukur dengan infrared thermometer, lalu isi hasilnya. Contoh: 36,8. Normal 36,1–37,2 °C."
      >
        <input
          id="temperature"
          data-field="temperature"
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="36,7"
          className="field font-mono text-xl"
        />
      </Field>

      <div className="flex flex-col justify-end">
        {score !== null && parsed !== null ? (
          <div
            className="flex items-baseline justify-between rounded-[var(--radius-md)] px-4 py-3 text-white"
            style={{ background: SCORE_COLOR }}
          >
            <span className="font-mono text-xl font-semibold">
              {parsed.toFixed(1).replace(".", ",")} °C
            </span>
            <span className="text-sm font-semibold">
              {temperatureNote(parsed, thresholds)} · Skor {score}
            </span>
          </div>
        ) : (
          <div className="rounded-[var(--radius-md)] border border-dashed border-[color:var(--line)] px-4 py-3 text-sm ink-muted">
            Skor muncul otomatis setelah angka diisi.
          </div>
        )}
      </div>

      {parsed !== null && (parsed >= feverMin || parsed < thresholds.warnLowMin) && (
        <p className="rounded-[var(--radius-md)] border-l-4 border-[color:var(--color-astra-500)] bg-[color:var(--color-astra-50)] px-4 py-3 text-[14px] sm:col-span-2">
          {parsed >= feverMin
            ? "Istirahatkan 5 menit lalu ukur ulang sebelum mengirim."
            : "Angka ini di bawah suhu tubuh wajar. Periksa posisi dan mode alat, lalu ukur ulang."}
        </p>
      )}

      <div className="overflow-hidden rounded-[var(--radius-md)] border border-[color:var(--line)] sm:col-span-2">
        <button
          type="button"
          onClick={() => setTipsOpen((o) => !o)}
          aria-expanded={tipsOpen}
          className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium"
        >
          Tips pengukuran suhu
          <span aria-hidden="true" className="font-mono ink-muted">
            {tipsOpen ? "−" : "+"}
          </span>
        </button>
        {tipsOpen && (
          <ul className="list-disc space-y-1.5 border-t border-[color:var(--line)] px-8 py-4 text-[14px] ink-muted">
            <li>Pastikan mode alat diatur ke &quot;body&quot;.</li>
            <li>Dahi kering tanpa keringat.</li>
            <li>Jarak alat 3–5 cm dari dahi.</li>
            <li>Jauh dari AC dan sinar matahari langsung.</li>
            <li>Istirahat 10–15 menit bila baru datang dari luar ruangan.</li>
            <li>Idealnya ukur tiga kali lalu ambil nilai tengah.</li>
          </ul>
        )}
      </div>
    </div>
  );
}

function SummaryStep({
  draft,
  vrcQuestions,
  fitA,
  fitC,
  tempValue,
  tempScore,
}: {
  draft: DraftState;
  vrcQuestions: WizardQuestion[];
  fitA: WizardQuestion[];
  fitC: WizardQuestion[];
  tempValue: number | null;
  tempScore: Score | null;
}) {
  const labelOf = (q: WizardQuestion, score: Score | undefined) => {
    if (score === undefined) return "Belum dijawab";
    return score === 2 ? q.label2 : score === 1 ? q.label1 : q.label0;
  };

  const groups: Array<{ title: string; items: WizardQuestion[] }> = [
    {
      title: draft.vehicleType === "MOTOR" ? "VRC Sepeda Motor" : "VRC Mobil",
      items: vrcQuestions,
    },
    { title: "FIT-CHECK Bagian A", items: fitA },
    { title: "FIT-CHECK Bagian C", items: fitC },
  ];

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-md)] border border-[color:var(--line)] bg-[color:var(--line)] sm:grid-cols-4">
        <SummaryCell label="Nama" value={draft.name} />
        <SummaryCell label="Jabatan" value={draft.position} />
        <SummaryCell label="Cabang" value={draft.branchLabel} />
        <SummaryCell
          label="Kendaraan"
          value={draft.vehicleType === "MOTOR" ? "Sepeda Motor" : "Mobil"}
        />
      </dl>

      {groups.map((group) => (
        <div key={group.title}>
          <h3 className="label-caps mb-2">{group.title}</h3>
          <ul className="divide-y divide-[color:var(--line)] overflow-hidden rounded-[var(--radius-md)] border border-[color:var(--line)]">
            {group.items.map((q) => {
              const score = draft.answers[q.id];
              return (
                <li key={q.id} className="flex items-start gap-3 px-4 py-2.5 text-[14px]">
                  <span
                    className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold"
                    style={{
                      background: score === undefined ? "var(--surface-sunken)" : SCORE_SOFT,
                      color: score === undefined ? "var(--ink-muted)" : SCORE_COLOR,
                    }}
                  >
                    {score ?? "–"}
                  </span>
                  <span className="flex-1">
                    <span className="font-medium">{q.text}</span>
                    <span className="block ink-muted">{labelOf(q, score)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      <div>
        <h3 className="label-caps mb-2">FIT-CHECK Bagian B</h3>
        <div className="flex items-center justify-between rounded-[var(--radius-md)] border border-[color:var(--line)] px-4 py-2.5 text-[14px]">
          <span className="font-medium">Suhu tubuh</span>
          <span className="font-mono">
            {tempValue !== null ? `${tempValue.toFixed(1).replace(".", ",")} °C` : "–"} · skor{" "}
            {tempScore ?? "–"}
          </span>
        </div>
      </div>

      <p className="text-[13px] ink-muted">
        Periksa kembali jawaban Anda. Skor akhir dihitung di server setelah dikirim.
      </p>
    </div>
  );
}

function SummaryCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[color:var(--surface)] px-4 py-3">
      <dt className="label-caps">{label}</dt>
      <dd className="mt-1 text-[14px] font-medium">{value || "–"}</dd>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="label-caps">
        {label}
      </label>
      {hint && <p className="-mt-1 text-xs ink-muted">{hint}</p>}
      {children}
      {error && (
        <p role="alert" className="text-[13px] text-[color:var(--color-stop)]">
          {error}
        </p>
      )}
    </div>
  );
}

function MotorIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7 fill-current">
      <path d="M19 12a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM5 12a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm9.5-9h3l.9 2H21v2h-2.1l1.6 3.6-1.8.8-2-4.4h-3.4l-2.4 4H8.2L6 12H3v-2h4.2l1.6 3h.7l2.4-4h-2.4V7h5V5Z" />
    </svg>
  );
}

function CarIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7 fill-current">
      <path d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11h1a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-1v1a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1H8v1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-1H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h1Zm2.1 0h9.8l-1.1-3.4a.5.5 0 0 0-.5-.35H8.7a.5.5 0 0 0-.5.35L7.1 11ZM7 13.5a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5Zm10 0a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5Z" />
    </svg>
  );
}
