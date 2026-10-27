import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session-token";

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/login") return NextResponse.next();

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
