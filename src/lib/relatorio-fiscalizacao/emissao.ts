// Emissão, revogação e consulta de relatórios de verificação (Termo,
// cláusula 8). Orquestra: valida -> snapshot (whitelist + guarda) ->
// documento -> PDF/CSV -> hashes -> grava RelatorioFiscalizacao + evento de
// auditoria na MESMA $transaction. Ver index.ts para a API pública.
import { prisma } from "@/lib/db";
import { recordAudit } from "@/lib/audit";
import { BRAND } from "@/lib/brand";
import { gerarCodigo, normalizarCodigo } from "./codigo";
import { jsonCanonico, sha256Hex } from "./canonico";
import { renderCsv } from "./csv";
import { diaISO, periodoDeDias } from "./datas";
import {
  AUTORIZACAO_TERMO,
  BASE_LEGAL,
  montarDocumento,
  urlVerificacaoDe,
  type SolicitanteTipo,
} from "./documento";
import { ErroRelatorio } from "./erros";
import { renderPdf } from "./pdf";
import { montarSnapshot } from "./snapshot";

export const ACTOR_LABEL_BACKOFFICE = "Backoffice — Digital Logic";
const MAX_TEXTO = 300;
// Versão mínima do Termo que traz a cláusula 8 (relatório à fiscalização).
// Com a consolidação do Termo na primeira versão (18/08/2026), a cláusula 8
// está na v1 — e nas versões de desenvolvimento a partir da antiga v9, que
// ainda constam de empresas de teste. Continua valendo a regra de fundo: sem
// versão registrada não há emissão.
const VERSAO_MINIMA_TERMO = 1;

// Cabeçalho do documento: nome e CNPJ da empresa entram no PDF/CSV em campos
// ROTULADOS (fora do snapshot). É a única leitura de `name` do módulo,
// declarada aqui à vista — não passa por SELECAO_* de propósito.
const SELECAO_CABECALHO = {
  id: true,
  name: true,
  cnpj: true,
  termsVersion: true,
} as const;

// "v1", "v2", … autorizam; nulo ou fora do padrão ("9", "v1-beta") não.
export function termoAutorizaRelatorio(
  termsVersion: string | null | undefined,
): boolean {
  const m = /^v(\d{1,3})$/.exec(termsVersion?.trim() ?? "");
  return !!m && Number(m[1]) >= VERSAO_MINIMA_TERMO;
}

function textoObrigatorio(valor: unknown, campo: string): string {
  const s = typeof valor === "string" ? valor.trim() : "";
  if (!s) throw new ErroRelatorio("DADOS_INVALIDOS", `Informe ${campo}.`);
  if (s.length > MAX_TEXTO)
    throw new ErroRelatorio(
      "DADOS_INVALIDOS",
      `${campo} é longo demais (máx. ${MAX_TEXTO} caracteres).`,
    );
  return s;
}

export type EmissaoInput = {
  companyId: string;
  // Dias "AAAA-MM-DD" (horário de Brasília), inclusivos.
  periodo: { inicioDia: string; fimDia: string };
  solicitanteTipo: SolicitanteTipo;
  solicitante: string; // ex.: "AFT — SRTb/PR, ofício nº 123/2026"
  destinatario: string; // a quem o documento foi entregue
  // Base pública dos links (await publicBaseUrl() nas superfícies).
  urlBase: string;
  // Instante da emissão (default: agora). Exposto para testes.
  agora?: Date;
};

export type EmissaoResultado = {
  id: string;
  codigo: string;
  emitidoEm: Date;
  totalCasos: number;
  conteudoHash: string;
  pdfHash: string;
  csvHash: string;
  urlVerificacao: string;
};

