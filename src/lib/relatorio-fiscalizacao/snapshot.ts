// Monta o snapshot de metadados de UMA empresa para o período (camada de
// dados do relatório). Regras:
// - Só lê pelas seleções whitelist de selecao.ts.
// - 100% dos casos abertos no período, SEM filtro de triagem de conflito
//   (inclusive os em stand-by): o relatório é da plataforma, não de um
//   avaliador — por isso não importa @/lib/screening.
// - Protocolo real vira código anonimizado (anonimizacao.ts) e não sai daqui.
// - Datas por dia (Brasília); tempos em horas/dias inteiros.
// - Termina em assertSomenteMetadados (guarda.ts): string fora do
//   vocabulário aborta a emissão.
import { prisma } from "@/lib/db";
import { CATEGORY_VALUES, STATUS_VALUES } from "@/lib/constants";
import { protocoloAnonimizado } from "./anonimizacao";
import { diaISO, diasEntre, horasEntre, type Periodo } from "./datas";
import { assertSomenteMetadados } from "./guarda";
import { ErroRelatorio } from "./erros";
import {
  SELECAO_CANAL,
  SELECAO_CASO,
  SELECAO_EMPRESA,
  SITUACAO_CONTA_VALUES,
  type CasoMeta,
  type Categoria,
  type SituacaoConta,
  type Snapshot,
  type Status,
} from "./selecao";
import { primeiroEncerramento } from "./transicoes";

const MS_7_DIAS = 7 * 24 * 60 * 60 * 1000;

function mediaEMediana(valores: number[]): { n: number; media: number | null; mediana: number | null } {
  const n = valores.length;
  if (n === 0) return { n: 0, media: null, mediana: null };
  const ord = [...valores].sort((a, b) => a - b);
  const soma = ord.reduce((a, b) => a + b, 0);
  const media = Math.round((soma / n) * 10) / 10;
  const meio = Math.floor(n / 2);
  const mediana = n % 2 === 1 ? ord[meio] : Math.round(((ord[meio - 1] + ord[meio]) / 2) * 10) / 10;
  return { n, media, mediana };
}

function categoriaConferida(v: string): Categoria {
  if ((CATEGORY_VALUES as readonly string[]).includes(v)) return v as Categoria;
  // Fail-closed: valor fora do enum vira OUTROS (nunca texto livre).
  return "OUTROS";
}

function statusConferido(v: string): Status {
  if ((STATUS_VALUES as readonly string[]).includes(v)) return v as Status;
  return "RECEBIDA";
}

function situacaoConferida(v: string): SituacaoConta {
  if ((SITUACAO_CONTA_VALUES as readonly string[]).includes(v)) return v as SituacaoConta;
  return "ACTIVE";
}

