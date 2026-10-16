"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  clearFailures,
  formatWait,
  getLockStatus,
  pruneAttempts,
  recordFailure,
} from "@/lib/rate-limit";
import { verifyPassword } from "@/lib/password";
import { setSessionCookie } from "@/lib/session";

const LoginSchema = z.object({
  username: z.string().trim().min(1, "Username wajib diisi").max(100),
  password: z.string().min(1, "Password wajib diisi").max(200),
  remember: z.boolean(),
});

export interface LoginState {
  error?: string;
  lockedUntilSeconds?: number;
}

async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = LoginSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
    remember: formData.get("remember") === "on",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data login tidak valid." };
  }

  const { username, password, remember } = parsed.data;
  const ip = await clientIp();
  const key = `${ip}|${username.toLowerCase()}`;

  const lock = await getLockStatus(key);
  if (lock.locked) {
    return {
      error: `Terlalu banyak percobaan gagal. Coba lagi dalam ${formatWait(lock.remainingSeconds)}.`,
      lockedUntilSeconds: lock.remainingSeconds,
    };
  }

  const user = await prisma.user.findUnique({ where: { username } });
  const check = user ? await verifyPassword(password, user.passwordHash) : { ok: false };

  if (!user || !check.ok) {
    await recordFailure(key);
    const next = await getLockStatus(key);
    if (next.locked) {
      return {
        error: `Username atau password salah. Akses dikunci ${formatWait(next.remainingSeconds)}.`,
        lockedUntilSeconds: next.remainingSeconds,
      };
    }
    const left = 3 - next.failures;
    return {
      error: `Username atau password salah.${left > 0 ? ` Sisa ${left} percobaan sebelum dikunci.` : ""}`,
    };
  }

  // Tulis ulang hash lama ke cost sekarang supaya login berikutnya tidak berat.
  if (check.rehashed) {
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: check.rehashed },
    });
  }

  await clearFailures(key);
  void pruneAttempts().catch(() => undefined);

  await setSessionCookie({ userId: user.id, username: user.username, role: user.role }, remember);

  redirect(user.role === "ADMIN" ? "/admin" : "/form");
}
