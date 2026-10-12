import { parseFilters } from "@/lib/admin-filters";
import { EXPORT_HEADERS, exportFileName, getExportRows } from "@/lib/export-rows";
import { requireRole, SessionError } from "@/lib/session";

/** Koma sebagai pemisah desimal, sesuai kebiasaan Excel berlokal Indonesia. */
function decimal(value: number, digits = 1) {
  return value.toFixed(digits).replace(".", ",");
}

function csvCell(value: string | number) {
  const text = String(value);
  return /[",;\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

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

  const formatter = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "short",
    timeStyle: "medium",
    timeZone: "Asia/Jakarta",
  });

  const lines = [
    EXPORT_HEADERS.join(";"),
    ...rows.map((r) =>
      [
        r.nama,
        r.jabatan,
        r.cabang,
        r.kota,
        r.kendaraan,
        r.skorVrc,
        r.maksVrc,
        decimal(r.persenVrc),
        r.statusVrc,
        r.skorFit,
        r.maksFit,
        r.statusFit,
        decimal(r.suhu),
        r.statusAkhir,
        formatter.format(r.waktu),
      ]
        .map(csvCell)
        .join(";"),
    ),
  ];

  // BOM agar Excel membaca UTF-8 dengan benar.
  return new Response(`﻿${lines.join("\r\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${exportFileName("csv")}"`,
    },
  });
}
