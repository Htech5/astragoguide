"use client";

import { upload } from "@vercel/blob/client";
import { useState } from "react";
import { savePdfUrl } from "./actions";

const MAX_PDF_BYTES = 10 * 1024 * 1024;

/** Nama file disanitasi agar aman dipakai sebagai path di penyimpanan. */
function sanitizeName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-80);
}

async function hasPdfMagicBytes(file: File) {
  const header = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  return String.fromCharCode(...header) === "%PDF-";
}

export function PdfUpload({ currentName }: { currentName: string }) {
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleChange(file: File | undefined) {
    if (!file) return;
    setError(null);
    setStatus(null);

    if (file.type !== "application/pdf") {
      setError("File harus berformat PDF.");
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setError("Ukuran file maksimal 10 MB.");
      return;
    }
    if (!(await hasPdfMagicBytes(file))) {
      setError("Isi file bukan PDF yang valid.");
      return;
    }

    setBusy(true);
    try {
      const blob = await upload(`panduan/${sanitizeName(file.name)}`, file, {
        access: "public",
        handleUploadUrl: "/api/pdf",
        contentType: "application/pdf",
      });

      const form = new FormData();
      form.set("url", blob.url);
      form.set("name", file.name);
      const result = await savePdfUrl({}, form);
      if (result.error) setError(result.error);
      else setStatus(result.success ?? "File panduan diperbarui.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengunggah file.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="pdf" className="label-caps">
        Unggah atau ganti file PDF panduan (maksimal 10 MB)
      </label>
      <input
        id="pdf"
        type="file"
        accept="application/pdf"
        disabled={busy}
        onChange={(e) => handleChange(e.target.files?.[0])}
        className="block w-full text-[13px] file:mr-3 file:border file:border-[color:var(--line)] file:bg-[color:var(--surface)] file:px-3 file:py-1.5 file:text-[13px] file:font-medium"
      />
      {currentName && (
        <p className="text-xs ink-muted">File saat ini: {currentName}</p>
      )}
      {busy && <p className="text-sm ink-muted">Mengunggah…</p>}
      {status && (
        <p role="status" className="text-sm font-medium text-[color:var(--color-ok)]">
          {status}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-[color:var(--color-stop)]">
          {error}
        </p>
      )}
    </div>
  );
}
