import type { Prisma } from "@prisma/client";
import { prisma } from "./db";

// Cliente aceito por recordAudit: o prisma global ou o `tx` de uma
// $transaction (para gravar o evento na mesma transação da mutação).
export type AuditDb = Pick<Prisma.TransactionClient, "auditLog">;

type AuditInput = {
  companyId: string;
  reportId?: string | null;
  actorType: "ADMIN" | "REPORTER" | "SYSTEM";
  actorId?: string | null;
  actorLabel?: string | null;
  action: string;
  detail?: string | null;
};

export async function recordAudit(input: AuditInput, db: AuditDb = prisma): Promise<void> {
  await db.auditLog.create({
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

// Grava o evento SÓ se o mesmo ator ainda não tem a mesma ação no mesmo caso
// dentro da janela — para eventos de LEITURA (ex.: REPORT_VIEWED), em que
// cada recarga/troca de aba geraria uma linha e afogaria a trilha. Devolve
// true quando gravou. Ator sem id nunca deduplica (grava sempre).
export async function recordAuditDedup(
  input: AuditInput,
  windowMs: number,
  // matchDetail: a janela só colapsa eventos com o MESMO detail (ex.: downloads
  // de relatórios diferentes ou formatos diferentes geram linhas distintas).
  opts: { matchDetail?: boolean } = {},
): Promise<boolean> {
  if (input.actorId) {
    const recent = await prisma.auditLog.findFirst({
      where: {
        companyId: input.companyId,
        reportId: input.reportId ?? null,
        actorType: input.actorType,
        actorId: input.actorId,
        action: input.action,
        ...(opts.matchDetail ? { detail: input.detail ?? null } : {}),
        createdAt: { gte: new Date(Date.now() - windowMs) },
      },
      select: { id: true },
    });
    if (recent) return false;
  }
  await recordAudit(input);
  return true;
}
