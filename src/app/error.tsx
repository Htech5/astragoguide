"use client";

import { useEffect } from "react";

/**
 * Tanpa berkas ini, setiap kegagalan server memunculkan halaman bawaan Next
 * ("A server error occurred. Reload to try again.") yang tidak memberi petunjuk
 * apa pun, baik bagi pengguna maupun bagi kita saat menelusuri log.
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Kegagalan halaman", { message: error.message, digest: error.digest });
  }, [error]);

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[color:var(--color-astra-900)] px-4">
      <section className="w-full max-w-[380px] rounded-[26px] bg-[color:var(--surface)] px-6 py-7">
        <h1 className="display-2">Server sedang sibuk</h1>
        <p className="mt-2 text-[13px] ink-muted">
          Permintaan Anda tidak selesai. Coba lagi sebentar. Bila tetap gagal, hubungi PIC Safety
          cabang Anda dan sebutkan kode di bawah.
        </p>
        <button type="button" onClick={reset} className="btn-base btn-primary mt-5 w-full">
          Coba lagi
        </button>
        {error.digest && (
          <p className="mt-3 text-center font-mono text-[11px] ink-muted">Kode: {error.digest}</p>
        )}
      </section>
    </main>
  );
}
