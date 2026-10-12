/**
 * Aturan penguncian login, murni tanpa akses database agar mudah diuji.
 * 3 kegagalan beruntun = tunggu 1 menit. Tiap kegagalan berikutnya menggandakan
 * waktu tunggu (1, 2, 4, 8, ... menit) sampai batas 60 menit.
 */
export const FREE_ATTEMPTS = 3;
export const BASE_LOCK_SECONDS = 60;
export const MAX_LOCK_SECONDS = 60 * 60;
/** Kegagalan yang lebih tua dari ini dianggap kedaluwarsa. */
export const ATTEMPT_TTL_MINUTES = 24 * 60;

export function lockSecondsFor(failures: number): number {
  if (failures < FREE_ATTEMPTS) return 0;
  return Math.min(BASE_LOCK_SECONDS * 2 ** (failures - FREE_ATTEMPTS), MAX_LOCK_SECONDS);
}

export function formatWait(seconds: number): string {
  if (seconds < 60) return `${seconds} detik`;
  return `${Math.ceil(seconds / 60)} menit`;
}