export async function emitirRelatorio(
  input: EmissaoInput,
): Promise<EmissaoResultado> {
  const agora = input.agora ?? new Date();
  const solicitanteTipo = input.solicitanteTipo;
  if (
    solicitanteTipo !== "ORGAO_FISCALIZADOR" &&
    solicitanteTipo !== "EMPRESA"
  ) {
    throw new ErroRelatorio("DADOS_INVALIDOS", "Tipo de solicitante inválido.");
  }
  const solicitante = textoObrigatorio(
    input.solicitante,
    "a identificação do solicitante",
  );
  const destinatario = textoObrigatorio(input.destinatario, "o destinatário");
  const urlBase = textoObrigatorio(input.urlBase, "a URL pública").replace(
    /\/+$/,
    "",
  );
  const periodo = periodoDeDias(
    input.periodo?.inicioDia,
    input.periodo?.fimDia,
    agora,
  );

  const empresa = await prisma.company.findUnique({
    where: { id: input.companyId },
    select: SELECAO_CABECALHO,
  });
  if (!empresa)
    throw new ErroRelatorio(
      "EMPRESA_NAO_ENCONTRADA",
      "Empresa não encontrada.",
    );
  if (!termoAutorizaRelatorio(empresa.termsVersion)) {
    throw new ErroRelatorio(
      "TERMO_SEM_CLAUSULA_8",
      `A empresa não tem versão do Termo de Adesão registrada (${empresa.termsVersion ?? "nenhuma"}), e a emissão depende da cláusula 8 (relatório à fiscalização) aceita pela empresa.`,
    );
  }

  const snapshot = await montarSnapshot(empresa.id, periodo, agora);
  const conteudoJson = jsonCanonico(snapshot);
  const conteudoHash = sha256Hex(conteudoJson);

  // Código único (colisão em 100 bits é teórica; conferimos mesmo assim).
  let codigo = gerarCodigo();
  for (let i = 0; i < 5; i++) {
    const existe = await prisma.relatorioFiscalizacao.findUnique({
      where: { codigo },
      select: { id: true },
    });
    if (!existe) break;
    codigo = gerarCodigo();
  }

  const documento = montarDocumento(snapshot, {
    empresaNome: empresa.name,
    empresaCnpj: empresa.cnpj,
    codigo,
    conteudoHash,
    emitidoEm: agora,
    solicitanteTipo,
    solicitante,
    destinatario,
    urlBase,
  });
  const csv = renderCsv(documento);
  const pdf = await renderPdf(documento, { emitidoEm: agora });
  const pdfHash = sha256Hex(pdf);
  const csvHash = sha256Hex(csv);

  const registro = await prisma.$transaction(async (tx) => {
    const r = await tx.relatorioFiscalizacao.create({
      data: {
        companyId: empresa.id,
        codigo,
        emitidoEm: agora,
        periodoInicio: periodo.inicio,
        periodoFim: periodo.fim,
        solicitanteTipo,
        solicitante,
        destinatario,
        baseLegal: BASE_LEGAL,
        autorizacao: AUTORIZACAO_TERMO,
        termosVersao: empresa.termsVersion,
        totalCasos: snapshot.totais.casos,
        conteudoJson,
        conteudoHash,
        pdfHash,
        csvHash,
        pdf: Buffer.from(pdf),
        csv: Buffer.from(csv),
      },
      select: { id: true },
    });
    await recordAudit(
      {
        companyId: empresa.id,
        actorType: "SYSTEM",
        actorLabel: ACTOR_LABEL_BACKOFFICE,
        action: "RELATORIO_FISCALIZACAO_EMITIDO",
        detail:
          `Relatório de verificação ${codigo} emitido (período ${periodo.inicioDia} a ${periodo.fimDia}, ` +
          `${snapshot.totais.casos} caso(s), solicitante: ${solicitanteTipo === "EMPRESA" ? "a própria empresa" : "órgão fiscalizador"}). Só metadados.`,
      },
      tx,
    );
    return r;
  });

  return {
    id: registro.id,
    codigo,
    emitidoEm: agora,
    totalCasos: snapshot.totais.casos,
    conteudoHash,
    pdfHash,
    csvHash,
    urlVerificacao: urlVerificacaoDe(urlBase, codigo),
  };
}

