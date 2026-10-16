import { NextResponse, type NextRequest } from "next/server";
import {
  DEVICE_COOKIE,
  DEVICE_MAX_AGE,
  readSignedDeviceId,
  signDeviceId,
} from "@/lib/device-id";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session-token";

/**
 * Cookie perangkat diterbitkan saat halaman login dibuka, bukan saat login
 * dikirim. Kalau menunggu pengiriman, percobaan pertama tiap perangkat belum
 * punya cookie dan jatuh ke jalur ketat per IP, sehingga tiga salah ketik dari
 * tiga orang berbeda mengunci semua orang yang baru mencoba pertama kali.
 */
async function ensureDeviceCookie(req: NextRequest) {
  const res = NextResponse.next();
  if (await readSignedDeviceId(req.cookies.get(DEVICE_COOKIE)?.value)) return res;

  res.cookies.set(DEVICE_COOKIE, await signDeviceId(crypto.randomUUID()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DEVICE_MAX_AGE,
  });
  return res;
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/login") return ensureDeviceCookie(req);

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (!session) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Karyawan tidak boleh membuka area admin. Admin diarahkan ke dashboard, bukan form.
  if (pathname.startsWith("/admin") && session.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/form", req.url));
  }
  // Halaman hasil boleh dibuka admin (pengecekan kepemilikan ada di halaman itu sendiri).
  const isResultPage = pathname.startsWith("/form/hasil");
  if (pathname.startsWith("/form") && !isResultPage && session.role !== "EMPLOYEE") {
    return NextResponse.redirect(new URL("/admin", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/form/:path*", "/admin/:path*"],
};
