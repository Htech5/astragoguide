import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { requireRole, SessionError } from "@/lib/session";

const MAX_PDF_BYTES = 10 * 1024 * 1024;

/**
 * Client upload: body fungsi Vercel dibatasi sekitar 4,5 MB, jadi file dikirim
 * langsung dari browser ke Blob memakai token berumur pendek dari route ini.
 */
export async function POST(req: Request) {
  try {
    await requireRole("ADMIN");
  } catch (e) {
    const status = e instanceof SessionError ? e.status : 500;
    return NextResponse.json({ error: "Tidak diizinkan." }, { status });
  }

  const body = (await req.json()) as HandleUploadBody;

  try {
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: ["application/pdf"],
        maximumSizeInBytes: MAX_PDF_BYTES,
        addRandomSuffix: true,
        tokenPayload: null,
      }),
      onUploadCompleted: async () => {
        // URL disimpan lewat server action setelah unggahan selesai.
      },
    });
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Gagal mengunggah PDF." },
      { status: 400 },
    );
  }
}
