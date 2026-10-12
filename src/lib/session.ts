import { cookies } from "next/headers";
import {
  createSessionToken,
  SESSION_COOKIE,
  verifySessionToken,
  type Role,
  type SessionPayload,
} from "./session-token";

export { SESSION_COOKIE, verifySessionToken };
export type { Role, SessionPayload };

export async function setSessionCookie(payload: SessionPayload, remember: boolean) {
  const { token, maxAge } = await createSessionToken(payload, remember);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // Tanpa "Ingat saya": cookie sesi, hilang saat browser ditutup.
    ...(remember ? { maxAge } : {}),
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export class SessionError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "SessionError";
  }
}

/** Lempar bila sesi tidak ada atau role tidak diizinkan. Dipakai di route handler dan server action. */
export async function requireRole(...allowed: Role[]): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) throw new SessionError("Sesi tidak ditemukan. Silakan masuk kembali.", 401);
  if (!allowed.includes(session.role)) {
    throw new SessionError("Anda tidak berhak mengakses sumber daya ini.", 403);
  }
  return session;
}
