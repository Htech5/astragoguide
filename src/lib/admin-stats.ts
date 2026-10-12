import { Prisma } from "@/generated/prisma/client";
import { prisma } from "./db";
import type { AdminFilters } from "./admin-filters";
import { buildWhere } from "./admin-filters";

export type FinalKey = "SIAP_JALAN" | "HOLD" | "TIDAK_JALAN";

export interface StatusCount {
  SIAP_JALAN: number;
  HOLD: number;
  TIDAK_JALAN: number;
  total: number;
}

function emptyCount(): StatusCount {
  return { SIAP_JALAN: 0, HOLD: 0, TIDAK_JALAN: 0, total: 0 };
}

/** Potongan SQL yang sama dengan filter Prisma, dipakai untuk query agregasi mentah. */
function sqlFilter(filters: AdminFilters): Prisma.Sql {
  const parts: Prisma.Sql[] = [
    Prisma.sql`s."createdAt" >= ${filters.from} AND s."createdAt" <= ${filters.to}`,
  ];
  if (filters.vehicle !== "SEMUA") {
    parts.push(Prisma.sql`s."vehicleType" = ${filters.vehicle}::"VehicleType"`);
  }
  if (filters.city) parts.push(Prisma.sql`s."citySnapshot" = ${filters.city}`);
  if (filters.branchId) parts.push(Prisma.sql`s."branchId" = ${filters.branchId}`);
  if (filters.status !== "SEMUA") {
    parts.push(Prisma.sql`s."finalStatus" = ${filters.status}::"FinalStatus"`);
  }
  return Prisma.join(parts, " AND ");
}

export async function getDashboardData(filters: AdminFilters) {
  const where = buildWhere(filters);
  const whereSql = sqlFilter(filters);

  const [byStatus, byVehicle, byVrc, byFit, byCity, perDay, topIssues, recent] = await Promise.all([
    prisma.submission.groupBy({ by: ["finalStatus"], where, _count: { _all: true } }),
    prisma.submission.groupBy({
      by: ["vehicleType", "finalStatus"],
      where,
      _count: { _all: true },
    }),
    prisma.submission.groupBy({ by: ["vrcStatus"], where, _count: { _all: true } }),
    prisma.submission.groupBy({ by: ["fitStatus"], where, _count: { _all: true } }),
    prisma.submission.groupBy({
      by: ["citySnapshot", "finalStatus"],
      where,
      _count: { _all: true },
    }),
    prisma.$queryRaw<Array<{ hari: Date; status: FinalKey; jumlah: bigint }>>(
      Prisma.sql`
        SELECT date_trunc('day', s."createdAt") AS hari, s."finalStatus" AS status, COUNT(*) AS jumlah
        FROM "Submission" s
        WHERE ${whereSql}
        GROUP BY 1, 2
        ORDER BY 1 ASC
      `,
    ),
    prisma.$queryRaw<
      Array<{ pertanyaan: string; kritikal: boolean; jumlah: bigint }>
    >(Prisma.sql`
        SELECT a."questionTextSnapshot" AS pertanyaan,
               bool_or(a."isCriticalSnapshot") AS kritikal,
               COUNT(*) AS jumlah
        FROM "Answer" a
        JOIN "Submission" s ON s.id = a."submissionId"
        WHERE ${whereSql} AND a.score < 2
        GROUP BY 1
        ORDER BY jumlah DESC, pertanyaan ASC
        LIMIT 10
      `),
    prisma.submission.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        name: true,
        position: true,
        branchNameSnapshot: true,
        citySnapshot: true,
        vehicleType: true,
        vrcStatus: true,
        fitStatus: true,
        finalStatus: true,
        createdAt: true,
      },
    }),
  ]);

  const statusTotals = emptyCount();
  for (const row of byStatus) {
    statusTotals[row.finalStatus] = row._count._all;
    statusTotals.total += row._count._all;
  }

  const vehicleTotals: Record<"MOTOR" | "MOBIL", StatusCount> = {
    MOTOR: emptyCount(),
    MOBIL: emptyCount(),
  };
  for (const row of byVehicle) {
    const target = vehicleTotals[row.vehicleType];
    target[row.finalStatus] = row._count._all;
    target.total += row._count._all;
  }

  const cityMap = new Map<string, StatusCount>();
  for (const row of byCity) {
    const current = cityMap.get(row.citySnapshot) ?? emptyCount();
    current[row.finalStatus] = row._count._all;
    current.total += row._count._all;
    cityMap.set(row.citySnapshot, current);
  }

  const cities = [...cityMap.entries()]
    .map(([city, counts]) => ({
      city,
      ...counts,
      persenSiap: counts.total ? Math.round((counts.SIAP_JALAN / counts.total) * 1000) / 10 : 0,
      persenRisiko: counts.total
        ? Math.round(((counts.HOLD + counts.TIDAK_JALAN) / counts.total) * 1000) / 10
        : 0,
    }))
    .sort((a, b) => b.total - a.total);

  const trendMap = new Map<string, { hari: string; SIAP_JALAN: number; HOLD: number; TIDAK_JALAN: number }>();
  for (const row of perDay) {
    const key = row.hari.toISOString().slice(0, 10);
    const entry = trendMap.get(key) ?? { hari: key, SIAP_JALAN: 0, HOLD: 0, TIDAK_JALAN: 0 };
    entry[row.status] = Number(row.jumlah);
    trendMap.set(key, entry);
  }

  return {
    statusTotals,
    vehicleTotals,
    vrcTotals: byVrc.map((r) => ({ status: r.vrcStatus, jumlah: r._count._all })),
    fitTotals: byFit.map((r) => ({ status: r.fitStatus, jumlah: r._count._all })),
    cities,
    trend: [...trendMap.values()].sort((a, b) => a.hari.localeCompare(b.hari)),
    topIssues: topIssues.map((r) => ({
      pertanyaan: r.pertanyaan,
      kritikal: r.kritikal,
      jumlah: Number(r.jumlah),
    })),
    recent,
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
