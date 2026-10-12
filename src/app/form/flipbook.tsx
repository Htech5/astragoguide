"use client";

import dynamic from "next/dynamic";

// react-pdf touches `document` at module-eval time, which breaks server
// rendering. Load it only in the browser.
export const Flipbook = dynamic(
  () => import("./flipbook-inner").then((m) => m.Flipbook),
  { ssr: false, loading: () => <p className="p-6 text-sm ink-muted">Memuat panduan…</p> },
);
