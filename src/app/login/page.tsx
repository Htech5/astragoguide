import Image from "next/image";
import { redirect } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { getSession } from "@/lib/session";
import { LoginForm } from "./login-form";
import { WheelWave } from "./wheel-wave";

export const metadata = { title: `Masuk – ${BRAND.appName}` };

// bcrypt dan kueri database bisa menumpuk saat puluhan orang masuk serentak.
// Batas bawaan Vercel (10-15 detik) memutus permintaan di tengah jalan.
// Server action mewarisi batas ini dari halaman yang memanggilnya.
export const maxDuration = 60;

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect(session.role === "ADMIN" ? "/admin" : "/form");

  const logoHeight = 22;
  const logoWidth = Math.round((BRAND.logoWidth / BRAND.logoHeight) * logoHeight);

  return (
    // Tinggi dikunci ke layar agar tidak ada gulir di ponsel dan tablet.
    <main className="relative flex h-[100dvh] items-center justify-center overflow-hidden bg-[color:var(--color-astra-900)] px-4 py-4">
      <WheelWave />

      <section className="relative w-full max-w-[360px] overflow-hidden rounded-[26px] bg-[color:var(--surface)] shadow-[0_24px_60px_-30px_rgba(0,0,0,0.65)] sm:max-w-sm">
        {/* Kepala kartu: blok biru solid dengan motif roda */}
        <header className="relative overflow-hidden bg-[color:var(--color-astra-500)] px-5 pt-5 pb-7 sm:px-6">
          <svg
            aria-hidden="true"
            viewBox="0 0 320 120"
            preserveAspectRatio="xMidYMid slice"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <g stroke="#ffffff" strokeOpacity="0.18" fill="none" strokeWidth="1.5">
              <circle cx="286" cy="22" r="34" />
              <circle cx="286" cy="22" r="11" />
              <circle cx="286" cy="22" r="34" strokeDasharray="4 7" />
              <circle cx="246" cy="96" r="20" />
              <circle cx="246" cy="96" r="6.5" />
            </g>
            <circle
              cx="-6"
              cy="4"
              r="58"
              stroke="var(--color-accent)"
              strokeWidth="3"
              fill="none"
            />
            <circle cx="-6" cy="4" r="80" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="1.5" fill="none" />
          </svg>

          <div className="relative flex items-center justify-center gap-3">
            <span className="rounded-xl bg-white px-2.5 py-1.5">
              <Image
                src={BRAND.logoPath}
                alt={`Logo ${BRAND.organization}`}
                width={logoWidth}
                height={logoHeight}
                style={{ height: logoHeight, width: "auto" }}
                priority
              />
            </span>
            <span className="border-l border-white/30 pl-3 leading-tight">
              <span className="block font-display text-[15px] font-semibold tracking-tight text-white">
                {BRAND.appName}
              </span>
              <span className="block text-[11px] text-[color:var(--color-astra-100)]">
                {BRAND.appTagline}
              </span>
            </span>
          </div>
        </header>

        {/* Lekuk penghubung antara kepala biru dan badan kartu */}
        <div className="-mt-4 rounded-t-[22px] bg-[color:var(--surface)] px-5 pt-5 pb-5 sm:px-7 sm:pt-6">
          <h1 className="display-2">Masuk</h1>
          <p className="mt-1.5 text-[13px] ink-muted">
            Gunakan akun yang diberikan PIC Safety cabang Anda.
          </p>

          <div className="mt-5">
            <LoginForm />
          </div>
        </div>
      </section>
    </main>
  );
}
