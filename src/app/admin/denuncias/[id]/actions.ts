"use server";

import { revalidatePath } from "next/cache";
import type { Report } from "@prisma/client";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import {
  NAO_AUTORIZADO_MSG,
  requirePainelAccess,
  type SessionAdmin,
} from "@/lib/session";
import { encrypt } from "@/lib/crypto";
import { recordAudit } from "@/lib/audit";
import { statusLabel } from "@/lib/constants";
import {
  statusSchema,
  prioritySchema,
  noteSchema,
  adminMessageSchema,
  restrictSchema,
} from "@/lib/validation";
import { priorityLabel } from "@/lib/priority";
import {
  isBlockedForAdmin,
  parseBlockedIds,
  textMentionsFirstName,
} from "@/lib/screening";
import { appendScreeningEvents } from "@/lib/screening-info";

// `suggest`: colegas citados pelo primeiro nome na mensagem/nota que o autor
// acabou de enviar — alimenta o aviso não-bloqueante "você citou fulano;
// se ele está envolvido, restrinja-o". Efêmero por desenho: vive só no estado
// da action (não vai ao banco) e some ao sair da página.
export type ActionState = {
  error?: string;
  ok?: boolean;
  suggest?: { id: string; name: string }[];
};

type AuthorizedCase = { admin: SessionAdmin; report: Report };

// Garante que o admin logado está com a conta em dia (bloqueio por cobrança
// vale também para actions), só opera em denúncias da própria empresa e não
// está impedido pela triagem de conflito de interesse. Devolve a mensagem de
// erro pronta para a action — a de cobrança é distinta para o usuário saber
// o que regularizar; as demais são o genérico "Não autorizado.".
type AuthorizeResult =
  | { ctx: AuthorizedCase; error?: undefined }
  | { ctx?: undefined; error: string };

async function authorize(reportId: string): Promise<AuthorizeResult> {
  const acesso = await requirePainelAccess();
  if (!acesso.ok) return { error: acesso.error };
  const admin = acesso.admin;
  const report = await prisma.report.findUnique({ where: { id: reportId } });
  if (!report || report.companyId !== admin.companyId) {
    return { error: NAO_AUTORIZADO_MSG };
  }
  if (isBlockedForAdmin(report.screeningBlockedIds, admin.id)) {
    return { error: NAO_AUTORIZADO_MSG };
  }
  return { ctx: { admin, report } };
}

