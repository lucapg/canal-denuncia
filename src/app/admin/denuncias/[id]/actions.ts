"use server";

import { revalidatePath } from "next/cache";
import type { Report } from "@prisma/client";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import {
  NAO_AUTORIZADO_MSG,
  requirePainelAccess,
  type SessionAdmin,
} from "@/lib/auth/session";
import { encrypt } from "@/lib/caso/crypto";
import { auditarComoAdmin } from "@/lib/audit";
import { statusLabel } from "@/lib/constants";
import {
  statusSchema,
  prioritySchema,
  noteSchema,
  adminMessageSchema,
  restrictSchema,
} from "@/lib/validation";
import { priorityLabel } from "@/lib/caso/priority";
import { parseBlockedIds, textMentionsFirstName } from "@/lib/caso/screening";
import { bloquearAvaliadores } from "@/lib/caso/screening-lista";
import { casoAcessivel } from "@/lib/caso/acesso";
import { appendScreeningEvents } from "@/lib/caso/screening-info";
import { primeiroErro } from "@/lib/action-guards";
import { erro, sucesso, type ActionState } from "@/lib/action-state";

// `result` (só em addNote/replyToReporter): colegas citados pelo primeiro nome
// na mensagem/nota que o autor acabou de enviar — alimenta o aviso
// não-bloqueante "você citou fulano; se ele está envolvido, restrinja-o".
// Efêmero por desenho: vive só no estado da action (não vai ao banco) e some
// ao sair da página.
export type Citado = { id: string; name: string };
export type CasoState = ActionState<Citado[]>;

type AuthorizedCase = { admin: SessionAdmin; report: Report };

// Garante que o admin logado está com a conta em dia (bloqueio por cobrança
// vale também para actions), só opera em denúncias da própria empresa e não
// está impedido pela triagem de conflito de interesse (regra compartilhada
// com a página do caso: src/lib/caso/acesso.ts). Devolve a mensagem de erro
// pronta para a action — a de cobrança é distinta para o usuário saber o que
// regularizar; as demais são o genérico "Não autorizado.".
type AuthorizeResult =
  | { ctx: AuthorizedCase; error?: undefined }
  | { ctx?: undefined; error: string };

async function authorize(reportId: string): Promise<AuthorizeResult> {
  const acesso = await requirePainelAccess();
  if (!acesso.ok) return { error: acesso.error };
  const admin = acesso.admin;
  const report = casoAcessivel(
    await prisma.report.findUnique({ where: { id: reportId } }),
    admin,
  );
  if (!report) return { error: NAO_AUTORIZADO_MSG };
  return { ctx: { admin, report } };
}

