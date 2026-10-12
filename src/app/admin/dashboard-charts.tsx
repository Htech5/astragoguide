"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardData } from "@/lib/admin-stats";
import { FINAL_LABEL } from "@/lib/scoring";

const GREEN = "#0f7b3f";
const YELLOW = "#c98200";
const RED = "#b3242a";
const BLUE = "#0b5bbe";
const BLUE_LIGHT = "#7aa7dd";

const AXIS = { fontSize: 11, fill: "#56636f", fontFamily: "var(--font-mono)" } as const;
const GRID = "#dde1e6";

function EmptyState({ label }: { label: string }) {
  return (
    <div className="flex h-56 items-center justify-center border border-dashed border-[color:var(--line)] px-4 text-center text-sm ink-muted">
      {label}
    </div>
  );
}

export function ChartCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="panel">
      <div className="border-b border-[color:var(--line)] px-4 py-2.5">
        <h3 className="label-caps">{title}</h3>
        {description && <p className="mt-1 text-xs ink-muted">{description}</p>}
      </div>
      <div className="px-2 py-4">{children}</div>
    </section>
  );
}

export function StatusDonut({ data }: { data: DashboardData["statusTotals"] }) {
  const rows = [
    { name: "SIAP JALAN", value: data.SIAP_JALAN, fill: GREEN },
    { name: "HOLD", value: data.HOLD, fill: YELLOW },
    { name: FINAL_LABEL.TIDAK_JALAN, value: data.TIDAK_JALAN, fill: RED },
  ].filter((r) => r.value > 0);

  if (rows.length === 0) return <EmptyState label="Belum ada submission pada periode ini." />;

  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie data={rows} dataKey="value" nameKey="name" innerRadius={56} outerRadius={84} paddingAngle={1} stroke="#ffffff" strokeWidth={2}>
          {rows.map((row) => (
            <Cell key={row.name} fill={row.fill} />
          ))}
        </Pie>
        <Tooltip />
        <Legend wrapperStyle={AXIS} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function VehicleBar({ data }: { data: DashboardData["vehicleTotals"] }) {
  const rows = [
    { name: "Sepeda Motor", ...data.MOTOR },
    { name: "Mobil", ...data.MOBIL },
  ];
  if (rows.every((r) => r.total === 0)) {
    return <EmptyState label="Belum ada submission pada periode ini." />;
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={rows}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="name" tick={AXIS} />
        <YAxis allowDecimals={false} tick={AXIS} />
        <Tooltip />
        <Legend wrapperStyle={AXIS} />
        <Bar dataKey="SIAP_JALAN" name="SIAP JALAN" stackId="a" fill={GREEN} radius={[0, 0, 0, 0]} />
        <Bar dataKey="HOLD" name="HOLD" stackId="a" fill={YELLOW} />
        <Bar dataKey="TIDAK_JALAN" name={FINAL_LABEL.TIDAK_JALAN} stackId="a" fill={RED} radius={[2, 2, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function VrcFitBar({
  vrc,
  fit,
}: {
  vrc: DashboardData["vrcTotals"];
  fit: DashboardData["fitTotals"];
}) {
  const pick = (rows: Array<{ status: string; jumlah: number }>, status: string) =>
    rows.find((r) => r.status === status)?.jumlah ?? 0;

  const rows = [
    { name: "Hijau", VRC: pick(vrc, "HIJAU"), FIT: pick(fit, "HIJAU") },
    { name: "Kuning", VRC: pick(vrc, "KUNING"), FIT: pick(fit, "KUNING") },
    { name: "Merah", VRC: pick(vrc, "MERAH"), FIT: pick(fit, "MERAH") },
  ];
  if (rows.every((r) => r.VRC === 0 && r.FIT === 0)) {
    return <EmptyState label="Belum ada submission pada periode ini." />;
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={rows}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="name" tick={AXIS} />
        <YAxis allowDecimals={false} tick={AXIS} />
        <Tooltip />
        <Legend wrapperStyle={AXIS} />
        <Bar dataKey="VRC" fill={BLUE} radius={[2, 2, 0, 0]} />
        <Bar dataKey="FIT" fill={BLUE_LIGHT} radius={[2, 2, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function TrendArea({ data }: { data: DashboardData["trend"] }) {
  if (data.length === 0) return <EmptyState label="Belum ada submission pada periode ini." />;

  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="hari" tick={AXIS} tickFormatter={(v: string) => v.slice(5)} />
        <YAxis allowDecimals={false} tick={AXIS} />
        <Tooltip />
        <Legend wrapperStyle={AXIS} />
        <Area dataKey="SIAP_JALAN" name="SIAP JALAN" stackId="1" stroke={GREEN} fill={GREEN} fillOpacity={0.9} />
        <Area dataKey="HOLD" name="HOLD" stackId="1" stroke={YELLOW} fill={YELLOW} fillOpacity={0.9} />
        <Area dataKey="TIDAK_JALAN" name={FINAL_LABEL.TIDAK_JALAN} stackId="1" stroke={RED} fill={RED} fillOpacity={0.9} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function TopIssuesBar({ data }: { data: DashboardData["topIssues"] }) {
  if (data.length === 0) {
    return <EmptyState label="Belum ada item bermasalah pada periode ini." />;
  }

  return (
    <ResponsiveContainer width="100%" height={Math.max(240, data.length * 38)}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number" allowDecimals={false} tick={AXIS} />
        <YAxis
          type="category"
          dataKey="pertanyaan"
          width={150}
          tick={{ ...AXIS, fontSize: 10 }}
          tickFormatter={(v: string) => (v.length > 26 ? `${v.slice(0, 25)}…` : v)}
        />
        <Tooltip />
        <Bar dataKey="jumlah" name="Jumlah temuan" radius={[0, 2, 2, 0]}>
          {data.map((row) => (
            <Cell key={row.pertanyaan} fill={row.kritikal ? RED : BLUE} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CityStackedBar({ data }: { data: DashboardData["cities"] }) {
  if (data.length === 0) return <EmptyState label="Belum ada data kota pada periode ini." />;

  return (
    <ResponsiveContainer width="100%" height={Math.max(240, data.length * 44)}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number" allowDecimals={false} tick={AXIS} />
        <YAxis type="category" dataKey="city" width={110} tick={AXIS} />
        <Tooltip />
        <Legend wrapperStyle={AXIS} />
        <Bar dataKey="SIAP_JALAN" name="SIAP JALAN" stackId="a" fill={GREEN} />
        <Bar dataKey="HOLD" name="HOLD" stackId="a" fill={YELLOW} />
        <Bar dataKey="TIDAK_JALAN" name={FINAL_LABEL.TIDAK_JALAN} stackId="a" fill={RED} radius={[0, 2, 2, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CityRiskBar({ data }: { data: DashboardData["cities"] }) {
  const rows = [...data].sort((a, b) => b.persenRisiko - a.persenRisiko);
  if (rows.length === 0) return <EmptyState label="Belum ada data kota pada periode ini." />;

  return (
    <ResponsiveContainer width="100%" height={Math.max(240, rows.length * 44)}>
      <BarChart data={rows} layout="vertical" margin={{ left: 8, right: 24 }}>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number" domain={[0, 100]} unit="%" tick={AXIS} />
        <YAxis type="category" dataKey="city" width={110} tick={AXIS} />
        <Tooltip formatter={(v) => `${String(v)}%`} />
        <Bar dataKey="persenRisiko" name={`HOLD + ${FINAL_LABEL.TIDAK_JALAN}`} fill={RED} radius={[0, 2, 2, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
