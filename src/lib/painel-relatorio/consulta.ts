// Consultas do relatório de conformidade do painel (/admin/relatorio e a
// exportação CSV): denúncias visíveis a quem gera o relatório (com a triagem
// de conflito de interesses aplicada), trilha de auditoria filtrada e nomes
// atuais dos admins que aparecem nela. Só metadados — nenhum campo cifrado é
// selecionado. Os cálculos ficam em kpis.ts e trilha.ts (puros).

import { prisma } from "../db";
import type { SessionAdmin } from "../auth/session";
import {
  emissaoVisivelPorDia,
  marcoDoAvaliador,
  relatoVisivelPara,
} from "../caso/acesso";
import {
  listarEmissoesDaEmpresa,
  REGEX_CODIGO,
} from "../relatorio-fiscalizacao";
import { diaISO } from "../relatorio-fiscalizacao/datas";

// A mesma definição de código do módulo (alfabeto sem 0/O/1/I, quatro grupos de
// cinco), desancorada para achar o código DENTRO do texto do evento.
const REGEX_CODIGO_NO_TEXTO = new RegExp(
  REGEX_CODIGO.source.replace(/^\^/, "").replace(/\$$/, ""),
);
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
    allReports.filter((r) => !relatoVisivelPara(r, admin)).map((r) => r.id),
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
  // Para quem chegou por reivindicação de conta, dois grupos de evento saem da
  // trilha do painel — e cada um por um critério diferente.
  //
  // 1) Os que NARRAM a reivindicação (TITULARIDADE_TRANSFERIDA,
  //    CONTA_CONGELADA): o detail traz a contagem do que foi congelado e o
  //    e-mail de quem perdeu o acesso. Não têm período a que se referir, e são
  //    gravados DEPOIS do marco pela action do backoffice — filtrar por data
  //    nunca os alcançaria (check de 19/08/2026).
  //
  // 2) Os de EMISSÃO à fiscalização: o detail traz o CÓDIGO, e
  //    /verificar/<código> é público e informa período e total de casos. Aqui o
  //    critério certo é o PERÍODO coberto, não a família: emissão feita depois
  //    da reivindicação, cobrindo período posterior ao marco, é legítima e a
  //    nova gestão precisa vê-la na trilha — inclusive o próprio download que
  //    ela fez. Esconder a família inteira escondia demais.
  const marco = marcoDoAvaliador(admin);
  const narraAReivindicacao = (acao: string) =>
    acao === "TITULARIDADE_TRANSFERIDA" || acao === "CONTA_CONGELADA";

  // código → dia de início do período, para decidir evento a evento.
  const periodoPorCodigo = new Map<string, string>();
  if (marco != null) {
    for (const e of await listarEmissoesDaEmpresa(admin.companyId)) {
      periodoPorCodigo.set(e.codigo, e.periodoInicioDia);
    }
  }
  const emissaoDoEventoEhVisivel = (detail: string | null) => {
    if (!detail) return false;

    // A STRING INTEIRA, não o primeiro código. O detail da revogação interpola
    // o motivo escrito por humano — "substitui a emissão FS-…, que saiu com
    // período errado" é a frase natural ao reemitir um documento corrigido —, e
    // olhar só o primeiro token deixava o código de uma emissão PRÉ-marco
    // aparecer dentro de um evento pós-marco. Daí o titular consulta período e
    // total de casos em /verificar, que é público (check de 19/08/2026).
    for (const [cod, inicioDia] of periodoPorCodigo) {
      if (
        detail.includes(cod) &&
        !emissaoVisivelPorDia(inicioDia, admin, diaISO)
      ) {
        return false;
      }
    }

    const codigo = detail.match(REGEX_CODIGO_NO_TEXTO)?.[0];
    const inicioDia = codigo ? periodoPorCodigo.get(codigo) : undefined;
    // Sem código legível ou emissão desconhecida: esconde. Conservador de
    // propósito — é o lado em que errar não vaza.
    if (!inicioDia) return false;
    return emissaoVisivelPorDia(inicioDia, admin, diaISO);
  };

  return allAudits.filter(
    (a) =>
      (!a.reportId || !blockedReportIds.has(a.reportId)) &&
      (marco == null ||
        (a.createdAt > marco &&
          !narraAReivindicacao(a.action) &&
          (!a.action.startsWith("RELATORIO_FISCALIZACAO_") ||
            emissaoDoEventoEhVisivel(a.detail)))) &&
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
