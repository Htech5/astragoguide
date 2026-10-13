import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

const csp = [
  "default-src 'self'",
  // Next.js menyuntikkan script inline untuk hydration. 'unsafe-eval' hanya dipakai React saat dev.
  // 'wasm-unsafe-eval' tetap perlu di production untuk codec JPX/JBIG2 WASM bawaan pdf.js (flipbook panduan).
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' ${isDev ? "'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https://*.public.blob.vercel-storage.com https://i.ytimg.com",
  "media-src 'self' blob:",
  "connect-src 'self' https://*.public.blob.vercel-storage.com https://blob.vercel-storage.com",
  // Worker thread pdf.js (vendored sebagai /pdf.worker.min.mjs). Tanpa ini, konstruksi Worker
  // dibisukan oleh CSP di production dan flipbook panduan macet di "Memuat panduan…" tanpa error.
  "worker-src 'self' blob:",
  "frame-src https://www.youtube-nocookie.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  // Seluruh halaman bergantung pada sesi dan data database, jadi tidak ada yang diprerender.
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          // Browser mengabaikan header ini di luar HTTPS, jadi aman dikirim di dev juga.
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), geolocation=(), microphone=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
