"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { pruneAttempts } from "@/lib/rate-limit";
import { setSessionCookie } from "@/lib/session";

const LoginSchema = z.object({
  username: z.string().trim().min(1, "Username wajib diisi").max(100),
  password: z.string().min(1, "Password wajib diisi").max(200),
  remember: z.boolean(),
});

export interface LoginState {
  error?: string;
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

  const user = await prisma.user.findUnique({ where: { username } });
  const check = user ? await verifyPassword(password, user.passwordHash) : { ok: false };

  if (!user || !check.ok) {
    return { error: "Username atau password salah." };
  }

  // Tulis ulang hash lama ke cost sekarang supaya login berikutnya tidak berat.
  if (check.rehashed) {
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: check.rehashed },
    });
  }

  void pruneAttempts().catch(() => undefined);

  await setSessionCookie({ userId: user.id, username: user.username, role: user.role }, remember);

  redirect(user.role === "ADMIN" ? "/admin" : "/form");
}
