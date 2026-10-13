"use client";

import { useEffect, useState, type ComponentType } from "react";
import { Spinner } from "@/components/spinner";

/** Tinggi cadangan sementara modul dimuat, menyamai tinggi awal buku. */
const PLACEHOLDER_HEIGHT = 424;

// react-pdf menyentuh `document` saat modul dievaluasi, jadi hanya boleh dimuat
// di browser. Importnya diselesaikan lewat state biasa, bukan next/dynamic:
// next/dynamic memakai React.lazy + Suspense, dan React menyembunyikan pohon
// yang ter-suspend dengan `display: none !important` — terlihat sebagai buku
// yang muncul lalu hilang berulang kali selama loading.
export function Flipbook() {
  const [Inner, setInner] = useState<ComponentType | null>(null);

  useEffect(() => {
    let active = true;
    void import("./flipbook-inner").then((m) => {
      if (active) setInner(() => m.Flipbook);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!Inner) {
    return (
      <div
        className="flex items-center justify-center"
        style={{ height: PLACEHOLDER_HEIGHT }}
      >
        <Spinner label="Memuat panduan…" className="size-6" />
      </div>
    );
  }

  return <Inner />;
}
