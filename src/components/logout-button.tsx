"use client";

import { useEffect, useState } from "react";

/** Roda berputar, memakai bahasa visual yang sama dengan latar halaman masuk. */
function WheelSpinner() {
  const spokes = 6;
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="size-14 animate-spin text-[color:var(--color-accent)] motion-reduce:animate-none"
    >
      <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="24" cy="24" r="6.5" stroke="currentColor" strokeWidth="2.5" />
      {Array.from({ length: spokes }, (_, i) => {
        const a = (i / spokes) * Math.PI * 2;
        return (
          <line
            key={i}
            x1={24 + Math.cos(a) * 6.5}
            y1={24 + Math.sin(a) * 6.5}
            x2={24 + Math.cos(a) * 19}
            y2={24 + Math.sin(a) * 19}
            stroke="currentColor"
            strokeWidth="2"
          />
        );
      })}
      {/* Satu jeruji tebal supaya putarannya terbaca, roda simetris terlihat diam. */}
      <line x1="24" y1="5" x2="24" y2="17.5" stroke="currentColor" strokeWidth="4" />
    </svg>
  );
}

/**
 * Form tetap POST biasa ke /logout, jadi tanpa JavaScript tombol ini masih bekerja.
 * Overlay hanya lapisan tampilan sambil menunggu respons 303 dan pindah halaman.
 */
export function LogoutButton({ className }: { className: string }) {
  const [keluar, setKeluar] = useState(false);
  const [lambat, setLambat] = useState(false);

  useEffect(() => {
    if (!keluar) return;
    // Jaring aman: kalau jaringan menggantung, beri jalan keluar, jangan layar mati.
    const timer = setTimeout(() => setLambat(true), 8000);
    return () => clearTimeout(timer);
  }, [keluar]);

  return (
    <>
      <form action="/logout" method="post" onSubmit={() => setKeluar(true)}>
        <button type="submit" className={className} disabled={keluar}>
          Keluar
        </button>
      </form>

      {keluar && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[color:var(--color-astra-900)]/80 px-4 backdrop-blur-sm"
        >
          <div className="flex w-full max-w-[280px] flex-col items-center gap-4 rounded-[var(--radius-lg)] bg-[color:var(--surface)] px-6 py-8">
            <WheelSpinner />
            <p className="text-[15px] font-semibold">Sedang keluar…</p>
            {lambat && (
              <p className="text-center text-[13px] ink-muted">
                Jaringan lambat. Muat ulang halaman bila tidak berpindah.
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
