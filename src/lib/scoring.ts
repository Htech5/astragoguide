export type Score = 0 | 1 | 2;
export type Rag = "HIJAU" | "KUNING" | "MERAH";
export type FinalStatus = "SIAP_JALAN" | "HOLD" | "TIDAK_JALAN";

export interface ScoredItem {
  label: string;
  score: Score;
  isCritical: boolean;
}

export interface VrcThresholds {
  greenPercent: number;
  yellowPercent: number;
}

export interface FitThresholds {
  greenScore: number;
  yellowScore: number;
}

export const DEFAULT_VRC_THRESHOLDS: VrcThresholds = { greenPercent: 85, yellowPercent: 70 };
export const DEFAULT_FIT_THRESHOLDS: FitThresholds = { greenScore: 15, yellowScore: 11 };

export interface TempThresholds {
  normalMin: number;
  normalMax: number;
  warnLowMin: number;
  feverMin: number;
}

export const DEFAULT_TEMP_THRESHOLDS: TempThresholds = {
  normalMin: 36.1,
  normalMax: 37.2,
  warnLowMin: 35.5,
  feverMin: 37.5,
};

export interface RagResult {
  score: number;
  max: number;
  percent: number;
  status: Rag;
  baseStatus: Rag;
  reason: string | null;
}

export const VRC_LABEL: Record<Rag, string> = { HIJAU: "READY", KUNING: "HOLD", MERAH: "STOP" };
export const FIT_LABEL: Record<Rag, string> = { HIJAU: "FIT", KUNING: "HOLD", MERAH: "NOT FIT" };
export const FINAL_LABEL: Record<FinalStatus, string> = {
  SIAP_JALAN: "SIAP JALAN",
  HOLD: "HOLD",
  TIDAK_JALAN: "TIDAK DISARANKAN",
};

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Terima "37,5" atau "37.5". Null bila bukan angka atau di luar 30,0-45,0. */
export function parseTemperature(input: string | number): number | null {
  const raw = typeof input === "number" ? String(input) : input.trim().replace(",", ".");
  if (!/^\d{1,2}(\.\d+)?$/.test(raw)) return null;
  const value = round1(Number(raw));
  if (value < 30 || value > 45) return null;
  return value;
}

export function temperatureScore(
  celsius: number,
  t: TempThresholds = DEFAULT_TEMP_THRESHOLDS,
): Score {
  const value = round1(celsius);
  if (value >= t.feverMin || value < t.warnLowMin) return 0;
  if (value >= t.normalMin && value <= t.normalMax) return 2;
  return 1;
}

/** Keterangan suhu. Skor 0 bisa berarti demam atau suhu terlalu rendah, jadi nilainya ikut dibaca. */
export function temperatureNote(
  celsius: number,
  t: TempThresholds = DEFAULT_TEMP_THRESHOLDS,
): string {
  const value = round1(celsius);
  if (value >= t.feverMin) return "Indikasi demam";
  if (value < t.warnLowMin) return "Suhu tubuh terlalu rendah";
  if (value >= t.normalMin && value <= t.normalMax) return "Normal";
  return "Ambang batas";
}

function applyCriticalOverride(
  items: ScoredItem[],
  baseStatus: Rag,
): { status: Rag; reason: string | null } {
  const criticalZero = items.find((i) => i.isCritical && i.score === 0);
  if (criticalZero) {
    return {
      status: "MERAH",
      reason: `Status otomatis MERAH karena item kritikal '${criticalZero.label}' bernilai 0`,
    };
  }
  const criticalOne = items.find((i) => i.isCritical && i.score === 1);
  if (criticalOne && baseStatus === "HIJAU") {
    return {
      status: "KUNING",
      reason: `Status diturunkan menjadi KUNING karena item kritikal '${criticalOne.label}' bernilai 1`,
    };
  }
  return { status: baseStatus, reason: null };
}

export function computeVrc(
  items: ScoredItem[],
  thresholds: VrcThresholds = DEFAULT_VRC_THRESHOLDS,
): RagResult {
  const score = items.reduce((sum, i) => sum + i.score, 0);
  const max = items.length * 2;
  const percent = max > 0 ? round1((score / max) * 100) : 0;
  const baseStatus: Rag =
    percent >= thresholds.greenPercent
      ? "HIJAU"
      : percent >= thresholds.yellowPercent
        ? "KUNING"
        : "MERAH";
  const { status, reason } = applyCriticalOverride(items, baseStatus);
  return { score, max, percent, status, baseStatus, reason };
}

export function computeFit(
  items: ScoredItem[],
  thresholds: FitThresholds = DEFAULT_FIT_THRESHOLDS,
): RagResult {
  const score = items.reduce((sum, i) => sum + i.score, 0);
  const max = items.length * 2;
  const percent = max > 0 ? round1((score / max) * 100) : 0;
  const baseStatus: Rag =
    score >= thresholds.greenScore ? "HIJAU" : score >= thresholds.yellowScore ? "KUNING" : "MERAH";
  const { status, reason } = applyCriticalOverride(items, baseStatus);
  return { score, max, percent, status, baseStatus, reason };
}

export function finalStatus(vrc: Rag, fit: Rag): FinalStatus {
  if (vrc === "MERAH" || fit === "MERAH") return "TIDAK_JALAN";
  if (vrc === "KUNING" || fit === "KUNING") return "HOLD";
  return "SIAP_JALAN";
}

export const FINAL_MEANING: Record<FinalStatus, string> = {
  SIAP_JALAN: "Karyawan dapat memulai mobilisasi sesuai rencana.",
  HOLD: "Mobilisasi disarankan ditunda sampai perbaikan atau pemulihan selesai dan penilaian ulang menghasilkan status hijau.",
  TIDAK_JALAN: "Mobilisasi hari ini direkomendasikan tidak dilakukan. Jadwalkan ulang atau alihkan penugasan setelah berkoordinasi dengan atasan.",
};
