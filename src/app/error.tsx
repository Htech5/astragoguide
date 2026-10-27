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

  const isNetworkError = /failed to fetch|network|load failed/i.test(error.message);
  const isTimeout = /timeout|aborted/i.test(error.message) || error.name === "AbortError";

  const title = isNetworkError
    ? "Koneksi terputus"
    : isTimeout
      ? "Permintaan terlalu lama"
      : "Server sedang sibuk";
  const body = isNetworkError
    ? "Periksa koneksi internet lalu coba lagi."
    : isTimeout
      ? "Jaringan atau perangkat lambat merespons. Coba lagi."
      : "Permintaan Anda tidak selesai. Coba lagi sebentar.";

  // digest = Next menandai error server; tanpa itu (error jaringan/device di sisi klien)
  // pakai nama+pesan sebagai kode supaya tetap bisa dilacak tanpa log server.
  const code = error.digest ?? `${error.name || "Error"}:${error.message}`.slice(0, 60);

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[color:var(--color-astra-900)] px-4">
      <section className="w-full max-w-[380px] rounded-[26px] bg-[color:var(--surface)] px-6 py-7">
        <h1 className="display-2">{title}</h1>
        <p className="mt-2 text-[13px] ink-muted">
          {body} Bila tetap gagal, kirim kode di bawah ke admin untuk dicek.
        </p>
        <button type="button" onClick={reset} className="btn-base btn-primary mt-5 w-full">
          Coba lagi
        </button>
        <p className="mt-3 text-center font-mono text-[11px] ink-muted">Kode: {code}</p>
      </section>
    </main>
  );
}
