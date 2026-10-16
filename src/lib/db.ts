import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { normalizeSslMode } from "./pg-url";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL belum diatur.");
  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString: normalizeSslMode(connectionString),
      // ponytail: pool per-instance. Knob PG_POOL_MAX bila Neon pooler sanggup lebih.
      // Antre request saat beban puncak, jangan gagal mendadak (default pg: tunggu selamanya → hang sampai fungsi timeout).
      max: Number(process.env.PG_POOL_MAX) || 10,
      // Harus di bawah maxDuration fungsi, kalau tidak fungsi mati lebih dulu tanpa pesan.
      connectionTimeoutMillis: 8_000,
      idleTimeoutMillis: 30_000,
    }),
  });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