export async function montarSnapshot(
  companyId: string,
  periodo: Periodo,
  agora: Date,
): Promise<Snapshot> {
  const empresa = await prisma.company.findUnique({
    where: { id: companyId },
    select: SELECAO_EMPRESA,
  });
  if (!empresa) {
    throw new ErroRelatorio("EMPRESA_NAO_ENCONTRADA", "Empresa não encontrada.");
  }

  const canais = await prisma.channel.findMany({
    where: { companyId },
    orderBy: { createdAt: "asc" },
    select: SELECAO_CANAL,
  });
  const slugPorCanal = new Map(canais.map((c) => [c.id, c.slug]));

  const casosBrutos = await prisma.report.findMany({
    where: {
      companyId,
      createdAt: { gte: periodo.inicio, lte: periodo.fim },
    },
    orderBy: { createdAt: "asc" },
    select: SELECAO_CASO,
  });

  const casos: CasoMeta[] = casosBrutos.map((r) => {
    const primeiraEquipe = r.messages.find((m) => m.sender === "ADMIN") ?? null;
    const encerramento = primeiroEncerramento(r.audits);
    const encerradoAteFim = primeiroEncerramento(r.audits, periodo.fim);
    return {
      codigo: protocoloAnonimizado(r.protocol),
      categoria: categoriaConferida(r.category),
      statusAtual: statusConferido(r.status),
      unidade: r.channelId ? (slugPorCanal.get(r.channelId) ?? null) : null,
      anonimo: r.isAnonymous,
      aberturaDia: diaISO(r.createdAt),
      primeiraRespostaHoras: primeiraEquipe ? horasEntre(r.createdAt, primeiraEquipe.createdAt) : null,
      encerramentoDia: encerramento ? diaISO(encerramento.em) : null,
      encerramentoDias: encerramento ? diasEntre(r.createdAt, encerramento.em) : null,
      encerradoComo: encerramento ? encerramento.como : null,
      abertoNoFimDoPeriodo: !encerradoAteFim,
      mensagensDenunciante: r.messages.filter((m) => m.sender === "REPORTER").length,
      mensagensEquipe: r.messages.filter((m) => m.sender === "ADMIN").length,
      anexos: r.attachments.length,
      transicoesDeStatus: r.audits.length,
    };
  });

  const porStatus = Object.fromEntries(STATUS_VALUES.map((s) => [s, 0])) as Record<Status, number>;
  const porCategoria = Object.fromEntries(CATEGORY_VALUES.map((c) => [c, 0])) as Record<Categoria, number>;
  const porUnidade: Record<string, number> = {};
  for (const c of canais) porUnidade[c.slug] = 0;
  for (const c of casos) {
    porStatus[c.statusAtual] += 1;
    porCategoria[c.categoria] += 1;
    if (c.unidade) porUnidade[c.unidade] = (porUnidade[c.unidade] ?? 0) + 1;
  }

  const respondidos = casosBrutos.filter((r) => r.messages.some((m) => m.sender === "ADMIN"));
  const respondidosEm7Dias = respondidos.filter((r) => {
    const m = r.messages.find((x) => x.sender === "ADMIN")!;
    return m.createdAt.getTime() - r.createdAt.getTime() <= MS_7_DIAS;
  }).length;
  const primeiraResposta = mediaEMediana(
    casos.map((c) => c.primeiraRespostaHoras).filter((h): h is number => h !== null),
  );
  const encerramento = mediaEMediana(
    casos.map((c) => c.encerramentoDias).filter((d): d is number => d !== null),
  );
  const encerradosNoPeriodo = casos.filter(
    (c) => c.encerramentoDia !== null && c.encerramentoDia <= periodo.fimDia,
  ).length;

  const snapshot: Snapshot = {
    versao: 1,
    geradoEm: agora.toISOString(),
    periodo: { inicio: periodo.inicioDia, fim: periodo.fimDia },
    empresa: {
      situacaoConta: situacaoConferida(empresa.status),
      termosVersao: empresa.termsVersion,
      termosAceitosEm: empresa.termsAcceptedAt ? empresa.termsAcceptedAt.toISOString() : null,
      criadaEm: empresa.createdAt.toISOString(),
      avaliadores: empresa._count.admins,
    },
    canais: canais.map((c) => ({ slug: c.slug, criadoEm: c.createdAt.toISOString() })),
    casos,
    totais: {
      casos: casos.length,
      anonimos: casos.filter((c) => c.anonimo).length,
      identificados: casos.filter((c) => !c.anonimo).length,
      porStatus,
      porCategoria,
      porUnidade,
      abertosNoFimDoPeriodo: casos.filter((c) => c.abertoNoFimDoPeriodo).length,
      encerradosNoPeriodo,
      comResposta: respondidos.length,
      respondidosEm7Dias,
      primeiraResposta: {
        n: primeiraResposta.n,
        mediaHoras: primeiraResposta.media,
        medianaHoras: primeiraResposta.mediana,
      },
      encerramento: {
        n: encerramento.n,
        mediaDias: encerramento.media,
        medianaDias: encerramento.mediana,
      },
    },
  };

  // Barreira de runtime: nada sai daqui sem passar pela guarda.
  return assertSomenteMetadados(snapshot);
}
