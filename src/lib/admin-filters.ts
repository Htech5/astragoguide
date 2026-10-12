import type { Prisma } from "@/generated/prisma/client";

export type PeriodKey = "hari-ini" | "7-hari" | "30-hari" | "kustom";

export interface AdminFilters {
  period: PeriodKey;
  from: Date;
  to: Date;
  fromInput: string;
  toInput: string;
  vehicle: "SEMUA" | "MOTOR" | "MOBIL";
  city: string;
  branchId: string;
  status: "SEMUA" | "SIAP_JALAN" | "HOLD" | "TIDAK_JALAN";
  q: string;
  page: number;
}

function startOfDay(d: Date) {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function endOfDay(d: Date) {
  const copy = new Date(d);
  copy.setHours(23, 59, 59, 999);
  return copy;
}

function toInputDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export function parseFilters(params: Record<string, string | string[] | undefined>): AdminFilters {
  const period = (first(params.periode) || "30-hari") as PeriodKey;
  const now = new Date();

  let from = startOfDay(now);
  let to = endOfDay(now);

  if (period === "7-hari") from = startOfDay(new Date(now.getTime() - 6 * 86_400_000));
  else if (period === "30-hari") from = startOfDay(new Date(now.getTime() - 29 * 86_400_000));
  else if (period === "kustom") {
    const rawFrom = first(params.dari);
    const rawTo = first(params.sampai);
    const parsedFrom = rawFrom ? new Date(rawFrom) : null;
    const parsedTo = rawTo ? new Date(rawTo) : null;
    if (parsedFrom && !Number.isNaN(parsedFrom.valueOf())) from = startOfDay(parsedFrom);
    if (parsedTo && !Number.isNaN(parsedTo.valueOf())) to = endOfDay(parsedTo);
  }

  const vehicleRaw = first(params.kendaraan).toUpperCase();
  const statusRaw = first(params.status).toUpperCase();
  const pageRaw = Number(first(params.halaman));

  return {
    period,
    from,
    to,
    fromInput: toInputDate(from),
    toInput: toInputDate(to),
    vehicle: vehicleRaw === "MOTOR" || vehicleRaw === "MOBIL" ? vehicleRaw : "SEMUA",
    city: first(params.kota),
    branchId: first(params.cabang),
    status:
      statusRaw === "SIAP_JALAN" || statusRaw === "HOLD" || statusRaw === "TIDAK_JALAN"
        ? statusRaw
        : "SEMUA",
    q: first(params.cari).slice(0, 100),
    page: Number.isFinite(pageRaw) && pageRaw > 0 ? Math.floor(pageRaw) : 1,
  };
}

export function buildWhere(filters: AdminFilters): Prisma.SubmissionWhereInput {
  const where: Prisma.SubmissionWhereInput = {
    createdAt: { gte: filters.from, lte: filters.to },
  };
  if (filters.vehicle !== "SEMUA") where.vehicleType = filters.vehicle;
  if (filters.city) where.citySnapshot = filters.city;
  if (filters.branchId) where.branchId = filters.branchId;
  if (filters.status !== "SEMUA") where.finalStatus = filters.status;
  if (filters.q) {
    where.OR = [
      { name: { contains: filters.q, mode: "insensitive" } },
      { position: { contains: filters.q, mode: "insensitive" } },
    ];
  }
  return where;
}

export function filtersToQuery(filters: AdminFilters, overrides: Record<string, string> = {}) {
  const params = new URLSearchParams();
  params.set("periode", filters.period);
  if (filters.period === "kustom") {
    params.set("dari", filters.fromInput);
    params.set("sampai", filters.toInput);
  }
  if (filters.vehicle !== "SEMUA") params.set("kendaraan", filters.vehicle);
  if (filters.city) params.set("kota", filters.city);
  if (filters.branchId) params.set("cabang", filters.branchId);
  if (filters.status !== "SEMUA") params.set("status", filters.status);
  if (filters.q) params.set("cari", filters.q);
  for (const [key, value] of Object.entries(overrides)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  return params.toString();
}
