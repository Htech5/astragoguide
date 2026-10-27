"use server";

import { revalidatePath } from "next/cache";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";

export interface ActionState {
  error?: string;
  success?: string;
}

export async function deleteSubmission(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireRole("ADMIN");
  const id = String(formData.get("id") ?? "");
  const submission = await prisma.submission.findUnique({ where: { id } });
  if (!submission) return { error: "Submission tidak ditemukan." };

  await prisma.submission.delete({ where: { id } });
  await logAudit(session.userId, "submission.delete", { id, name: submission.name });
  revalidatePath("/admin/submissions");
  return { success: `Submission ${submission.name} dihapus.` };
}
