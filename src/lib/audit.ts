import { prisma } from "./db";

type AuditInput = {
  companyId: string;
  reportId?: string | null;
  actorType: "ADMIN" | "REPORTER" | "SYSTEM";
  actorId?: string | null;
  actorLabel?: string | null;
  action: string;
  detail?: string | null;
};

export async function recordAudit(input: AuditInput): Promise<void> {
  await prisma.auditLog.create({
    data: {
      companyId: input.companyId,
      reportId: input.reportId ?? null,
      actorType: input.actorType,
      actorId: input.actorId ?? null,
      actorLabel: input.actorLabel ?? null,
      action: input.action,
      detail: input.detail ?? null,
    },
  });
}