export async function revogarRelatorio(input: {
  id: string;
  motivo: string;
  // Se informado, a revogação só vale para relatório desta empresa.
  companyId: string; // obrigatório: escopo por empresa (anti-IDOR)
  agora?: Date;
}): Promise<{ id: string; codigo: string; revogadoEm: Date }> {
  const motivo = (typeof input.motivo === "string" ? input.motivo : "").trim();
  if (!motivo)
    throw new ErroRelatorio(
      "MOTIVO_OBRIGATORIO",
      "Informe o motivo da revogação.",
    );
  if (motivo.length > MAX_TEXTO)
    throw new ErroRelatorio(
      "DADOS_INVALIDOS",
      `O motivo é longo demais (máx. ${MAX_TEXTO} caracteres).`,
    );
  const agora = input.agora ?? new Date();
  const r = await prisma.relatorioFiscalizacao.findFirst({
    where: { id: input.id, companyId: input.companyId },
    select: { id: true, codigo: true, companyId: true, revogadoEm: true },
  });
  if (!r)
    throw new ErroRelatorio(
      "RELATORIO_NAO_ENCONTRADO",
      "Relatório não encontrado.",
    );
  if (r.revogadoEm)
    throw new ErroRelatorio("JA_REVOGADO", "Este relatório já foi revogado.");
  await prisma.$transaction(async (tx) => {
    await tx.relatorioFiscalizacao.update({
      where: { id: r.id },
      data: { revogadoEm: agora, revogadoMotivo: motivo },
      select: { id: true },
    });
    await recordAudit(
      {
        companyId: r.companyId,
        actorType: "SYSTEM",
        actorLabel: ACTOR_LABEL_BACKOFFICE,
        action: "RELATORIO_FISCALIZACAO_REVOGADO",
        detail: `Relatório de verificação ${r.codigo} revogado. Motivo: ${motivo}`,
      },
      tx,
    );
  });
  return { id: r.id, codigo: r.codigo, revogadoEm: agora };
}

// DTO da página pública /verificar: só o que pode ser público. Sem
// solicitante/destinatário, sem bytes, sem snapshot.
export type VerificacaoPublica = {
  codigo: string;
  empresaNome: string;
  empresaCnpj: string | null;
  periodoInicioDia: string;
  periodoFimDia: string;
  emitidoEm: Date;
  emitidoPor: { nome: string; cnpj: string };
  solicitanteTipo: SolicitanteTipo;
  totalCasos: number;
  conteudoHash: string;
  pdfHash: string;
  csvHash: string;
  revogadoEm: Date | null;
};

export async function buscarPorCodigoPublico(
  codigoInformado: string,
): Promise<VerificacaoPublica | null> {
  const codigo = normalizarCodigo(codigoInformado);
  if (!codigo) return null;
  const r = await prisma.relatorioFiscalizacao.findUnique({
    where: { codigo },
    select: {
      codigo: true,
      periodoInicio: true,
      periodoFim: true,
      emitidoEm: true,
      solicitanteTipo: true,
      totalCasos: true,
      conteudoHash: true,
      pdfHash: true,
      csvHash: true,
      revogadoEm: true,
      company: { select: { name: true, cnpj: true } },
    },
  });
  if (!r) return null;
  return {
    codigo: r.codigo,
    empresaNome: r.company.name,
    empresaCnpj: r.company.cnpj,
    periodoInicioDia: diaISO(r.periodoInicio),
    periodoFimDia: diaISO(r.periodoFim),
    emitidoEm: r.emitidoEm,
    emitidoPor: { nome: BRAND.legalName, cnpj: BRAND.legalCnpj },
    solicitanteTipo: r.solicitanteTipo as SolicitanteTipo,
    totalCasos: r.totalCasos,
    conteudoHash: r.conteudoHash,
    pdfHash: r.pdfHash,
    csvHash: r.csvHash,
    revogadoEm: r.revogadoEm,
  };
}

