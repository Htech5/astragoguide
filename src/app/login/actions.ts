"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { issueDeviceId, readDeviceId } from "@/lib/device-id";
import { FREE_ATTEMPTS, IP_BURST_LIMIT } from "@/lib/lockout";
import { verifyPassword } from "@/lib/password";
import {
  clearFailures,
  formatWait,
  getBurstStatus,
  getLockStatus,
  pruneAttempts,
  recordFailure,
} from "@/lib/rate-limit";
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

  // Lockout dihitung per perangkat, bukan per IP. Satu kantor berbagi satu IP NAT
  // dan satu akun bersama, jadi kunci per IP mengunci seluruh ruangan sekaligus.
  //
  // Cookie perangkat ditandatangani. Yang datang tanpa cookie sah diperlakukan
  // ketat: kuncinya IP, dengan kurva berlipat yang sama seperti sebelumnya.
  // Penyerang yang membuang cookie tiap permintaan selalu jatuh ke jalur ketat ini
  // dan terkunci setelah 3 kegagalan, jadi dia tidak bisa memanen cookie sah.
  const existingDevice = await readDeviceId();
  const device = existingDevice ?? (await issueDeviceId());
  const scope = existingDevice ? `dev:${device}` : `ip:${ip}`;
  const key = `${scope}|${username.toLowerCase()}`;
  // Pagar luar menutup celah terakhir: penyerang dengan banyak cookie sah.
  const burstKey = `burst:${ip}`;

  const burst = await getBurstStatus(burstKey, IP_BURST_LIMIT);
  if (burst.locked) {
    return {
      error: `Terlalu banyak percobaan gagal dari jaringan ini. Coba lagi dalam ${formatWait(burst.remainingSeconds)}.`,
      lockedUntilSeconds: burst.remainingSeconds,
    };
  }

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
    await Promise.all([recordFailure(key), recordFailure(burstKey)]);
    const next = await getLockStatus(key);
    if (next.locked) {
      return {
        error: `Username atau password salah. Akses dikunci ${formatWait(next.remainingSeconds)}.`,
        lockedUntilSeconds: next.remainingSeconds,
      };
    }
    const left = FREE_ATTEMPTS - next.failures;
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

  // Pagar luar tidak dibersihkan: kalau tidak, satu login berhasil akan mereset
  // hitungan serangan untuk seluruh IP.
  await clearFailures(key);
  void pruneAttempts().catch(() => undefined);

  await setSessionCookie({ userId: user.id, username: user.username, role: user.role }, remember);

  redirect(user.role === "ADMIN" ? "/admin" : "/form");
}
