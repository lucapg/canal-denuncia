// Consultas do relatório de conformidade do painel (/admin/relatorio e a
// exportação CSV): denúncias visíveis a quem gera o relatório (com a triagem
// de conflito de interesses aplicada), trilha de auditoria filtrada e nomes
// atuais dos admins que aparecem nela. Só metadados — nenhum campo cifrado é
// selecionado. Os cálculos ficam em kpis.ts e trilha.ts (puros).

import { prisma } from "../db";
import type { SessionAdmin } from "../auth/session";
import { marcoDoAvaliador, relatoVisivelPara } from "../caso/acesso";
import type { EventoAuditoria } from "./trilha";

// Denúncias da empresa (ordem cronológica asc) MENOS as bloqueadas para este
// admin — pela triagem (avaliador citado no relato) ou pela reivindicação de
// conta (cláusula 4.4: quem chegou depois da transferência não alcança o que é
// anterior a ela). O relatório e o CSV entregam protocolo REAL, categoria,
// status, se houve identificação e data/hora: sem este filtro, o resíduo da
// varredura de congelamento vazava por aqui, mesmo com o detalhe protegido
// (check de segurança de 18/08/2026). Inclui a primeira resposta do admin (tempo de 1ª
// resposta) e a contagem total de mensagens. Devolve também o conjunto de ids
// bloqueados, para a trilha aplicar o mesmo filtro.
export async function listarDenunciasVisiveis(admin: SessionAdmin) {
  const allReports = await prisma.report.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      protocol: true,
      category: true,
      status: true,
      channelId: true,
      screeningBlockedIds: true,
      isAnonymous: true,
      companyId: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { messages: true } },
      messages: {
        where: { sender: "ADMIN" },
        orderBy: { createdAt: "asc" },
        take: 1,
        select: { createdAt: true },
      },
    },
  });
  const blockedReportIds = new Set(
    allReports
      .filter((r) => !relatoVisivelPara(r, admin))
      .map((r) => r.id),
  );
  const reports = allReports.filter((r) => !blockedReportIds.has(r.id));
  return { reports, blockedReportIds };
}

// Unidades (canais) da empresa, da mais antiga para a mais nova — a primeira
// é a principal (recebe as denúncias sem channelId na contagem por unidade).
export function listarUnidades(admin: Pick<SessionAdmin, "companyId">) {
  return prisma.channel.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true },
  });
}

// Trilha de auditoria consolidada da empresa (ordem cronológica asc — o
// tempo até conclusão depende dessa ordem), sem os eventos de denúncias
// bloqueadas pela triagem. Os eventos RELATORIO_FISCALIZACAO_* (relatório
// emitido PELA PLATAFORMA, Termo cl. 8) trazem no detail o código público
// e o total de casos do período — 100% dos casos, inclusive os bloqueados
// pela triagem. Um GESTOR bloqueado poderia usar o código em /verificar e
// comparar totais; por isso, como a listagem (decisão 2 do plano), esses
// eventos só aparecem ao papel ADMIN.
export async function listarTrilhaVisivel(
  admin: SessionAdmin,
  blockedReportIds: ReadonlySet<string>,
): Promise<EventoAuditoria[]> {
  const allAudits = await prisma.auditLog.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      reportId: true,
      actorType: true,
      actorId: true,
      actorLabel: true,
      action: true,
      detail: true,
      createdAt: true,
      report: { select: { protocol: true } },
    },
  });
  // Para quem chegou por reivindicação de conta, três famílias de evento saem
  // da trilha do painel. Filtrar por DATA não resolvia: os eventos que narram a
  // própria reivindicação são gravados DEPOIS dela, pela action do backoffice,
  // então nascem com createdAt > marco e passavam sempre (check de 19/08/2026).
  //
  // - TITULARIDADE_TRANSFERIDA e CONTA_CONGELADA trazem no detail a contagem do
  //   que foi congelado e o e-mail de quem perdeu o acesso;
  // - RELATORIO_FISCALIZACAO_* trazem o CÓDIGO e o período da emissão, e
  //   /verificar/<código> é público e informa período e total de casos — o
  //   código na trilha contorna o gate da listagem e o do download.
  //
  // A nova gestão recebe metadados pelo documento emitido no backoffice, que é
  // o que a cláusula 4.4 prevê; a trilha do período anterior não passa por aqui.
  const marco = marcoDoAvaliador(admin);
  const escondeDeQuemChegouDepois = (acao: string) =>
    acao === "TITULARIDADE_TRANSFERIDA" ||
    acao === "CONTA_CONGELADA" ||
    acao.startsWith("RELATORIO_FISCALIZACAO_");

  return allAudits.filter(
    (a) =>
      (!a.reportId || !blockedReportIds.has(a.reportId)) &&
      (marco == null ||
        (a.createdAt > marco && !escondeDeQuemChegouDepois(a.action))) &&
      (admin.role === "ADMIN" ||
        !a.action.startsWith("RELATORIO_FISCALIZACAO_")),
  );
}

// Nomes ATUAIS dos admins que aparecem na trilha (actorType=ADMIN), por id.
export async function mapaNomesDosAdmins(
  audits: { actorType: string; actorId: string | null }[],
): Promise<Map<string, string>> {
  const adminIds = Array.from(
    new Set(
      audits
        .filter((a) => a.actorType === "ADMIN" && a.actorId)
        .map((a) => a.actorId as string),
    ),
  );
  const admins = adminIds.length
    ? await prisma.admin.findMany({
        where: { id: { in: adminIds } },
        select: { id: true, name: true },
      })
    : [];
  return new Map(admins.map((a) => [a.id, a.name]));
}
