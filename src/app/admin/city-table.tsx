"use client";

import { useState } from "react";
import type { DashboardData } from "@/lib/admin-stats";
import { FINAL_LABEL } from "@/lib/scoring";

type Row = DashboardData["cities"][number];
type SortKey = keyof Pick<
  Row,
  "city" | "total" | "SIAP_JALAN" | "HOLD" | "TIDAK_JALAN" | "persenSiap"
>;

const COLUMNS: Array<{ key: SortKey; label: string; numeric: boolean }> = [
  { key: "city", label: "Kota", numeric: false },
  { key: "total", label: "Total submit", numeric: true },
  { key: "SIAP_JALAN", label: "SIAP JALAN", numeric: true },
  { key: "HOLD", label: "HOLD", numeric: true },
  { key: "TIDAK_JALAN", label: FINAL_LABEL.TIDAK_JALAN, numeric: true },
  { key: "persenSiap", label: "% SIAP JALAN", numeric: true },
];

export function CityTable({ rows }: { rows: Row[] }) {
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: "total", asc: false });

  const sorted = [...rows].sort((a, b) => {
    const dir = sort.asc ? 1 : -1;
    const av = a[sort.key];
    const bv = b[sort.key];
    if (typeof av === "string" && typeof bv === "string") return av.localeCompare(bv) * dir;
    return (Number(av) - Number(bv)) * dir;
  });

  if (rows.length === 0) {
    return (
      <section className="panel p-4">
        <h3 className="label-caps">Ringkasan per kota</h3>
        <p className="mt-3 border border-dashed border-[color:var(--line)] px-4 py-8 text-center text-sm ink-muted">
          Belum ada data pada periode ini.
        </p>
      </section>
    );
  }

  return (
    <section className="panel p-4">
      <h3 className="label-caps mb-3">Ringkasan per kota</h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-[color:var(--line)] text-left label-caps">
              {COLUMNS.map((col) => {
                const active = sort.key === col.key;
                return (
                  <th
                    key={col.key}
                    aria-sort={active ? (sort.asc ? "ascending" : "descending") : "none"}
                    className={col.numeric ? "py-2 pr-3 text-right" : "py-2 pr-3"}
                  >
                    <button
                      type="button"
                      onClick={() => setSort({ key: col.key, asc: active ? !sort.asc : false })}
                      className="font-semibold underline-offset-2 hover:underline"
                    >
                      {col.label}
                      {active && <span aria-hidden="true">{sort.asc ? " ▲" : " ▼"}</span>}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr key={row.city} className="border-b border-[color:var(--line)] last:border-0">
                <td className="py-2.5 pr-3 font-semibold">{row.city}</td>
                <td className="py-2.5 pr-3 text-right font-mono">{row.total}</td>
                <td className="py-2.5 pr-3 text-right font-mono text-[color:var(--color-ok)]">
                  {row.SIAP_JALAN}
                </td>
                <td className="py-2.5 pr-3 text-right font-mono text-[color:var(--color-warn)]">{row.HOLD}</td>
                <td className="py-2.5 pr-3 text-right font-mono text-[color:var(--color-stop)]">{row.TIDAK_JALAN}</td>
                <td className="py-2.5 pr-3 text-right font-mono">{row.persenSiap}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
