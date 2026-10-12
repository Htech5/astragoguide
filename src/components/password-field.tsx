"use client";

import { useId, useState } from "react";

interface Props {
  name: string;
  id?: string;
  label?: string;
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  className?: string;
}

/** Kolom password dengan tombol lihat dan sembunyikan. */
export function PasswordField({
  name,
  id,
  label,
  autoComplete = "current-password",
  required = false,
  minLength,
  maxLength,
  className = "",
}: Props) {
  const fallbackId = useId();
  const fieldId = id ?? fallbackId;
  const [visible, setVisible] = useState(false);

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={fieldId} className="label-caps">
          {label}
        </label>
      )}
      <div
        className="flex items-center gap-1 rounded-[var(--radius-sm)] border border-[color:var(--line)] bg-[color:var(--surface)] pr-1 pl-3 focus-within:border-[color:var(--color-astra-500)]"
      >
        <input
          id={fieldId}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required={required}
          minLength={minLength}
          maxLength={maxLength}
          className="w-full bg-transparent py-2.5 text-[15px] outline-none"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
          aria-pressed={visible}
          className="shrink-0 rounded-full p-1.5 text-[color:var(--ink-muted)] hover:bg-[color:var(--surface-sunken)]"
        >
          {visible ? (
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 fill-current">
              <path d="M3.3 2.3 2 3.6l2.6 2.6A10.8 10.8 0 0 0 1 10s3.3 6 9 6a9.6 9.6 0 0 0 4.2-1l2.2 2.2 1.3-1.3L3.3 2.3Zm4.4 7 3 3a2.3 2.3 0 0 1-3-3ZM10 4c-1 0-1.9.1-2.7.4l1.7 1.7A2.3 2.3 0 0 1 12.3 10l2.6 2.6A10.5 10.5 0 0 0 19 10s-3.3-6-9-6Z" />
            </svg>
          ) : (
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 fill-current">
              <path d="M10 4c-5.7 0-9 6-9 6s3.3 6 9 6 9-6 9-6-3.3-6-9-6Zm0 10a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm0-1.8a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4Z" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
