import { prisma } from "./db";
import {
  ATTEMPT_TTL_MINUTES,
  burstRemainingSeconds,
  IP_BURST_WINDOW_MINUTES,
  lockSecondsFor,
} from "./lockout";

export { formatWait } from "./lockout";

export interface LockStatus {
  locked: boolean;
  remainingSeconds: number;
  failures: number;
}

export async function getLockStatus(key: string): Promise<LockStatus> {
  const since = new Date(Date.now() - ATTEMPT_TTL_MINUTES * 60 * 1000);
  const attempts = await prisma.loginAttempt.findMany({
    where: { key, createdAt: { gte: since } },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });

  const failures = attempts.length;
  const lockSeconds = lockSecondsFor(failures);
  if (lockSeconds === 0 || !attempts[0]) {
    return { locked: false, remainingSeconds: 0, failures };
  }

  const elapsed = (Date.now() - attempts[0].createdAt.getTime()) / 1000;
  const remaining = Math.ceil(lockSeconds - elapsed);
  return { locked: remaining > 0, remainingSeconds: Math.max(0, remaining), failures };
}

/**
 * Pagar luar: memblokir bila kegagalan dalam jendela sudah mencapai `limit`.
 * Blokir berakhir sendiri saat kegagalan tertua keluar dari jendela, jadi tidak
 * ada efek berlipat seperti lockout per perangkat.
 */
export async function getBurstStatus(
  key: string,
  limit: number,
  windowMinutes = IP_BURST_WINDOW_MINUTES,
): Promise<LockStatus> {
  const since = new Date(Date.now() - windowMinutes * 60 * 1000);
  const attempts = await prisma.loginAttempt.findMany({
    where: { key, createdAt: { gte: since } },
    orderBy: { createdAt: "asc" },
    select: { createdAt: true },
  });

  const failures = attempts.length;
  const oldest = attempts[0];
  if (failures < limit || !oldest) {
    return { locked: false, remainingSeconds: 0, failures };
  }

  const age = (Date.now() - oldest.createdAt.getTime()) / 1000;
  const remaining = burstRemainingSeconds(age, windowMinutes);
  return { locked: remaining > 0, remainingSeconds: remaining, failures };
}

export async function recordFailure(key: string): Promise<void> {
  await prisma.loginAttempt.create({ data: { key } });
}

export async function clearFailures(key: string): Promise<void> {
  await prisma.loginAttempt.deleteMany({ where: { key } });
}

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
