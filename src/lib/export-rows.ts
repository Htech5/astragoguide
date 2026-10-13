import { buildWhere, type AdminFilters } from "./admin-filters";
import { prisma } from "./db";
import { FINAL_LABEL, FIT_LABEL, VRC_LABEL } from "./scoring";

export interface ExportRow {
  nama: string;
  jabatan: string;
  cabang: string;
  kota: string;
  kendaraan: string;
  skorVrc: number;
  maksVrc: number;
  persenVrc: number;
  statusVrc: string;
  skorFit: number;
  maksFit: number;
  statusFit: string;
  suhu: number;
  statusAkhir: string;
  waktu: Date;
}

export const EXPORT_HEADERS = [
  "Nama",
  "Jabatan",
  "Cabang",
  "Kota",
  "Kendaraan",
  "Skor VRC",
  "Maks VRC",
  "Persen VRC",
  "Status VRC",
  "Skor FIT",
  "Maks FIT",
  "Status FIT",
  "Suhu tubuh",
  "Status akhir",
  "Waktu",
] as const;

const MAX_ROWS = 5000;

/**
 * `nama`/`jabatan` ditulis bebas oleh karyawan di form submit. Excel dan
 * sejenisnya menjalankan sel yang diawali =, +, -, @, tab, atau CR sebagai
 * formula (CSV/formula injection) begitu admin membuka file ekspor — awali
 * dengan kutip satu agar dibaca sebagai teks, bukan dieksekusi.
 */
function neutralizeFormula(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

export async function getExportRows(filters: AdminFilters): Promise<ExportRow[]> {
  const rows = await prisma.submission.findMany({
    where: buildWhere(filters),
    orderBy: { createdAt: "desc" },
    take: MAX_ROWS,
  });

  return rows.map((r) => ({
    nama: neutralizeFormula(r.name),
    jabatan: neutralizeFormula(r.position),
    cabang: r.branchNameSnapshot,
    kota: r.citySnapshot,
    kendaraan: r.vehicleType === "MOTOR" ? "Sepeda Motor" : "Mobil",
    skorVrc: r.vrcScore,
    maksVrc: r.vrcMax,
    persenVrc: r.vrcPercent,
    statusVrc: VRC_LABEL[r.vrcStatus],
    skorFit: r.fitScore,
    maksFit: r.fitMax,
    statusFit: FIT_LABEL[r.fitStatus],
    suhu: Number(r.temperature),
    statusAkhir: FINAL_LABEL[r.finalStatus],
    waktu: r.createdAt,
  }));
}

export function exportFileName(extension: string): string {
  return `submissions-${new Date().toISOString().slice(0, 10)}.${extension}`;
}
