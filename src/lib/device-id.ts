import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";

export const DEVICE_COOKIE = "goguide_device";

/** Cookie perangkat dipakai hanya untuk memisahkan penghitung lockout, jadi boleh lama. */
export const DEVICE_MAX_AGE = 365 * 24 * 60 * 60;

function secret(): Uint8Array {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) {
    throw new Error("AUTH_SECRET wajib diatur dan minimal 32 karakter.");
  }
  return new TextEncoder().encode(value);
}

/**
 * Id ditandatangani supaya penyerang tidak bisa mengarang cookie baru tiap
 * permintaan untuk mendapat penghitung lockout yang selalu bersih. Cookie
 * karangan gagal verifikasi dan diperlakukan seperti tidak ada cookie.
 */
export async function signDeviceId(id: string): Promise<string> {
  return new SignJWT({ did: id })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .sign(secret());
}

export async function readSignedDeviceId(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const { did } = payload as Record<string, unknown>;
    return typeof did === "string" && did.length > 0 ? did : null;
  } catch {
    return null;
  }
}

/** Id perangkat yang terbukti kita terbitkan sendiri, atau null. */
export async function readDeviceId(): Promise<string | null> {
  const store = await cookies();
  return readSignedDeviceId(store.get(DEVICE_COOKIE)?.value);
}

/** Terbitkan id baru dan simpan di cookie. Hanya dipanggil dari server action. */
export async function issueDeviceId(): Promise<string> {
  const id = crypto.randomUUID();
  const store = await cookies();
  store.set(DEVICE_COOKIE, await signDeviceId(id), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DEVICE_MAX_AGE,
  });
  return id;
}
