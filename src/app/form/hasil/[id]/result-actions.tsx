"use client";

import { useState } from "react";

export function ResultActions({ summaryText }: { summaryText: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <button type="button" onClick={copy} className="btn-base btn-primary">
        {copied ? "Ringkasan tersalin" : "Salin ringkasan hasil"}
      </button>
      <button type="button" onClick={() => window.print()} className="btn-base btn-secondary">
        Cetak atau simpan PDF
      </button>
    </>
  );
}
