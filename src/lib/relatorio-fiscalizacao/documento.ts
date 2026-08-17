// Modelo intermediário NEUTRO do relatório — a única entrada dos dois
// renderizadores (pdf.ts e csv.ts). Recebe o snapshot já validado pela
// guarda e um cabeçalho com os campos rotulados que NÃO passam pelo snapshot
// (nome/CNPJ da empresa, solicitante, destinatário). Aqui também moram os
// textos fixos: base legal, "o que este relatório NÃO contém", método de
// anonimização e como verificar a autenticidade. Tudo em pt-BR.
import { BRAND } from "@/lib/brand";
import {
  CATEGORIES,
  STATUSES,
  categoryLabel,
  statusLabel,
} from "@/lib/constants";
import { diaBR, instanteBR } from "./datas";
import type { Snapshot } from "./selecao";

export type SolicitanteTipo = "ORGAO_FISCALIZADOR" | "EMPRESA";

export const SOLICITANTE_TIPO_LABEL: Record<SolicitanteTipo, string> = {
  ORGAO_FISCALIZADOR: "Órgão fiscalizador / auditoria fiscal do trabalho",
  EMPRESA: "A própria empresa contratante",
};

export const TITULO_RELATORIO =
  "Relatório de verificação do canal de denúncias";

// Gravado em RelatorioFiscalizacao.baseLegal e impresso no documento.
export const BASE_LEGAL =
  "Termo de Adesão, cláusula 8 (autorização prévia e expressa da contratante " +
  "para a disponibilização de relatórios eletrônicos de verificação, contendo " +
  "única e exclusivamente metadados e indicadores estatísticos); Lei nº 13.709/2018 " +
  '(LGPD), art. 7º, incisos II e VI, e art. 11, inciso II, alínea "a" ' +
  "(cumprimento de obrigação legal ou regulatória e exercício regular de direitos).";

// Código gravado em RelatorioFiscalizacao.autorizacao — formato do registro,
// sem número de versão: a cláusula 8 existe desde a v1 do Termo. Emissões
// anteriores a 17/08/2026 gravaram "TERMO_V9", quando a cláusula estava na v9.
// (documentado no schema), não uma referência à versão vigente do Termo: as
// emissões antigas continuam legíveis depois da renumeração para v1.
export const AUTORIZACAO_TERMO = "TERMO_CLAUSULA_8";

const NAO_CONTEM: string[] = [
  "o teor das denúncias (relato, local, testemunhas, evidências);",
  "mensagens trocadas entre denunciante e equipe, notas internas ou anexos (nem os nomes dos arquivos);",
  "a identidade, a relação com a empresa ou qualquer dado pessoal do denunciante;",
  "os protocolos reais de acompanhamento (só o código anonimizado, irreversível);",
  "nomes, e-mails ou setores dos avaliadores da empresa;",
  "endereço IP, navegador ou localização de quem quer que seja (a plataforma não os registra).",
];

const METODO_ANONIMIZACAO: string[] = [
  "Cada caso é identificado por um código derivado do protocolo real por HMAC-SHA256 com chave exclusiva da plataforma, " +
    "truncado a 40 bits e formatado como AAAA-BBBB-CC. O código é estável: o mesmo caso recebe o mesmo código em qualquer " +
    "relatório futuro, o que permite cruzar emissões. É irreversível: sem a chave, não há como obter o protocolo a partir dele, " +
    "e a plataforma não a fornece a terceiros.",
  "As datas por caso são informadas apenas por dia (horário de Brasília), e os tempos de resposta e de encerramento em horas ou dias " +
    "inteiros, para reduzir a possibilidade de reidentificação por horário. O tempo de primeira resposta vai da abertura até a primeira " +
    "mensagem da equipe ao denunciante; o encerramento é a primeira mudança de status para Concluída ou Arquivada registrada na trilha " +
    "de auditoria da plataforma.",
  "O relatório abrange 100% dos casos abertos no período, sem qualquer filtro — inclusive casos que, por triagem de conflito de " +
    "interesses, não são visíveis a avaliadores específicos da empresa.",
];

