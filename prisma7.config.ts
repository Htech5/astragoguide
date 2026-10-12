import "dotenv/config";
import { defineConfig } from "prisma/config";

// Migrasi dan seed pakai DIRECT_URL (koneksi langsung Neon).
// Runtime aplikasi pakai DATABASE_URL (pooled) lewat src/lib/db.ts.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "npx tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"],
  },
});
