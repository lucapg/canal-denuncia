// Whitelist de leitura do relatório à fiscalização (camada 1 do bloqueio
// estrutural de texto livre — docs/relatorio-fiscalizacao-plano.md §3).
//
// TODA consulta do módulo passa por estas constantes: sem `select` explícito
// o Prisma devolveria a linha inteira, inclusive os campos cifrados. As
// asserções de tipo no fim do arquivo fazem `tsc`/`next build` FALHAREM se
// alguém acrescentar um campo proibido a qualquer seleção (canário de
// compilação — teste T5 do plano). Nada aqui é texto livre: só enums,
// datas, contadores, ids de junção e o protocolo (que vira código anonimizado
// em anonimizacao.ts e nunca chega ao snapshot).
import type { Prisma } from "@prisma/client";
import { CATEGORY_VALUES, STATUS_VALUES } from "@/lib/constants";

// Campos que NUNCA podem entrar numa seleção deste módulo. A lista é
// deliberadamente ampla (inclui nomes de pessoas/empresas e e-mails, que não
// são cifrados mas são dados pessoais): o cabeçalho do documento recebe o
// nome da empresa por outro caminho, rotulado, em emissao.ts.
export type Proibidos =
  | "descriptionEnc"
  | "locationEnc"
  | "witnessesEnc"
  | "evidenceEnc"
  | "identityEnc"
  | "screeningInfoEnc"
  // A tabela de eventos da triagem (ScreeningEvent) carrega o mesmo conteúdo
  // do campo cifrado acima, uma linha por evento: a RELAÇÃO inteira é
  // proibida, e payloadEnc em dobro (defesa em profundidade).
  | "screeningEvents"
  | "payloadEnc"
  | "screeningBlockedIds"
  | "accessPasswordHash"
  | "incidentDate"
  | "reporterRelation"
  | "bodyEnc"
  | "filename"
  | "mime"
  | "email"
  | "name"
  | "sector"
  | "passwordHash"
  | "logoData"
  | "notes"
  | "authorId"
  | "actorId"
  | "actorLabel"
  | "billingEmail"
  | "billingPhone"
  | "token"
  | "asaasCustomerId"
  | "asaasSubscriptionId"
  | "asaasCheckoutIdempotencyKey"
  | "asaasLastPaymentId";

// Percorre o objeto de seleção em profundidade (select/where/orderBy
// aninhados) e resolve para `true` só se nenhuma chave proibida aparecer.
type ChavesProfundas<T> = T extends object
  ? { [K in keyof T]-?: K | ChavesProfundas<T[K]> }[keyof T]
  : never;
export type SemProibidos<T> =
  Extract<ChavesProfundas<T>, Proibidos> extends never ? true : never;

// Mensagens do caso: só quem enviou (REPORTER | ADMIN) e quando. Sem bodyEnc,
// sem authorId.
export const SELECAO_MENSAGEM = {
  sender: true,
  createdAt: true,
} satisfies Prisma.MessageSelect;

// Anexos: só data e tamanho (contagem/volume). Sem filename, sem mime.
export const SELECAO_ANEXO = {
  createdAt: true,
  size: true,
} satisfies Prisma.AttachmentSelect;

// Transições de status na trilha: `detail` é a ÚNICA leitura de texto do
// módulo e só é interpretada em transicoes.ts (rótulo -> código de status).
export const SELECAO_TRANSICAO = {
  createdAt: true,
  detail: true,
} satisfies Prisma.AuditLogSelect;
const FILTRO_TRANSICAO = {
  action: "STATUS_CHANGED",
} satisfies Prisma.AuditLogWhereInput;

// Caso: metadados + relações já restritas. `protocol` sai daqui só para o
// HMAC; `channelId` só para agrupar por unidade (vira slug no snapshot).
export const SELECAO_CASO = {
  protocol: true,
  category: true,
  status: true,
  channelId: true,
  isAnonymous: true,
  createdAt: true,
  messages: { select: SELECAO_MENSAGEM, orderBy: { createdAt: "asc" } },
  attachments: { select: SELECAO_ANEXO },
  audits: {
    where: FILTRO_TRANSICAO,
    select: SELECAO_TRANSICAO,
    orderBy: { createdAt: "asc" },
  },
} satisfies Prisma.ReportSelect;

