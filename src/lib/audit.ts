import { prisma } from "./db";

export async function logAudit(userId: string, action: string, detail?: unknown) {
  await prisma.auditLog.create({
    data: { userId, action, detail: (detail ?? null) as never },
  });
}