function comoVerificar(
  urlVerificacao: string,
  urlBaseVerificar: string,
): string[] {
  return [
    `Acesse ${urlVerificacao} (ou ${urlBaseVerificar} e digite o código de verificação). A página, pública e sem cadastro, ` +
      "confirma se o código existe, mostra empresa, período, data de emissão, total de casos e os três resumos criptográficos: " +
      "SHA-256 do conteúdo (impresso no rodapé deste documento), SHA-256 do arquivo PDF e SHA-256 do arquivo CSV.",
    "Para conferir que ESTE arquivo é o original, calcule o SHA-256 do arquivo recebido (no próprio navegador, na página de " +
      "verificação, ou com um utilitário como `shasum -a 256`) e compare com o valor exibido. Qualquer alteração de um único byte " +
      "produz um resumo diferente. Se a emissão tiver sido revogada, a página informa a data da revogação.",
    `Emitido por ${BRAND.legalName}, CNPJ ${BRAND.legalCnpj}, operadora da plataforma ${BRAND.name}, a pedido do solicitante ` +
      "identificado no cabeçalho, com base na autorização registrada no Termo de Adesão aceito pela empresa.",
  ];
}

export type Tabela = { titulo?: string; colunas: string[]; linhas: string[][] };
export type Secao = {
  titulo: string;
  paragrafos: string[];
  itens?: string[];
  tabelas?: Tabela[];
};

export type Documento = {
  titulo: string;
  subtitulo: string;
  codigo: string;
  conteudoHash: string;
  urlVerificacao: string;
  emitidoEm: string; // "dd/mm/aaaa hh:mm (horário de Brasília)"
  emitidoPor: { nome: string; cnpj: string };
  // Pares rótulo/valor do cabeçalho — únicos campos com texto vindo de fora
  // do vocabulário do snapshot (empresa, solicitante, destinatário).
  identificacao: { rotulo: string; valor: string }[];
  secoes: Secao[];
};

export type Cabecalho = {
  empresaNome: string;
  empresaCnpj: string | null;
  codigo: string;
  conteudoHash: string;
  emitidoEm: Date;
  solicitanteTipo: SolicitanteTipo;
  solicitante: string;
  destinatario: string;
  urlBase: string; // ex.: https://farolseguro.com.br (sem barra final)
};

const SITUACAO_LABEL: Record<Snapshot["empresa"]["situacaoConta"], string> = {
  ACTIVE: "conta ativa",
  TRIAL: "conta em período de avaliação",
  PAST_DUE: "conta com pagamento pendente (canal público segue no ar)",
  SUSPENDED: "painel suspenso por cobrança (canal público segue no ar)",
  CANCELED: "conta cancelada",
};

function n(v: number | null, sufixo: string): string {
  return v === null ? "—" : `${String(v).replace(".", ",")} ${sufixo}`;
}

function pct(parte: number, total: number): string {
  return total > 0 ? `${Math.round((parte / total) * 100)}%` : "—";
}

export function urlVerificacaoDe(urlBase: string, codigo: string): string {
  return `${urlBase.replace(/\/+$/, "")}/verificar/${codigo}`;
}

