"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { setSetting } from "@/lib/settings";
import { youtubeEmbedUrl } from "@/lib/youtube";

export interface ActionState {
  error?: string;
  success?: string;
}

export async function saveVideoUrl(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireRole("ADMIN");
  const raw = String(formData.get("videoUrl") ?? "").trim();

  if (raw && !youtubeEmbedUrl(raw)) {
    return { error: "URL YouTube tidak valid. Pastikan ID video terdiri dari 11 karakter." };
  }

  await setSetting("guideVideoUrl", raw);
  await logAudit(session.userId, "setting.video", { raw });
  revalidatePath("/admin/pengaturan");
  revalidatePath("/form");
  return { success: raw ? "URL video disimpan." : "URL video dikosongkan." };
}

const ThresholdSchema = z.object({
  vrcGreen: z.coerce.number().min(1).max(100),
  vrcYellow: z.coerce.number().min(0).max(100),
  fitGreen: z.coerce.number().int().min(1).max(100),
  fitYellow: z.coerce.number().int().min(0).max(100),
  tempNormalMin: z.coerce.number().min(30).max(45),
  tempNormalMax: z.coerce.number().min(30).max(45),
  tempWarnLowMin: z.coerce.number().min(30).max(45),
  tempFeverMin: z.coerce.number().min(30).max(45),
});

export async function saveThresholds(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireRole("ADMIN");
  const parsed = ThresholdSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: "Nilai ambang tidak valid." };
  const v = parsed.data;

  if (v.vrcYellow >= v.vrcGreen) {
    return { error: "Ambang kuning VRC harus lebih kecil daripada ambang hijau." };
  }
  if (v.fitYellow >= v.fitGreen) {
    return { error: "Ambang kuning FIT-CHECK harus lebih kecil daripada ambang hijau." };
  }
  if (v.tempNormalMin >= v.tempNormalMax) {
    return { error: "Batas bawah suhu normal harus lebih kecil daripada batas atasnya." };
  }
  if (v.tempWarnLowMin >= v.tempNormalMin) {
    return { error: "Batas bawah ambang suhu harus lebih kecil daripada batas normal bawah." };
  }
  if (v.tempFeverMin <= v.tempNormalMax) {
    return { error: "Batas demam harus lebih besar daripada batas normal atas." };
  }

  await setSetting("vrcThresholds", { greenPercent: v.vrcGreen, yellowPercent: v.vrcYellow });
  await setSetting("fitThresholds", { greenScore: v.fitGreen, yellowScore: v.fitYellow });
  await setSetting("tempThresholds", {
    normalMin: v.tempNormalMin,
    normalMax: v.tempNormalMax,
    warnLowMin: v.tempWarnLowMin,
    feverMin: v.tempFeverMin,
  });

  await logAudit(session.userId, "setting.thresholds", v);
  revalidatePath("/admin/pengaturan");
  return { success: "Ambang status disimpan." };
}

const PasswordSchema = z
  .object({
    password: z.string().min(8, "Password minimal 8 karakter").max(200),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: "Konfirmasi password tidak sama" });

export async function changeAdminPassword(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireRole("ADMIN");
  const current = String(formData.get("current") ?? "");
  const parsed = PasswordSchema.safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) {
    return { error: "Password lama salah." };
  }

  await prisma.user.update({
    where: { id: session.userId },
    data: { passwordHash: await bcrypt.hash(parsed.data.password, 12) },
  });
  await logAudit(session.userId, "password.change-admin");
  return { success: "Password admin diperbarui." };
}

export async function resetEmployeePassword(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireRole("ADMIN");
  const parsed = PasswordSchema.safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const employee = await prisma.user.findFirst({ where: { role: "EMPLOYEE" } });
  if (!employee) return { error: "Akun karyawan belum ada." };

  await prisma.user.update({
    where: { id: employee.id },
    data: { passwordHash: await bcrypt.hash(parsed.data.password, 12) },
  });
  await logAudit(session.userId, "password.reset-employee", { username: employee.username });
  return { success: `Password akun ${employee.username} direset.` };
}

export async function deletePdf(): Promise<ActionState> {
  const session = await requireRole("ADMIN");
  await setSetting("guidePdfUrl", "");
  await setSetting("guidePdfName", "");
  await logAudit(session.userId, "setting.pdf-delete");
  revalidatePath("/admin/pengaturan");
  revalidatePath("/form");
  return { success: "File panduan dihapus dari form." };
}

const PdfSchema = z.object({
  url: z.string().url().startsWith("https://"),
  name: z.string().trim().min(1).max(200),
});

export async function savePdfUrl(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireRole("ADMIN");
  const parsed = PdfSchema.safeParse({
    url: formData.get("url"),
    name: formData.get("name"),
  });
  if (!parsed.success) return { error: "URL file panduan tidak valid." };

  await setSetting("guidePdfUrl", parsed.data.url);
  await setSetting("guidePdfName", parsed.data.name);
  await logAudit(session.userId, "setting.pdf-upload", parsed.data);
  revalidatePath("/admin/pengaturan");
  revalidatePath("/form");
  return { success: "File panduan diperbarui." };
}
