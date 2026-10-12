import Link from "next/link";
import { FinalBadge, RagBadge } from "@/components/status-badge";
import { parseFilters } from "@/lib/admin-filters";
import { getDashboardData } from "@/lib/admin-stats";
import { prisma } from "@/lib/db";
import { FINAL_LABEL, FIT_LABEL, VRC_LABEL } from "@/lib/scoring";
import {
  ChartCard,
  CityRiskBar,
  CityStackedBar,
  StatusDonut,
  TopIssuesBar,
  TrendArea,
  VehicleBar,
  VrcFitBar,
} from "./dashboard-charts";
import { FilterBar } from "./filter-bar";
import { CityTable } from "./city-table";

export const metadata = { title: "Dashboard Admin" };

function percent(part: number, total: number) {
  if (!total) return "0%";
  return `${Math.round((part / total) * 1000) / 10}%`;
}

export default async function AdminDashboard({ searchParams }: PageProps<"/admin">) {
  const filters = parseFilters(await searchParams);

  const [data, branches] = await Promise.all([
    getDashboardData(filters),
    prisma.branch.findMany({
      orderBy: [{ city: "asc" }, { name: "asc" }],
      select: { id: true, name: true, city: true },
    }),
  ]);

  const cities = [...new Set(branches.map((b) => b.city))].sort();
  const { statusTotals } = data;

  const kpis = [
    { label: "Total submit", value: statusTotals.total, sub: "pada periode terpilih", tone: "brand" },
    {
      label: "SIAP JALAN",
      value: statusTotals.SIAP_JALAN,
      sub: percent(statusTotals.SIAP_JALAN, statusTotals.total),
      tone: "green",
    },
    {
      label: "HOLD",
      value: statusTotals.HOLD,
      sub: percent(statusTotals.HOLD, statusTotals.total),
      tone: "yellow",
    },
    {
      label: FINAL_LABEL.TIDAK_JALAN,
      value: statusTotals.TIDAK_JALAN,
      sub: percent(statusTotals.TIDAK_JALAN, statusTotals.total),
      tone: "red",
    },
  ] as const;

  const toneColor: Record<string, string> = {
    brand: "var(--color-astra-500)",
    green: "var(--color-ok)",
    yellow: "var(--color-warn)",
    red: "var(--color-stop)",
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="display-2">Dashboard</h1>
        <p className="text-sm ink-muted">
          Ringkasan kesiapan kendaraan dan kondisi karyawan.
        </p>
      </div>

      <FilterBar cities={cities} branches={branches} basePath="/admin" />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-[var(--radius-md)] p-4 text-white"
            style={{ background: toneColor[kpi.tone] }}
          >
            <p className="label-caps text-white/75">{kpi.label}</p>
            <p className="mt-1 font-mono text-3xl leading-none font-semibold">{kpi.value}</p>
            <p className="mt-1 text-xs text-white/80">{kpi.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard title="Komposisi status akhir">
          <StatusDonut data={statusTotals} />
        </ChartCard>
        <ChartCard title="Status akhir per jenis kendaraan">
          <VehicleBar data={data.vehicleTotals} />
        </ChartCard>
        <ChartCard title="Perbandingan status VRC dan FIT-CHECK">
          <VrcFitBar vrc={data.vrcTotals} fit={data.fitTotals} />
        </ChartCard>
        <ChartCard title="Tren submit per hari">
          <TrendArea data={data.trend} />
        </ChartCard>
      </div>

      <ChartCard
        title="10 item paling sering bermasalah"
        description="Item bernilai 0 atau 1. Batang merah menandakan item kritikal."
      >
        <TopIssuesBar data={data.topIssues} />
      </ChartCard>

      <section className="flex flex-col gap-4">
        <h2 className="display-2">
          Per Kota{filters.city ? ` – ${filters.city}` : ""}
        </h2>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <ChartCard title="Submission per kota">
            <CityStackedBar data={data.cities} />
          </ChartCard>
          <ChartCard
            title="Kota paling berisiko"
            description={`Persentase HOLD dan ${FINAL_LABEL.TIDAK_JALAN} terhadap total submit.`}
          >
            <CityRiskBar data={data.cities} />
          </ChartCard>
        </div>
        <CityTable rows={data.cities} />
      </section>

      <section className="panel p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="label-caps">Submission terbaru</h2>
          <Link href="/admin/submissions" className="text-sm font-semibold text-[color:var(--color-astra-500)] underline">
            Lihat semua
          </Link>
        </div>
        {data.recent.length === 0 ? (
          <p className="border border-dashed border-[color:var(--line)] px-4 py-8 text-center text-sm ink-muted">
            Belum ada submission pada periode ini.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-[color:var(--line)] text-left label-caps">
                  <th className="py-2 pr-3">Nama</th>
                  <th className="py-2 pr-3">Jabatan</th>
                  <th className="py-2 pr-3">Cabang</th>
                  <th className="py-2 pr-3">Kendaraan</th>
                  <th className="py-2 pr-3">VRC</th>
                  <th className="py-2 pr-3">FIT</th>
                  <th className="py-2 pr-3">Status akhir</th>
                  <th className="py-2">Waktu</th>
                </tr>
              </thead>
              <tbody>
                {data.recent.map((row) => (
                  <tr key={row.id} className="border-b border-[color:var(--line)] last:border-0">
                    <td className="py-2.5 pr-3 font-semibold">
                      <Link href={`/form/hasil/${row.id}`} className="underline">
                        {row.name}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-3">{row.position}</td>
                    <td className="py-2.5 pr-3">
                      {row.branchNameSnapshot}
                      <span className="block text-xs ink-muted">{row.citySnapshot}</span>
                    </td>
                    <td className="py-2.5 pr-3">
                      {row.vehicleType === "MOTOR" ? "Motor" : "Mobil"}
                    </td>
                    <td className="py-2.5 pr-3">
                      <RagBadge status={row.vrcStatus} label={VRC_LABEL[row.vrcStatus]} solid />
                    </td>
                    <td className="py-2.5 pr-3">
                      <RagBadge status={row.fitStatus} label={FIT_LABEL[row.fitStatus]} solid />
                    </td>
                    <td className="py-2.5 pr-3">
                      <FinalBadge status={row.finalStatus} label={FINAL_LABEL[row.finalStatus]} />
                    </td>
                    <td className="py-2.5 font-mono text-xs">
                      {new Intl.DateTimeFormat("id-ID", {
                        dateStyle: "short",
                        timeStyle: "short",
                        timeZone: "Asia/Jakarta",
                      }).format(row.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
