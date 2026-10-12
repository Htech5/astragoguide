import { BrandLogo } from "./brand-logo";

export function AppHeader({ username, subtitle }: { username: string; subtitle?: string }) {
  return (
    <header className="relative overflow-hidden bg-[color:var(--color-astra-500)] pb-14 text-white">
      {/* Roda dekoratif di latar */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 200"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <g stroke="#ffffff" strokeOpacity="0.14" fill="none" strokeWidth="1.5">
          <circle cx="352" cy="34" r="46" />
          <circle cx="352" cy="34" r="15" />
          <circle cx="300" cy="150" r="26" />
          <circle cx="300" cy="150" r="8.5" />
        </g>
      </svg>

      <div className="relative mx-auto w-full max-w-5xl px-4 pt-4 sm:px-6 sm:pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BrandLogo variant="gelap" height={22} />
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-[color:var(--color-astra-100)] sm:inline">
              Masuk sebagai <span className="font-semibold text-white">{username}</span>
            </span>
            <form action="/logout" method="post">
              <button type="submit" className="btn-base btn-on-solid px-4 py-1.5 text-[13px]">
                Keluar
              </button>
            </form>
          </div>
        </div>

        {subtitle && (
          <div className="pt-6 pb-2">
            <p className="label-caps text-[color:var(--color-astra-100)]">Pemeriksaan harian</p>
            <h1 className="display-1 mt-1 text-white">{subtitle}</h1>
          </div>
        )}
      </div>

      {/* Tepi bawah berbentuk ombak, bukan satu lengkung tunggal */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 90"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[52px] w-full sm:h-[66px]"
      >
        <path
          d="M0 54 C 90 14, 190 14, 280 48 C 370 82, 470 86, 560 56 C 650 26, 750 18, 840 44 C 930 70, 1030 78, 1120 54 C 1210 30, 1320 26, 1440 52 L1440 90 L0 90 Z"
          fill="var(--paper)"
        />
        <path
          d="M0 54 C 90 14, 190 14, 280 48 C 370 82, 470 86, 560 56 C 650 26, 750 18, 840 44 C 930 70, 1030 78, 1120 54 C 1210 30, 1320 26, 1440 52"
          stroke="var(--color-accent)"
          strokeWidth="3"
          fill="none"
          opacity="0.9"
        />
      </svg>
    </header>
  );
}
