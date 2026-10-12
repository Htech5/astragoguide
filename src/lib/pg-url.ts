/**
 * Driver pg memperingatkan bahwa sslmode=require/prefer/verify-ca saat ini diperlakukan
 * sama seperti verify-full, dan artinya akan berubah di versi berikutnya. Kita tuliskan
 * verify-full secara eksplisit supaya perilakunya tetap sama tanpa peringatan.
 */
export function normalizeSslMode(connectionString: string): string {
  return connectionString.replace(
    /([?&]sslmode=)(require|prefer|verify-ca)\b/i,
    "$1verify-full",
  );
}
