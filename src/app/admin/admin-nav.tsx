"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/submissions", label: "Submissions" },
  { href: "/admin/cabang", label: "Cabang" },
  { href: "/admin/pertanyaan", label: "Pertanyaan" },
  { href: "/admin/pengaturan", label: "Pengaturan" },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigasi admin" className="min-w-0 flex-1 lg:w-full">
      <ul className="flex gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] lg:flex-col lg:gap-1 lg:overflow-visible [&::-webkit-scrollbar]:hidden">
        {ITEMS.map((item) => {
          const active =
            item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return (
            <li key={item.href} className="shrink-0 lg:w-full">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-full px-4 py-2 text-[14px] whitespace-nowrap transition-colors ${
                  active
                    ? "bg-[color:var(--color-accent)] font-semibold text-white"
                    : "text-[color:var(--color-astra-100)] hover:bg-white/10"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
