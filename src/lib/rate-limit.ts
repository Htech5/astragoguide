import { prisma } from "./db";
import { ATTEMPT_TTL_MINUTES } from "./lockout";

/** Buang catatan lama agar tabel tidak tumbuh tanpa batas. */
export async function pruneAttempts(): Promise<void> {
  const before = new Date(Date.now() - ATTEMPT_TTL_MINUTES * 60 * 1000);
  await prisma.loginAttempt.deleteMany({ where: { createdAt: { lt: before } } });
}

/** Pembatas sederhana berbasis jumlah, dipakai endpoint submit. */
export async function countRecentAttempts(key: string, windowMinutes: number): Promise<number> {
  const since = new Date(Date.now() - windowMinutes * 60 * 1000);
  return prisma.loginAttempt.count({ where: { key, createdAt: { gte: since } } });
}

export async function recordAttempt(key: string): Promise<void> {
  await prisma.loginAttempt.create({ data: { key } });
}
