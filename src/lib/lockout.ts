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

/**
 * Pagar luar per IP. Lockout utama dihitung per perangkat, jadi penyerang yang
 * memutar banyak cookie sah akan lolos dari lapis itu. Pagar ini membatasi total
 * kegagalan dari satu IP. Ambangnya longgar: satu ruangan 90 orang wajar
 * menghasilkan belasan salah ketik dalam 15 menit, penyerang otomatis menembus
 * angka ini dalam hitungan detik.
 * ponytail: knob LOGIN_IP_BURST_LIMIT bila jumlah pengguna per lokasi berubah.
 */
export const IP_BURST_LIMIT = Number(process.env.LOGIN_IP_BURST_LIMIT) || 40;
export const IP_BURST_WINDOW_MINUTES = 15;

/** Sisa detik sampai kegagalan tertua keluar dari jendela pagar luar. */
export function burstRemainingSeconds(
  oldestAgeSeconds: number,
  windowMinutes = IP_BURST_WINDOW_MINUTES,
): number {
  return Math.max(0, Math.ceil(windowMinutes * 60 - oldestAgeSeconds));
}

export function lockSecondsFor(failures: number): number {
  if (failures < FREE_ATTEMPTS) return 0;
  return Math.min(BASE_LOCK_SECONDS * 2 ** (failures - FREE_ATTEMPTS), MAX_LOCK_SECONDS);
}

export function formatWait(seconds: number): string {
  if (seconds < 60) return `${seconds} detik`;
  return `${Math.ceil(seconds / 60)} menit`;
}
