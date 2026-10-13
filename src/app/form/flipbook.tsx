"use client";

import dynamic from "next/dynamic";
import { Spinner } from "@/components/spinner";

// react-pdf touches `document` at module-eval time, which breaks server
// rendering. Load it only in the browser.
export const Flipbook = dynamic(
  () => import("./flipbook-inner").then((m) => m.Flipbook),
  {
    ssr: false,
    loading: () => (
      <div className="flex justify-center p-6">
        <Spinner label="Memuat panduan…" className="size-6" />
      </div>
    ),
  },
);