// Linha da listagem (painel/backoffice): metadados da emissão, sem bytes.
export type EmissaoResumo = {
  id: string;
  codigo: string;
  emitidoEm: Date;
  periodoInicioDia: string;
  periodoFimDia: string;
  solicitanteTipo: SolicitanteTipo;
  solicitante: string;
  destinatario: string;
  termosVersao: string | null;
  totalCasos: number;
  conteudoHash: string;
  pdfHash: string;
  csvHash: string;
  revogadoEm: Date | null;
  revogadoMotivo: string | null;
};

export async function listarEmissoesDaEmpresa(
  companyId: string,
): Promise<EmissaoResumo[]> {
  const linhas = await prisma.relatorioFiscalizacao.findMany({
    where: { companyId },
    orderBy: { emitidoEm: "desc" },
    select: {
      id: true,
      codigo: true,
      emitidoEm: true,
      periodoInicio: true,
      periodoFim: true,
      solicitanteTipo: true,
      solicitante: true,
      destinatario: true,
      termosVersao: true,
      totalCasos: true,
      conteudoHash: true,
      pdfHash: true,
      csvHash: true,
      revogadoEm: true,
      revogadoMotivo: true,
    },
  });
  return linhas.map((r) => ({
    id: r.id,
    codigo: r.codigo,
    emitidoEm: r.emitidoEm,
    periodoInicioDia: diaISO(r.periodoInicio),
    periodoFimDia: diaISO(r.periodoFim),
    solicitanteTipo: r.solicitanteTipo as SolicitanteTipo,
    solicitante: r.solicitante,
    destinatario: r.destinatario,
    termosVersao: r.termosVersao,
    totalCasos: r.totalCasos,
    conteudoHash: r.conteudoHash,
    pdfHash: r.pdfHash,
    csvHash: r.csvHash,
    revogadoEm: r.revogadoEm,
    revogadoMotivo: r.revogadoMotivo,
  }));
}

export type FormatoArquivo = "pdf" | "csv";
export type ArquivoRelatorio = {
  bytes: Uint8Array;
  nomeArquivo: string; // relatorio-verificacao-<codigo>.<pdf|csv>
  contentType: string;
  hash: string; // sha256 dos bytes (pdfHash/csvHash)
  codigo: string;
  companyId: string;
  revogadoEm: Date | null;
  // Período coberto pelo documento — metadado, não conteúdo. Quem baixa
  // precisa ser conferido contra ele: um titular que chegou por reivindicação
  // de conta não pode baixar emissão que alcança datas anteriores à
  // transferência (cláusula 4.4).
  periodoInicio: Date;
  periodoFim: Date;
};

// Bytes gravados na emissão (o artefato exato). `companyId` é OBRIGATÓRIO
// (painel: o da sessão; backoffice: o da URL) — sem escopo por empresa não
// há leitura, para que uma omissão futura não vire IDOR. null se não
// existir/pertencer a outra empresa/formato inválido.
export async function obterArquivo(
  id: string,
  formato: FormatoArquivo,
  opcoes: { companyId: string },
): Promise<ArquivoRelatorio | null> {
  if (formato !== "pdf" && formato !== "csv") return null;
  if (!opcoes.companyId) return null;
  const r = await prisma.relatorioFiscalizacao.findFirst({
    where: { id, companyId: opcoes.companyId },
    select: {
      codigo: true,
      companyId: true,
      revogadoEm: true,
      pdfHash: true,
      csvHash: true,
      periodoInicio: true,
      periodoFim: true,
      pdf: formato === "pdf",
      csv: formato === "csv",
    },
  });
  if (!r) return null;
  const bytes = formato === "pdf" ? r.pdf : r.csv;
  return {
    bytes: new Uint8Array(bytes),
    nomeArquivo: `relatorio-verificacao-${r.codigo}.${formato}`,
    contentType:
      formato === "pdf" ? "application/pdf" : "text/csv; charset=utf-8",
    hash: formato === "pdf" ? r.pdfHash : r.csvHash,
    codigo: r.codigo,
    companyId: r.companyId,
    revogadoEm: r.revogadoEm,
    periodoInicio: r.periodoInicio,
    periodoFim: r.periodoFim,
  };
}
