import Image from "next/image";
import { BRAND } from "@/lib/brand";

interface Props {
  /** "gelap" = logo dibungkus bidang putih agar terbaca di atas latar biru tua. */
  variant?: "gelap" | "terang";
  height?: number;
  withText?: boolean;
}

export function BrandLogo({ variant = "terang", height = 24, withText = true }: Props) {
  const onDark = variant === "gelap";
  const width = Math.round((BRAND.logoWidth / BRAND.logoHeight) * height);

  return (
    <span className="flex items-center gap-3">
      <span className={onDark ? "bg-white px-2.5 py-1.5" : ""}>
        <Image
          src={BRAND.logoPath}
          alt={`Logo ${BRAND.organization}`}
          width={width}
          height={height}
          style={{ height, width: "auto" }}
          priority
        />
      </span>
      {withText && (
        <span className={`border-l pl-3 ${onDark ? "border-white/25" : "border-[color:var(--line)]"}`}>
          <span
            className={`block font-display text-[13px] leading-tight font-semibold tracking-tight ${
              onDark ? "text-white" : "text-[color:var(--ink)]"
            }`}
          >
            {BRAND.appName}
          </span>
          <span
            className={`block text-[11px] leading-tight ${
              onDark ? "text-[color:var(--color-astra-100)]" : "ink-muted"
            }`}
          >
            {BRAND.appTagline}
          </span>
        </span>
      )}
    </span>
  );
}
