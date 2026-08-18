// Consulta do painel do backoffice (/backoffice): as leituras do banco e da
// infraestrutura, de uma vez. As contas ficam em metrics.ts (puras).

import { prisma } from "../db";
import { discoInfo, cargaInfo, memoriaInfo } from "../infra";
import { DAY_MS } from "./metrics";

// `now` em ms (Date.now() da renderização) — a janela de 30 dias dos
// histogramas de acesso parte dele.
export async function carregarPainel(now: number) {
  const d30 = new Date(now - 30 * DAY_MS);
  const [companies, reports, pendings, auditoria30, disco, memoria] =
    await Promise.all([
      prisma.company.findMany({
        select: {
          id: true,
          name: true,
          cnpj: true,
          plan: true,
          status: true,
          headcount: true,
          founderMonthlyPrice: true,
          founderPriceUntil: true,
          cnpjPorte: true,
          cnpjSituacao: true,
          billingEmail: true,
          trialEndsAt: true,
          termsAcceptedAt: true,
          billingCycle: true,
          subscriptionStartedAt: true,
          subscriptionEndsAt: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.report.findMany({ select: { createdAt: true } }),
      prisma.pendingSignup.findMany({
        select: { createdAt: true, consumedAt: true },
      }),
      // Histograma de acessos: reaproveita a trilha de auditoria que o produto
      // já grava (sem IP/user-agent por desenho) — nenhuma coleta nova.
      prisma.auditLog.findMany({
        where: { createdAt: { gte: d30 } },
        select: { createdAt: true },
      }),
      discoInfo(),
      memoriaInfo(),
    ]);
  const carga = cargaInfo();
  return {
    d30,
    companies,
    reports,
    pendings,
    auditoria30,
    disco,
    memoria,
    carga,
  };
}
