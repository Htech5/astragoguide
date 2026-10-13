/** Indikator loading visual. `label` tetap diumumkan ke screen reader meski teksnya disembunyikan. */
export function Spinner({ label, className = "size-4" }: { label: string; className?: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg className={`${className} animate-spin`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" strokeOpacity="0.25" />
        <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}