// Empresa (existência/funcionamento): situação da conta, termo e contagens.
// Sem name/cnpj — o cabeçalho do documento recebe esses dois por seleção
// própria e rotulada em emissao.ts (SELECAO_CABECALHO), fora do snapshot.
export const SELECAO_EMPRESA = {
  status: true,
  termsVersion: true,
  termsAcceptedAt: true,
  createdAt: true,
  _count: { select: { admins: true } },
} satisfies Prisma.CompanySelect;

// Canal (unidade): slug público (compõe a URL /c/<slug>) e desde quando
// existe. Sem name.
export const SELECAO_CANAL = {
  id: true,
  slug: true,
  createdAt: true,
} satisfies Prisma.ChannelSelect;

// ---- Canário de compilação ----------------------------------------------
// Se qualquer chave de `Proibidos` entrar numa das seleções acima (ex.:
// `descriptionEnc: true` em SELECAO_CASO), o tipo vira `never` e a
// atribuição `= true` deixa de compilar: `tsc --noEmit` e `next build`
// falham. Não remova.
const _okMensagem: SemProibidos<typeof SELECAO_MENSAGEM> = true;
const _okAnexo: SemProibidos<typeof SELECAO_ANEXO> = true;
const _okTransicao: SemProibidos<typeof SELECAO_TRANSICAO> = true;
const _okCaso: SemProibidos<typeof SELECAO_CASO> = true;
const _okEmpresa: SemProibidos<typeof SELECAO_EMPRESA> = true;
const _okCanal: SemProibidos<typeof SELECAO_CANAL> = true;
void [_okMensagem, _okAnexo, _okTransicao, _okCaso, _okEmpresa, _okCanal];

// ---- Tipos de saída (nenhum campo de texto livre) ------------------------
// Strings só em enums conferidos, códigos anonimizados, slugs e datas.

export type Categoria = (typeof CATEGORY_VALUES)[number];
export type Status = (typeof STATUS_VALUES)[number];
export type StatusEncerrado = Extract<Status, "CONCLUIDA" | "ARQUIVADA">;
// Company.status (ver prisma/schema.prisma).
export const SITUACAO_CONTA_VALUES = [
  "ACTIVE",
  "TRIAL",
  "PAST_DUE",
  "SUSPENDED",
  "CANCELED",
] as const;
export type SituacaoConta = (typeof SITUACAO_CONTA_VALUES)[number];

// Dia no formato ISO "AAAA-MM-DD" (horário de Brasília); instante em ISO 8601.
export type DiaISO = string;
export type InstanteISO = string;
// Código anonimizado do protocolo: "AB12-CD34-EF" (hex maiúsculo).
export type CodigoAnonimizado = string;
// Slug público do canal (^[a-z0-9-]+$).
export type Slug = string;

export type CasoMeta = {
  codigo: CodigoAnonimizado;
  categoria: Categoria;
  statusAtual: Status;
  unidade: Slug | null;
  anonimo: boolean;
  aberturaDia: DiaISO;
  // Horas inteiras entre a abertura e a 1ª mensagem da equipe; null se não houve.
  primeiraRespostaHoras: number | null;
  // 1ª transição para CONCLUIDA/ARQUIVADA na trilha (qualquer momento até a
  // emissão); null se o caso nunca foi encerrado.
  encerramentoDia: DiaISO | null;
  encerramentoDias: number | null;
  encerradoComo: StatusEncerrado | null;
  // Estava em aberto ao fim do período (sem encerramento até periodo.fim)?
  abertoNoFimDoPeriodo: boolean;
  mensagensDenunciante: number;
  mensagensEquipe: number;
  anexos: number;
  transicoesDeStatus: number;
};

export type Snapshot = {
  versao: 1;
  geradoEm: InstanteISO;
  periodo: { inicio: DiaISO; fim: DiaISO };
  empresa: {
    situacaoConta: SituacaoConta;
    termosVersao: string | null; // "v1"
    termosAceitosEm: InstanteISO | null;
    criadaEm: InstanteISO;
    avaliadores: number;
  };
  canais: { slug: Slug; criadoEm: InstanteISO }[];
  casos: CasoMeta[];
  totais: {
    casos: number;
    anonimos: number;
    identificados: number;
    porStatus: Record<Status, number>;
    porCategoria: Record<Categoria, number>;
    porUnidade: Record<Slug, number>;
    abertosNoFimDoPeriodo: number;
    encerradosNoPeriodo: number;
    comResposta: number;
    respondidosEm7Dias: number;
    primeiraResposta: {
      n: number;
      mediaHoras: number | null;
      medianaHoras: number | null;
    };
    encerramento: {
      n: number;
      mediaDias: number | null;
      medianaDias: number | null;
    };
  };
};
