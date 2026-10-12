"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { FINAL_LABEL } from "@/lib/scoring";

export interface BranchOption {
  id: string;
  name: string;
  city: string;
}

interface Props {
  cities: string[];
  branches: BranchOption[];
  /** Tampilkan filter pencarian dan status (dipakai halaman Submissions). */
  withSearch?: boolean;
  basePath: string;
}

const SELECT_CLASS = "field text-[14px]";

export function FilterBar({ cities, branches, withSearch = false, basePath }: Props) {
  const router = useRouter();
  const params = useSearchParams();

  const current = useMemo(
    () => ({
      periode: params.get("periode") ?? "30-hari",
      dari: params.get("dari") ?? "",
      sampai: params.get("sampai") ?? "",
      kendaraan: params.get("kendaraan") ?? "",
      kota: params.get("kota") ?? "",
      cabang: params.get("cabang") ?? "",
      status: params.get("status") ?? "",
      cari: params.get("cari") ?? "",
    }),
    [params],
  );

  function apply(patch: Record<string, string>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete("halaman");
    router.push(`${basePath}?${next.toString()}`);
  }

  const branchOptions = current.kota
    ? branches.filter((b) => b.city === current.kota)
    : branches;

  return (
    <section className="panel p-4">
      <h2 className="sr-only">Filter data</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="label-caps flex flex-col gap-1.5">
          Periode
          <select
            value={current.periode}
            onChange={(e) => apply({ periode: e.target.value })}
            className={SELECT_CLASS}
          >
            <option value="hari-ini">Hari ini</option>
            <option value="7-hari">7 hari</option>
            <option value="30-hari">30 hari</option>
            <option value="kustom">Rentang kustom</option>
          </select>
        </label>

        {current.periode === "kustom" && (
          <>
            <label className="label-caps flex flex-col gap-1.5">
              Dari tanggal
              <input
                type="date"
                value={current.dari}
                onChange={(e) => apply({ dari: e.target.value })}
                className={SELECT_CLASS}
              />
            </label>
            <label className="label-caps flex flex-col gap-1.5">
              Sampai tanggal
              <input
                type="date"
                value={current.sampai}
                onChange={(e) => apply({ sampai: e.target.value })}
                className={SELECT_CLASS}
              />
            </label>
          </>
        )}

        <label className="label-caps flex flex-col gap-1.5">
          Jenis kendaraan
          <select
            value={current.kendaraan}
            onChange={(e) => apply({ kendaraan: e.target.value })}
            className={SELECT_CLASS}
          >
            <option value="">Semua</option>
            <option value="MOTOR">Sepeda Motor</option>
            <option value="MOBIL">Mobil</option>
          </select>
        </label>

        <label className="label-caps flex flex-col gap-1.5">
          Kota
          <select
            value={current.kota}
            onChange={(e) => apply({ kota: e.target.value, cabang: "" })}
            className={SELECT_CLASS}
          >
            <option value="">Semua kota</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </label>

        <label className="label-caps flex flex-col gap-1.5">
          Cabang
          <select
            value={current.cabang}
            onChange={(e) => apply({ cabang: e.target.value })}
            className={SELECT_CLASS}
          >
            <option value="">Semua cabang</option>
            {branchOptions.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.city})
              </option>
            ))}
          </select>
        </label>

        {withSearch && (
          <>
            <label className="label-caps flex flex-col gap-1.5">
              Status akhir
              <select
                value={current.status}
                onChange={(e) => apply({ status: e.target.value })}
                className={SELECT_CLASS}
              >
                <option value="">Semua status</option>
                <option value="SIAP_JALAN">SIAP JALAN</option>
                <option value="HOLD">HOLD</option>
                <option value="TIDAK_JALAN">{FINAL_LABEL.TIDAK_JALAN}</option>
              </select>
            </label>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const value = new FormData(e.currentTarget).get("cari");
                apply({ cari: typeof value === "string" ? value : "" });
              }}
              className="label-caps flex flex-col gap-1.5"
            >
              <label htmlFor="cari">Cari nama atau jabatan</label>
              <div className="flex gap-2">
                <input
                  id="cari"
                  name="cari"
                  defaultValue={current.cari}
                  placeholder="Ketik lalu Enter"
                  className={SELECT_CLASS}
                />
                <button
                  type="submit"
                  className="btn-base btn-secondary shrink-0"
                >
                  Cari
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