export async function changeStatus(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = statusSchema.safeParse({
    reportId: formData.get("reportId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { error: "Status inválido." };

  const { ctx, error } = await authorize(parsed.data.reportId);
  if (!ctx) return { error };

  await prisma.report.update({
    where: { id: parsed.data.reportId },
    data: { status: parsed.data.status },
  });
  await recordAudit({
    companyId: ctx.admin.companyId,
    reportId: ctx.report.id,
    actorType: "ADMIN",
    actorId: ctx.admin.id,
    actorLabel: ctx.admin.name,
    action: "STATUS_CHANGED",
    detail: `${statusLabel(ctx.report.status)} → ${statusLabel(parsed.data.status)}`,
  });

  revalidatePath(`/admin/denuncias/${parsed.data.reportId}`);
  return { ok: true };
}

export async function changePriority(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = prioritySchema.safeParse({
    reportId: formData.get("reportId"),
    priority: formData.get("priority"),
  });
  if (!parsed.success) return { error: "Prioridade inválida." };

  const { ctx, error } = await authorize(parsed.data.reportId);
  if (!ctx) return { error };

  await prisma.report.update({
    where: { id: parsed.data.reportId },
    data: { priority: parsed.data.priority },
  });
  await recordAudit({
    companyId: ctx.admin.companyId,
    reportId: ctx.report.id,
    actorType: "ADMIN",
    actorId: ctx.admin.id,
    actorLabel: ctx.admin.name,
    action: "PRIORIDADE_ALTERADA",
    detail: `${priorityLabel(ctx.report.priority) ?? "Sem prioridade"} → ${priorityLabel(parsed.data.priority)}`,
  });

  revalidatePath(`/admin/denuncias/${parsed.data.reportId}`);
  revalidatePath("/admin");
  return { ok: true };
}

// Sugestão pós-envio: o texto que o AVALIADOR acabou de escrever cita o
// primeiro nome de um colega? A triagem automática nunca varre mensagens da
// equipe (só textos do denunciante) — este é o tapa-buraco humano: nada é
// bloqueado aqui; o autor recebe um aviso e decide se restringe o colega.
// Não sugere o próprio autor nem quem já está bloqueado no caso.
async function suggestCitedColleagues(
  companyId: string,
  authorId: string,
  blockedIdsJson: string | null,
  body: string,
): Promise<{ id: string; name: string }[]> {
  const members = await prisma.admin.findMany({
    where: { companyId },
    select: { id: true, name: true },
  });
  const blocked = parseBlockedIds(blockedIdsJson);
  return members.filter(
    (m) =>
      m.id !== authorId &&
      !blocked.includes(m.id) &&
      textMentionsFirstName([body], m),
  );
}

// Restrição MANUAL de avaliador: quem tem acesso ao caso impede outro
// avaliador da empresa (ou a si mesmo — auto-recusa por impedimento) de vê-lo.
// Usa o MESMO mecanismo da triagem automática (Report.screeningBlockedIds):
// lista, dashboard, relatório, trilha e acesso ao caso já respeitam o campo
// sem nenhum código novo. Como na triagem, só ADICIONA — não há desfazer.
export async function restrictEvaluator(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = restrictSchema.safeParse({
    reportId: formData.get("reportId"),
    targetId: formData.get("targetId"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  // Mesmo guard das demais actions: empresa do admin + não estar ele próprio
  // bloqueado no caso (quem foi restringido não restringe ninguém aqui).
  const { ctx, error } = await authorize(parsed.data.reportId);
  if (!ctx) return { error };

  // O alvo precisa ser avaliador DA MESMA EMPRESA (auto-restrição permitida).
  const target = await prisma.admin.findUnique({
    where: { id: parsed.data.targetId },
    select: { id: true, name: true, companyId: true },
  });
  if (!target || target.companyId !== ctx.admin.companyId) {
    return { error: "Avaliador inválido." };
  }

  const blocked = parseBlockedIds(ctx.report.screeningBlockedIds);
  if (!blocked.includes(target.id)) {
    const blockedNow = [...blocked, target.id];
    await prisma.report.update({
      where: { id: ctx.report.id },
      data: { screeningBlockedIds: JSON.stringify(blockedNow) },
    });
    // Motivo CRIPTOGRAFADO no mesmo cofre da triagem automática
    // (screeningInfoEnc), com origem manual e quem restringiu — o motivo pode
    // revelar suspeitas da investigação e nunca vai em claro para a trilha.
    await appendScreeningEvents(ctx.report.id, [
      {
        tipo: "restricao-manual",
        adminId: target.id,
        porAdminId: ctx.admin.id,
        porNome: ctx.admin.name,
        motivo: parsed.data.reason,
        em: new Date().toISOString(),
      },
    ]);
    // Auditoria com reportId preenchido: a trilha do relatório filtra por
    // caso bloqueado, então o restrito NUNCA vê este evento (nem que foi
    // restrito, nem por quem). Se a restrição esgotar os avaliadores, o caso
    // entra no MESMO stand-by da triagem (o alerta em /admin/usuarios conta
    // bloqueios por screeningBlockedIds, seja qual for a origem).
    const members = await prisma.admin.findMany({
      where: { companyId: ctx.admin.companyId },
      select: { id: true },
    });
    const standby =
      members.length > 0 && members.every((m) => blockedNow.includes(m.id));
    await recordAudit({
      companyId: ctx.admin.companyId,
      reportId: ctx.report.id,
      actorType: "ADMIN",
      actorId: ctx.admin.id,
      actorLabel: ctx.admin.name,
      action: "RESTRICAO_MANUAL",
      detail: standby
        ? `Avaliador(a) ${target.name} restringido(a) manualmente deste caso. Todos os avaliadores atuais estão impedidos — caso em stand-by até haver avaliador sem conflito (cadastre um usuário de outro setor).`
        : `Avaliador(a) ${target.name} restringido(a) manualmente deste caso por possível conflito de interesse.`,
    });
  }

  revalidatePath("/admin/denuncias");
  revalidatePath("/admin");
  // Auto-recusa: quem se restringiu perdeu o acesso agora — a própria página
  // do caso passaria a dar 404, então volta direto para a lista.
  if (target.id === ctx.admin.id) redirect("/admin/denuncias");
  revalidatePath(`/admin/denuncias/${ctx.report.id}`);
  return { ok: true };
}

export async function addNote(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = noteSchema.safeParse({
    reportId: formData.get("reportId"),
    body: formData.get("body"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const { ctx, error } = await authorize(parsed.data.reportId);
  if (!ctx) return { error };

  await prisma.internalNote.create({
    data: {
      reportId: ctx.report.id,
      authorId: ctx.admin.id,
      bodyEnc: encrypt(parsed.data.body),
    },
  });
  await recordAudit({
    companyId: ctx.admin.companyId,
    reportId: ctx.report.id,
    actorType: "ADMIN",
    actorId: ctx.admin.id,
    actorLabel: ctx.admin.name,
    action: "NOTE_ADDED",
  });

  const suggest = await suggestCitedColleagues(
    ctx.admin.companyId,
    ctx.admin.id,
    ctx.report.screeningBlockedIds,
    parsed.data.body,
  );

  revalidatePath(`/admin/denuncias/${parsed.data.reportId}`);
  return { ok: true, suggest };
}

export async function replyToReporter(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = adminMessageSchema.safeParse({
    reportId: formData.get("reportId"),
    body: formData.get("body"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const { ctx, error } = await authorize(parsed.data.reportId);
  if (!ctx) return { error };

  await prisma.message.create({
    data: {
      reportId: ctx.report.id,
      sender: "ADMIN",
      authorId: ctx.admin.id,
      bodyEnc: encrypt(parsed.data.body),
    },
  });
  await recordAudit({
    companyId: ctx.admin.companyId,
    reportId: ctx.report.id,
    actorType: "ADMIN",
    actorId: ctx.admin.id,
    actorLabel: ctx.admin.name,
    action: "ADMIN_MESSAGE",
  });

  const suggest = await suggestCitedColleagues(
    ctx.admin.companyId,
    ctx.admin.id,
    ctx.report.screeningBlockedIds,
    parsed.data.body,
  );

  revalidatePath(`/admin/denuncias/${parsed.data.reportId}`);
  return { ok: true, suggest };
}
