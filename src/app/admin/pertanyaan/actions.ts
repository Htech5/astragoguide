"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";

export interface ActionState {
  error?: string;
  success?: string;
}

const SectionEnum = z.enum(["VRC_MOTOR", "VRC_MOBIL", "FIT_A", "FIT_C"]);

const QuestionSchema = z.object({
  text: z.string().trim().min(1, "Teks pertanyaan wajib diisi").max(300),
  howToCheck: z.string().trim().max(600).optional(),
  label2: z.string().trim().min(1, "Label skor 2 wajib diisi").max(300),
  label1: z.string().trim().min(1, "Label skor 1 wajib diisi").max(300),
  label0: z.string().trim().min(1, "Label skor 0 wajib diisi").max(300),
  isCritical: z.boolean(),
});

function readForm(formData: FormData) {
  return {
    text: formData.get("text"),
    howToCheck: String(formData.get("howToCheck") ?? "") || undefined,
    label2: formData.get("label2"),
    label1: formData.get("label1"),
    label0: formData.get("label0"),
    isCritical: formData.get("isCritical") === "on",
  };
}

export async function createQuestion(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireRole("ADMIN");
  const section = SectionEnum.safeParse(formData.get("section"));
  const parsed = QuestionSchema.safeParse(readForm(formData));
  if (!section.success) return { error: "Bagian pertanyaan tidak valid." };
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const last = await prisma.question.findFirst({
    where: { section: section.data },
    orderBy: { sortOrder: "desc" },
    select: { sortOrder: true },
  });

  await prisma.question.create({
    data: {
      section: section.data,
      text: parsed.data.text,
      howToCheck: parsed.data.howToCheck ?? null,
      label2: parsed.data.label2,
      label1: parsed.data.label1,
      label0: parsed.data.label0,
      isCritical: parsed.data.isCritical,
      sortOrder: (last?.sortOrder ?? 0) + 1,
    },
  });

  await logAudit(session.userId, "question.create", { section: section.data, text: parsed.data.text });
  revalidatePath("/admin/pertanyaan");
  return { success: "Pertanyaan ditambahkan." };
}

export async function updateQuestion(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireRole("ADMIN");
  const id = String(formData.get("id") ?? "");
  const parsed = QuestionSchema.safeParse(readForm(formData));
  if (!id) return { error: "Pertanyaan tidak ditemukan." };
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  await prisma.question.update({
    where: { id },
    data: {
      text: parsed.data.text,
      howToCheck: parsed.data.howToCheck ?? null,
      label2: parsed.data.label2,
      label1: parsed.data.label1,
      label0: parsed.data.label0,
      isCritical: parsed.data.isCritical,
    },
  });

  await logAudit(session.userId, "question.update", { id, text: parsed.data.text });
  revalidatePath("/admin/pertanyaan");
  return { success: "Pertanyaan diperbarui." };
}

export async function toggleQuestion(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireRole("ADMIN");
  const id = String(formData.get("id") ?? "");
  const question = await prisma.question.findUnique({ where: { id } });
  if (!question) return { error: "Pertanyaan tidak ditemukan." };

  await prisma.question.update({ where: { id }, data: { isActive: !question.isActive } });
  await logAudit(session.userId, "question.toggle", { id, isActive: !question.isActive });
  revalidatePath("/admin/pertanyaan");
  return { success: question.isActive ? "Pertanyaan dinonaktifkan." : "Pertanyaan diaktifkan." };
}

/** Hapus permanen hanya bila belum pernah dipakai submission; selain itu dinonaktifkan. */
export async function deleteQuestion(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireRole("ADMIN");
  const id = String(formData.get("id") ?? "");
  const question = await prisma.question.findUnique({
    where: { id },
    include: { _count: { select: { answers: true } } },
  });
  if (!question) return { error: "Pertanyaan tidak ditemukan." };

  if (question._count.answers > 0) {
    await prisma.question.update({ where: { id }, data: { isActive: false } });
    await logAudit(session.userId, "question.soft-delete", { id });
    return {
      success: "Pertanyaan sudah dipakai di submission, jadi hanya dinonaktifkan agar riwayat tetap utuh.",
    };
  }

  await prisma.question.delete({ where: { id } });
  await logAudit(session.userId, "question.delete", { id, text: question.text });
  revalidatePath("/admin/pertanyaan");
  return { success: "Pertanyaan dihapus." };
}

export async function moveQuestion(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireRole("ADMIN");
  const id = String(formData.get("id") ?? "");
  const direction = formData.get("arah") === "naik" ? "naik" : "turun";

  const question = await prisma.question.findUnique({ where: { id } });
  if (!question) return { error: "Pertanyaan tidak ditemukan." };

  const neighbour = await prisma.question.findFirst({
    where:
      direction === "naik"
        ? { section: question.section, sortOrder: { lt: question.sortOrder } }
        : { section: question.section, sortOrder: { gt: question.sortOrder } },
    orderBy: { sortOrder: direction === "naik" ? "desc" : "asc" },
  });
  if (!neighbour) return { error: "Pertanyaan sudah berada di ujung daftar." };

  await prisma.$transaction([
    prisma.question.update({ where: { id: question.id }, data: { sortOrder: neighbour.sortOrder } }),
    prisma.question.update({ where: { id: neighbour.id }, data: { sortOrder: question.sortOrder } }),
  ]);

  revalidatePath("/admin/pertanyaan");
  return { success: "Urutan diperbarui." };
}
