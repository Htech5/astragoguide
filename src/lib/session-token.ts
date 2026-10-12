import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "goguide_session";

export type Role = "ADMIN" | "EMPLOYEE";

export interface SessionPayload {
  userId: string;
  username: string;
  role: Role;
}

export const SHORT_SESSION_SECONDS = 12 * 60 * 60; // 12 jam
export const REMEMBER_SESSION_SECONDS = 30 * 24 * 60 * 60; // 30 hari

function secret(): Uint8Array {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) {
    throw new Error("AUTH_SECRET wajib diatur dan minimal 32 karakter.");
  }
  return new TextEncoder().encode(value);
}

export async function createSessionToken(payload: SessionPayload, remember: boolean) {
  const maxAge = remember ? REMEMBER_SESSION_SECONDS : SHORT_SESSION_SECONDS;
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${maxAge}s`)
    .sign(secret());
  return { token, maxAge };
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret());
    const { userId, username, role } = payload as Record<string, unknown>;
    if (typeof userId !== "string" || typeof username !== "string") return null;
    if (role !== "ADMIN" && role !== "EMPLOYEE") return null;
    return { userId, username, role };
  } catch {
    return null;
  }
}
