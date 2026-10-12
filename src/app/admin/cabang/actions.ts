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

const BranchSchema = z.object({
  name: z.string().trim().min(1, "Nama cabang wajib diisi").max(100),
  city: z.string().trim().min(1, "Kota wajib diisi").max(100),
});

export async function createBranch(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireRole("ADMIN");
  const parsed = BranchSchema.safeParse({
    name: formData.get("name"),
    city: formData.get("city"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const exists = await prisma.branch.findUnique({
    where: { name_city: { name: parsed.data.name, city: parsed.data.city } },
  });
  if (exists) return { error: "Cabang dengan nama dan kota tersebut sudah ada." };

  await prisma.branch.create({ data: parsed.data });
  await logAudit(session.userId, "branch.create", parsed.data);
  revalidatePath("/admin/cabang");
  return { success: `Cabang ${parsed.data.name} ditambahkan.` };
}

export async function updateBranch(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireRole("ADMIN");
  const id = String(formData.get("id") ?? "");
  const parsed = BranchSchema.safeParse({
    name: formData.get("name"),
    city: formData.get("city"),
  });
  if (!id) return { error: "Cabang tidak ditemukan." };
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const duplicate = await prisma.branch.findFirst({
    where: { name: parsed.data.name, city: parsed.data.city, NOT: { id } },
  });
  if (duplicate) return { error: "Cabang dengan nama dan kota tersebut sudah ada." };

  await prisma.branch.update({ where: { id }, data: parsed.data });
  await logAudit(session.userId, "branch.update", { id, ...parsed.data });
  revalidatePath("/admin/cabang");
  return { success: "Cabang diperbarui." };
}

export async function toggleBranch(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireRole("ADMIN");
  const id = String(formData.get("id") ?? "");
  const branch = await prisma.branch.findUnique({ where: { id } });
  if (!branch) return { error: "Cabang tidak ditemukan." };

  await prisma.branch.update({ where: { id }, data: { isActive: !branch.isActive } });
  await logAudit(session.userId, "branch.toggle", { id, isActive: !branch.isActive });
  revalidatePath("/admin/cabang");
  return {
    success: branch.isActive
      ? `Cabang ${branch.name} dinonaktifkan.`
      : `Cabang ${branch.name} diaktifkan.`,
  };
}

/** Impor massal dari teks "Nama Cabang, Kota" per baris. */
export async function importBranches(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireRole("ADMIN");
  const raw = String(formData.get("daftar") ?? "").trim();
  if (!raw) return { error: "Tempelkan daftar cabang terlebih dahulu." };

  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let added = 0;
  let skipped = 0;

  for (const line of lines) {
    const [name, city] = line.split(",").map((part) => part?.trim() ?? "");
    const parsed = BranchSchema.safeParse({ name, city });
    if (!parsed.success) {
      skipped += 1;
      continue;
    }
    const exists = await prisma.branch.findUnique({
      where: { name_city: { name: parsed.data.name, city: parsed.data.city } },
    });
    if (exists) {
      skipped += 1;
      continue;
    }
    await prisma.branch.create({ data: parsed.data });
    added += 1;
  }

  await logAudit(session.userId, "branch.import", { added, skipped });
  revalidatePath("/admin/cabang");
  return {
    success: `${added} cabang ditambahkan.${skipped ? ` ${skipped} baris dilewati (duplikat atau format salah).` : ""}`,
  };
}