export function montarDocumento(snapshot: Snapshot, cab: Cabecalho): Documento {
  const urlBase = cab.urlBase.replace(/\/+$/, "");
  const urlVerificacao = urlVerificacaoDe(urlBase, cab.codigo);
  const t = snapshot.totais;
  const periodoTexto = `${diaBR(snapshot.periodo.inicio)} a ${diaBR(snapshot.periodo.fim)}`;
  const emitidoEm = `${instanteBR(cab.emitidoEm)} (horário de Brasília)`;

  const identificacao = [
    { rotulo: "Empresa (contratante)", valor: cab.empresaNome },
    { rotulo: "CNPJ", valor: cab.empresaCnpj ?? "não informado" },
    { rotulo: "Período coberto", valor: periodoTexto },
    { rotulo: "Emitido em", valor: emitidoEm },
    {
      rotulo: "Emitido por (operadora)",
      valor: `${BRAND.legalName} — CNPJ ${BRAND.legalCnpj}`,
    },
    {
      rotulo: "Solicitante",
      valor: `${SOLICITANTE_TIPO_LABEL[cab.solicitanteTipo]}: ${cab.solicitante}`,
    },
    { rotulo: "Destinatário", valor: cab.destinatario },
    {
      rotulo: "Autorização",
      valor:
        `Termo de Adesão ${snapshot.empresa.termosVersao ?? "—"}, cláusula 8` +
        (snapshot.empresa.termosAceitosEm
          ? ` (aceito em ${instanteBR(new Date(snapshot.empresa.termosAceitosEm))})`
          : ""),
    },
    { rotulo: "Código de verificação", valor: cab.codigo },
    { rotulo: "SHA-256 do conteúdo", valor: cab.conteudoHash },
  ];

  const canais: Tabela = {
    colunas: ["Endereço público do canal", "No ar desde"],
    linhas: snapshot.canais.map((c) => [
      `${urlBase}/c/${c.slug}`,
      diaBR(c.criadoEm.slice(0, 10)),
    ]),
  };

  const secoes: Secao[] = [
    {
      titulo: "1. Base legal e finalidade",
      paragrafos: [
        "Este relatório atesta a existência e o funcionamento do canal de denúncias da empresa identificada acima, " +
          "hospedado na plataforma " +
          BRAND.name +
          ", e apresenta indicadores estatísticos do período coberto. " +
          "Destina-se à auditoria fiscal do trabalho, a órgãos reguladores ou à própria contratante (Lei nº 14.457/2022; NR-1).",
        "Base legal: " + BASE_LEGAL,
        "A plataforma atua como operadora de dados; a empresa contratante é a controladora. O relatório contém exclusivamente " +
          'metadados e contadores — ver a seção "O que este relatório NÃO contém".',
      ],
    },
    {
      titulo: "2. Existência e funcionamento do canal",
      paragrafos: [
        `Situação da conta na plataforma em ${instanteBR(cab.emitidoEm)}: ${SITUACAO_LABEL[snapshot.empresa.situacaoConta]}. ` +
          `Conta criada em ${diaBR(snapshot.empresa.criadaEm.slice(0, 10))}. ` +
          `Avaliadores com acesso ao painel: ${snapshot.empresa.avaliadores}. ` +
          `Termo de Adesão aceito: ${snapshot.empresa.termosVersao ?? "—"}` +
          (snapshot.empresa.termosAceitosEm
            ? ` em ${diaBR(snapshot.empresa.termosAceitosEm.slice(0, 10))}.`
            : "."),
        snapshot.canais.length > 1
          ? `A empresa mantém ${snapshot.canais.length} canais públicos (unidades), listados abaixo. O canal do denunciante nunca é bloqueado pela plataforma, mesmo com pendências comerciais.`
          : "O canal público está listado abaixo. O canal do denunciante nunca é bloqueado pela plataforma, mesmo com pendências comerciais.",
      ],
      tabelas: [canais],
    },
    {
      titulo: "3. Indicadores do período",
      paragrafos: [
        `Casos abertos no período: ${t.casos} (${t.anonimos} anônimos, ${t.identificados} com identificação voluntária). ` +
          `Casos com resposta da equipe ao denunciante: ${t.comResposta} (${pct(t.comResposta, t.casos)}), ` +
          `dos quais ${t.respondidosEm7Dias} respondidos em até 7 dias (${pct(t.respondidosEm7Dias, t.casos)} do total). ` +
          `Encerrados dentro do período: ${t.encerradosNoPeriodo}. Em aberto ao fim do período: ${t.abertosNoFimDoPeriodo}.`,
        `Tempo de primeira resposta (${t.primeiraResposta.n} caso(s) com resposta): média ${n(t.primeiraResposta.mediaHoras, "h")}, ` +
          `mediana ${n(t.primeiraResposta.medianaHoras, "h")}. ` +
          `Tempo até o encerramento (${t.encerramento.n} caso(s) encerrados): média ${n(t.encerramento.mediaDias, "dias")}, ` +
          `mediana ${n(t.encerramento.medianaDias, "dias")}.`,
      ],
      tabelas: [
        {
          titulo: "Por status atual",
          colunas: ["Status", "Casos"],
          linhas: STATUSES.map((s) => [
            s.label,
            String(t.porStatus[s.value] ?? 0),
          ]),
        },
        {
          titulo: "Por categoria",
          colunas: ["Categoria", "Casos"],
          linhas: CATEGORIES.map((c) => [
            c.label,
            String(t.porCategoria[c.value] ?? 0),
          ]),
        },
        ...(snapshot.canais.length > 1
          ? [
              {
                titulo: "Por unidade (canal)",
                colunas: ["Unidade", "Casos"],
                linhas: Object.entries(t.porUnidade).map(([slug, qtd]) => [
                  `${urlBase}/c/${slug}`,
                  String(qtd),
                ]),
              },
            ]
          : []),
      ],
    },
    {
      titulo: "4. Casos abertos no período",
      paragrafos:
        snapshot.casos.length === 0
          ? ["Nenhum caso foi aberto no período coberto."]
          : [
              "Um caso por linha, identificado pelo código anonimizado (ver método na seção 6). Datas por dia; " +
                "1ª resposta em horas; encerramento em dias desde a abertura.",
            ],
      tabelas:
        snapshot.casos.length === 0
          ? []
          : [
              {
                colunas: [
                  "Código",
                  "Categoria",
                  "Status atual",
                  "Abertura",
                  "1ª resposta",
                  "Encerramento",
                  "Msgs denunciante",
                  "Msgs equipe",
                  "Anexos",
                  ...(snapshot.canais.length > 1 ? ["Unidade"] : []),
                ],
                linhas: snapshot.casos.map((c) => [
                  c.codigo,
                  categoryLabel(c.categoria),
                  statusLabel(c.statusAtual),
                  diaBR(c.aberturaDia),
                  c.primeiraRespostaHoras === null
                    ? "—"
                    : `${c.primeiraRespostaHoras} h`,
                  c.encerramentoDia === null
                    ? "—"
                    : `${diaBR(c.encerramentoDia)} (${c.encerramentoDias} d, ${statusLabel(c.encerradoComo ?? "")})`,
                  String(c.mensagensDenunciante),
                  String(c.mensagensEquipe),
                  String(c.anexos),
                  ...(snapshot.canais.length > 1 ? [c.unidade ?? "—"] : []),
                ]),
              },
            ],
    },
    {
      titulo: "5. O que este relatório NÃO contém",
      paragrafos: [
        "Por construção do código que o gera (seleção restrita a metadados, verificação automática de vocabulário e testes " +
          "de vazamento), este relatório não contém, em nenhuma parte:",
      ],
      itens: NAO_CONTEM,
    },
    {
      titulo: "6. Método de anonimização e cálculo",
      paragrafos: METODO_ANONIMIZACAO,
    },
    {
      titulo: "7. Como verificar a autenticidade",
      paragrafos: comoVerificar(urlVerificacao, `${urlBase}/verificar`),
    },
  ];

  return {
    titulo: TITULO_RELATORIO,
    subtitulo: `${cab.empresaNome} — período ${periodoTexto}`,
    codigo: cab.codigo,
    conteudoHash: cab.conteudoHash,
    urlVerificacao,
    emitidoEm,
    emitidoPor: { nome: BRAND.legalName, cnpj: BRAND.legalCnpj },
    identificacao,
    secoes,
  };
}
