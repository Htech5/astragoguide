import ExcelJS from "exceljs";
import { BRAND } from "@/lib/brand";
import { parseFilters } from "@/lib/admin-filters";
import { EXPORT_HEADERS, exportFileName, getExportRows } from "@/lib/export-rows";
import { requireRole, SessionError } from "@/lib/session";

const COLUMN_WIDTHS = [22, 18, 22, 16, 14, 10, 10, 11, 12, 10, 10, 11, 12, 14, 20];

export async function GET(req: Request) {
  try {
    await requireRole("ADMIN");
  } catch (e) {
    const status = e instanceof SessionError ? e.status : 500;
    return new Response("Tidak diizinkan.", { status });
  }

  const url = new URL(req.url);
  const filters = parseFilters(Object.fromEntries(url.searchParams.entries()));
  const rows = await getExportRows(filters);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = `${BRAND.appName} – ${BRAND.appTagline}`;
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Submissions", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = EXPORT_HEADERS.map((header, i) => ({
    header,
    key: String(i),
    width: COLUMN_WIDTHS[i] ?? 16,
  }));

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B5BBE" } };
  headerRow.alignment = { vertical: "middle" };
  headerRow.height = 22;

  for (const r of rows) {
    sheet.addRow([
      r.nama,
      r.jabatan,
      r.cabang,
      r.kota,
      r.kendaraan,
      r.skorVrc,
      r.maksVrc,
      r.persenVrc / 100,
      r.statusVrc,
      r.skorFit,
      r.maksFit,
      r.statusFit,
      r.suhu,
      r.statusAkhir,
      r.waktu,
    ]);
  }

  // Angka disimpan sebagai angka asli supaya bisa dijumlah dan difilter di Excel.
  sheet.getColumn(8).numFmt = "0.0%";
  sheet.getColumn(13).numFmt = '0.0 "°C"';
  sheet.getColumn(15).numFmt = "dd/mm/yyyy hh:mm";

  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: EXPORT_HEADERS.length },
  };

  const buffer = await workbook.xlsx.writeBuffer();

  return new Response(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${exportFileName("xlsx")}"`,
    },
  });
}