export async function changeStatus(
  _prev: CasoState,
  formData: FormData,
): Promise<CasoState> {
  const parsed = statusSchema.safeParse({
    reportId: formData.get("reportId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return erro("Status inválido.");

  const { ctx, error } = await authorize(parsed.data.reportId);
  if (!ctx) return erro(error);

  await prisma.report.update({
    where: { id: parsed.data.reportId },
    data: { status: parsed.data.status },
  });
  await auditarComoAdmin(
    ctx.admin,
    "STATUS_CHANGED",
    `${statusLabel(ctx.report.status)} → ${statusLabel(parsed.data.status)}`,
    ctx.report.id,
  );

  revalidatePath(`/admin/denuncias/${parsed.data.reportId}`);
  return sucesso();
}

export async function changePriority(
  _prev: CasoState,
  formData: FormData,
): Promise<CasoState> {
  const parsed = prioritySchema.safeParse({
    reportId: formData.get("reportId"),
    priority: formData.get("priority"),
  });
  if (!parsed.success) return erro("Prioridade inválida.");

  const { ctx, error } = await authorize(parsed.data.reportId);
  if (!ctx) return erro(error);

  await prisma.report.update({
    where: { id: parsed.data.reportId },
    data: { priority: parsed.data.priority },
  });
  await auditarComoAdmin(
    ctx.admin,
    "PRIORIDADE_ALTERADA",
    `${priorityLabel(ctx.report.priority) ?? "Sem prioridade"} → ${priorityLabel(parsed.data.priority)}`,
    ctx.report.id,
  );

  revalidatePath(`/admin/denuncias/${parsed.data.reportId}`);
  revalidatePath("/admin");
  return sucesso();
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
): Promise<Citado[]> {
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
  _prev: CasoState,
  formData: FormData,
): Promise<CasoState> {
  const parsed = restrictSchema.safeParse({
    reportId: formData.get("reportId"),
    targetId: formData.get("targetId"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) {
    return erro(primeiroErro(parsed));
  }

  // Mesmo guard das demais actions: empresa do admin + não estar ele próprio
  // bloqueado no caso (quem foi restringido não restringe ninguém aqui).
  const { ctx, error } = await authorize(parsed.data.reportId);
  if (!ctx) return erro(error);

  // O alvo precisa ser avaliador DA MESMA EMPRESA (auto-restrição permitida).
  const target = await prisma.admin.findUnique({
    where: { id: parsed.data.targetId },
    select: { id: true, name: true, companyId: true },
  });
  if (!target || target.companyId !== ctx.admin.companyId) {
    return erro("Avaliador inválido.");
  }

  // Escrita atômica (screening-lista.ts): o snapshot de ctx.report pode estar
  // defasado por escrita concorrente de outro dono da lista — quem decide se o
  // alvo já estava restrito é o banco, dentro do próprio statement.
  const inseriu =
    (await bloquearAvaliadores(ctx.report.id, [target.id])).length > 0;
  if (inseriu) {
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
    // O stand-by é decidido sobre a lista FRESCA do banco (pós-escrita), não
    // sobre o snapshot da autorização: a triagem de uma mensagem ou outra
    // restrição pode ter completado o quadro enquanto esta action rodava.
    const [members, relatoAtual] = await Promise.all([
      prisma.admin.findMany({
        where: { companyId: ctx.admin.companyId },
        select: { id: true },
      }),
      prisma.report.findUnique({
        where: { id: ctx.report.id },
        select: { screeningBlockedIds: true },
      }),
    ]);
    const blockedNow = parseBlockedIds(relatoAtual?.screeningBlockedIds);
    const standby =
      members.length > 0 && members.every((m) => blockedNow.includes(m.id));
    await auditarComoAdmin(
      ctx.admin,
      "RESTRICAO_MANUAL",
      standby
        ? `Avaliador(a) ${target.name} restringido(a) manualmente deste caso. Todos os avaliadores atuais estão impedidos — caso em stand-by até haver avaliador sem conflito (cadastre um usuário de outro setor).`
        : `Avaliador(a) ${target.name} restringido(a) manualmente deste caso por possível conflito de interesse.`,
      ctx.report.id,
    );
  }

  revalidatePath("/admin/denuncias");
  revalidatePath("/admin");
  // Auto-recusa: quem se restringiu perdeu o acesso agora — a própria página
  // do caso passaria a dar 404, então volta direto para a lista.
  if (target.id === ctx.admin.id) redirect("/admin/denuncias");
  revalidatePath(`/admin/denuncias/${ctx.report.id}`);
  return sucesso();
}

export async function addNote(
  _prev: CasoState,
  formData: FormData,
): Promise<CasoState> {
  const parsed = noteSchema.safeParse({
    reportId: formData.get("reportId"),
    body: formData.get("body"),
  });
  if (!parsed.success) return erro(primeiroErro(parsed));

  const { ctx, error } = await authorize(parsed.data.reportId);
  if (!ctx) return erro(error);

  await prisma.internalNote.create({
    data: {
      reportId: ctx.report.id,
      authorId: ctx.admin.id,
      bodyEnc: encrypt(parsed.data.body),
    },
  });
  await auditarComoAdmin(ctx.admin, "NOTE_ADDED", null, ctx.report.id);

  const suggest = await suggestCitedColleagues(
    ctx.admin.companyId,
    ctx.admin.id,
    ctx.report.screeningBlockedIds,
    parsed.data.body,
  );

  revalidatePath(`/admin/denuncias/${parsed.data.reportId}`);
  return sucesso(suggest);
}

export async function replyToReporter(
  _prev: CasoState,
  formData: FormData,
): Promise<CasoState> {
  const parsed = adminMessageSchema.safeParse({
    reportId: formData.get("reportId"),
    body: formData.get("body"),
  });
  if (!parsed.success) return erro(primeiroErro(parsed));

  const { ctx, error } = await authorize(parsed.data.reportId);
  if (!ctx) return erro(error);

  await prisma.message.create({
    data: {
      reportId: ctx.report.id,
      sender: "ADMIN",
      authorId: ctx.admin.id,
      bodyEnc: encrypt(parsed.data.body),
    },
  });
  await auditarComoAdmin(ctx.admin, "ADMIN_MESSAGE", null, ctx.report.id);

  const suggest = await suggestCitedColleagues(
    ctx.admin.companyId,
    ctx.admin.id,
    ctx.report.screeningBlockedIds,
    parsed.data.body,
  );

  revalidatePath(`/admin/denuncias/${parsed.data.reportId}`);
  return sucesso(suggest);
}
