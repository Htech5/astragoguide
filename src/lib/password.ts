import bcrypt from "bcryptjs";

/**
 * bcryptjs adalah JavaScript murni, kira-kira 3-5x lebih lambat dari modul native.
 * Cost 12 memakan 1-2 detik CPU per percobaan masuk dan menyumbat satu-satunya
 * thread Node, jadi login beramai-ramai menumpuk sampai fungsi Vercel kehabisan
 * waktu. Cost 10 empat kali lebih cepat dan masih di atas anjuran OWASP.
 * ponytail: knob BCRYPT_COST bila nanti pindah ke bcrypt native atau argon2.
 */
export const BCRYPT_COST = Number(process.env.BCRYPT_COST) || 10;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

/**
 * Hash lama dengan cost lebih tinggi tetap diterima, lalu dikembalikan sebagai
 * `rehashed` supaya pemanggil menyimpannya ulang dengan cost sekarang. Login
 * berikutnya untuk akun itu jadi ringan.
 */
export async function verifyPassword(
  password: string,
  hash: string,
): Promise<{ ok: boolean; rehashed?: string }> {
  if (!(await bcrypt.compare(password, hash))) return { ok: false };
  if (bcrypt.getRounds(hash) <= BCRYPT_COST) return { ok: true };
  return { ok: true, rehashed: await hashPassword(password) };
}
