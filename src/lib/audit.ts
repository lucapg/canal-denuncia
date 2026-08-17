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

export async function recordAudit(
  input: AuditInput,
  db: AuditDb = prisma,
): Promise<void> {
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

// Ator do painel: qualquer objeto com id/nome/empresa (SessionAdmin, o Admin
// do Prisma, ou o `ctx.admin` das actions de caso).
type AtorAdmin = { id: string; name: string; companyId: string };

// Evento de auditoria feito por um usuário do painel, na empresa dele.
export async function auditarComoAdmin(
  admin: AtorAdmin,
  action: string,
  detail?: string | null,
  reportId?: string | null,
): Promise<void> {
  await recordAudit({
    companyId: admin.companyId,
    reportId,
    actorType: "ADMIN",
    actorId: admin.id,
    actorLabel: admin.name,
    action,
    detail,
  });
}

// Evento de auditoria feito pelo dono da plataforma (backoffice), registrado
// como ator SYSTEM rotulado "Backoffice" — não há usuário do painel envolvido.
export async function auditarComoBackoffice(
  companyId: string,
  action: string,
  detail: string,
): Promise<void> {
  await recordAudit({
    companyId,
    actorType: "SYSTEM",
    actorLabel: "Backoffice",
    action,
    detail,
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
