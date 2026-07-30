"use server";

// Ações comerciais do backoffice sobre UMA empresa. Sem gateway de pagamento,
// quem ativa/renova é o dono do SaaS ao receber o contato comercial da página
// /admin/assinatura — estas ações fecham esse ciclo manual. Todas exigem a
// sessão do backoffice (mesma auth de /backoffice) e registram na trilha de
// auditoria da empresa (actorType SYSTEM, rótulo "Backoffice").

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { isBackofficeSession } from "@/lib/backoffice";
import { recordAudit } from "@/lib/audit";
import {
  fimDaVigencia,
  isSubscriptionCycle,
  cycleLabel,
  type SubscriptionCycle,
} from "@/lib/billing";

async function requireBackoffice(): Promise<void> {
  if (!(await isBackofficeSession())) redirect("/backoffice/login");
}

function backTo(companyId: string, flag: string): never {
  revalidatePath(`/backoffice/empresas/${companyId}`);
  redirect(`/backoffice/empresas/${companyId}?msg=${flag}`);
}

// "YYYY-MM-DD" do <input type="date"> → Date ancorada ao meio-dia local, para
// a data exibida (toLocaleDateString) não escorregar um dia por fuso/DST.
function parseDateInput(v: unknown): Date | null {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function fmt(d: Date): string {
  return d.toLocaleDateString("pt-BR");
}

async function findCompany(companyId: string) {
  return prisma.company.findUnique({
    where: { id: companyId },
    select: {
      id: true,
      status: true,
      billingCycle: true,
      subscriptionStartedAt: true,
      subscriptionEndsAt: true,
    },
  });
}

// Registrar adesão OU renovação: define ciclo e início, calcula a validade
// (início + 1 mês ou + 12 meses) e marca a conta como ACTIVE — também é o
// caminho para reativar uma conta suspensa/cancelada que voltou a pagar.
export async function registrarAdesao(formData: FormData): Promise<void> {
  await requireBackoffice();

  const companyId = String(formData.get("companyId") ?? "");
  const ciclo = String(formData.get("ciclo") ?? "");
  const inicio = parseDateInput(formData.get("inicio"));
  const company = companyId ? await findCompany(companyId) : null;
  if (!company) redirect("/backoffice/empresas");
  if (!isSubscriptionCycle(ciclo) || !inicio) backTo(company.id, "invalido");

  const fim = fimDaVigencia(inicio, ciclo as SubscriptionCycle);
  const renovacao = company.subscriptionEndsAt != null;

  await prisma.company.update({
    where: { id: company.id },
    data: {
      billingCycle: ciclo,
      subscriptionStartedAt: inicio,
      subscriptionEndsAt: fim,
      status: "ACTIVE",
    },
  });
  await recordAudit({
    companyId: company.id,
    actorType: "SYSTEM",
    actorLabel: "Backoffice",
    action: renovacao ? "ASSINATURA_RENOVADA" : "ADESAO_REGISTRADA",
    detail: `Ciclo ${cycleLabel(ciclo)} · vigência de ${fmt(inicio)} até ${fmt(fim)} · status ACTIVE (antes: ${company.status})`,
  });
  backTo(company.id, renovacao ? "renovada" : "adesao");
}

// Correção manual (erro de digitação, acordo comercial): muda ciclo e/ou
// validade diretamente, sem recalcular nem mexer no status.
export async function corrigirAssinatura(formData: FormData): Promise<void> {
  await requireBackoffice();

  const companyId = String(formData.get("companyId") ?? "");
  const ciclo = String(formData.get("ciclo") ?? "");
  const validade = parseDateInput(formData.get("validade"));
  const company = companyId ? await findCompany(companyId) : null;
  if (!company) redirect("/backoffice/empresas");
  if (!isSubscriptionCycle(ciclo) || !validade) backTo(company.id, "invalido");

  await prisma.company.update({
    where: { id: company.id },
    data: { billingCycle: ciclo, subscriptionEndsAt: validade },
  });
  await recordAudit({
    companyId: company.id,
    actorType: "SYSTEM",
    actorLabel: "Backoffice",
    action: "ASSINATURA_CORRIGIDA",
    detail:
      `Ciclo ${cycleLabel(company.billingCycle)} → ${cycleLabel(ciclo)} · validade ` +
      `${company.subscriptionEndsAt ? fmt(company.subscriptionEndsAt) : "—"} → ${fmt(validade)}`,
  });
  backTo(company.id, "corrigida");
}

// Mudança manual de status (suspender / reativar / cancelar). Suspender é o
// que efetivamente bloqueia o painel na hora; cancelar marca o desfecho
// comercial (o bloqueio pelo vencimento + carência segue valendo).
async function mudarStatus(
  formData: FormData,
  novoStatus: "SUSPENDED" | "ACTIVE" | "CANCELED",
  action: string,
  flag: string,
): Promise<void> {
  await requireBackoffice();

  const companyId = String(formData.get("companyId") ?? "");
  const company = companyId ? await findCompany(companyId) : null;
  if (!company) redirect("/backoffice/empresas");
  if (company.status === novoStatus) backTo(company.id, "semmudanca");

  await prisma.company.update({
    where: { id: company.id },
    data: { status: novoStatus },
  });
  await recordAudit({
    companyId: company.id,
    actorType: "SYSTEM",
    actorLabel: "Backoffice",
    action,
    detail: `Status ${company.status} → ${novoStatus}`,
  });
  backTo(company.id, flag);
}

export async function suspenderConta(formData: FormData): Promise<void> {
  await mudarStatus(formData, "SUSPENDED", "CONTA_SUSPENSA", "suspensa");
}

export async function reativarConta(formData: FormData): Promise<void> {
  await mudarStatus(formData, "ACTIVE", "CONTA_REATIVADA", "reativada");
}

export async function cancelarConta(formData: FormData): Promise<void> {
  await mudarStatus(formData, "CANCELED", "CONTA_CANCELADA", "cancelada");
}
