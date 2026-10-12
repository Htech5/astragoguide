import type { FinalStatus, Rag } from "@/lib/scoring";

const SOLID: Record<Rag, string> = {
  HIJAU: "var(--color-ok)",
  KUNING: "var(--color-warn)",
  MERAH: "var(--color-stop)",
};

const SOFT: Record<Rag, string> = {
  HIJAU: "var(--color-ok-soft)",
  KUNING: "var(--color-warn-soft)",
  MERAH: "var(--color-stop-soft)",
};

/** Ikon pembeda agar status tidak hanya dibedakan lewat warna. */
function StatusGlyph({ tone }: { tone: Rag }) {
  if (tone === "HIJAU") {
    return (
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 shrink-0 fill-current">
        <path d="M6.6 11.4 3.4 8.2l1.2-1.2 2 2 4.8-4.8 1.2 1.2-6 6Z" />
      </svg>
    );
  }
  if (tone === "KUNING") {
    return (
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 shrink-0 fill-current">
        <path d="M8 1.5a1.4 1.4 0 0 1 1.2.7l5.6 9.7A1.4 1.4 0 0 1 13.6 14H2.4a1.4 1.4 0 0 1-1.2-2.1L6.8 2.2A1.4 1.4 0 0 1 8 1.5Zm-.8 4.9v3.4h1.6V6.4H7.2Zm0 4.4v1.6h1.6v-1.6H7.2Z" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 shrink-0 fill-current">
      <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm0 1.6a5.4 5.4 0 0 1 3.2 9.7L4.3 4.9A5.4 5.4 0 0 1 8 2.6Zm0 10.8a5.4 5.4 0 0 1-3.2-9.7l6.9 7.4A5.4 5.4 0 0 1 8 13.4Z" />
    </svg>
  );
}

function Pill({ tone, label, solid }: { tone: Rag; label: string; solid: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold tracking-wide"
      style={
        solid
          ? { background: SOLID[tone], color: "#ffffff" }
          : { background: SOFT[tone], color: SOLID[tone] }
      }
    >
      <StatusGlyph tone={tone} />
      {label}
    </span>
  );
}

export function RagBadge({
  status,
  label,
  solid = false,
}: {
  status: Rag;
  label: string;
  solid?: boolean;
}) {
  return <Pill tone={status} label={label} solid={solid} />;
}

export function FinalBadge({
  status,
  label,
  solid = true,
}: {
  status: FinalStatus;
  label: string;
  solid?: boolean;
}) {
  const tone: Rag = status === "SIAP_JALAN" ? "HIJAU" : status === "HOLD" ? "KUNING" : "MERAH";
  return <Pill tone={tone} label={label} solid={solid} />;
}

export function statusAccent(tone: Rag): string {
  return SOLID[tone];
}

export function statusSoft(tone: Rag): string {
  return SOFT[tone];
}
