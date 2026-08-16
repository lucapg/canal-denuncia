// Guarda de runtime (camada 3 do bloqueio estrutural — plano §3): valida a
// FORMA do snapshot antes de ele virar documento/PDF/CSV. Fail-closed: só
// passam chaves conhecidas e folhas number/boolean/null; strings apenas onde
// a chave prevê um vocabulário fechado (enum, data, código anonimizado,
// slug, versão de termo). Qualquer outra string — em qualquer profundidade
// — lança ErroConteudoNaoPermitido e a emissão aborta. Cobre um bug futuro
// em snapshot.ts (ex.: alguém acrescenta um campo de texto).
//
// Nome da empresa, solicitante e destinatário NÃO passam por aqui: entram
// depois, em documento.ts, em campos rotulados do cabeçalho.
import { CATEGORY_VALUES, STATUS_VALUES } from "@/lib/constants";
import { REGEX_CODIGO_ANONIMIZADO } from "./anonimizacao";
import { ErroConteudoNaoPermitido } from "./erros";
import { SITUACAO_CONTA_VALUES, type Snapshot } from "./selecao";

export { ErroConteudoNaoPermitido };

const REGEX_DIA = /^\d{4}-\d{2}-\d{2}$/;
const REGEX_INSTANTE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
const REGEX_SLUG = /^[a-z0-9-]{1,80}$/;
const REGEX_VERSAO_TERMO = /^v\d{1,3}$/;

const CATEGORIAS = new Set<string>(CATEGORY_VALUES);
const STATUS = new Set<string>(STATUS_VALUES);
const SITUACOES = new Set<string>(SITUACAO_CONTA_VALUES);
const ENCERRADO_COMO = new Set<string>(["CONCLUIDA", "ARQUIVADA"]);

// Regra por chave: que string aquela chave aceita. Chave ausente daqui com
// valor string => erro.
type RegraString = (v: string) => boolean;
const STRINGS_POR_CHAVE: Record<string, RegraString> = {
  codigo: (v) => REGEX_CODIGO_ANONIMIZADO.test(v),
  categoria: (v) => CATEGORIAS.has(v),
  statusAtual: (v) => STATUS.has(v),
  encerradoComo: (v) => ENCERRADO_COMO.has(v),
  situacaoConta: (v) => SITUACOES.has(v),
  unidade: (v) => REGEX_SLUG.test(v),
  slug: (v) => REGEX_SLUG.test(v),
  termosVersao: (v) => REGEX_VERSAO_TERMO.test(v),
  aberturaDia: (v) => REGEX_DIA.test(v),
  encerramentoDia: (v) => REGEX_DIA.test(v),
  inicio: (v) => REGEX_DIA.test(v),
  fim: (v) => REGEX_DIA.test(v),
  geradoEm: (v) => REGEX_INSTANTE.test(v),
  termosAceitosEm: (v) => REGEX_INSTANTE.test(v),
  criadaEm: (v) => REGEX_INSTANTE.test(v),
  criadoEm: (v) => REGEX_INSTANTE.test(v),
};

// Chaves de objeto aceitas (além das acima). Objetos-dicionário (porStatus,
// porCategoria, porUnidade) têm as PRÓPRIAS chaves validadas por vocabulário.
const CHAVES_OBJETO = new Set<string>([
  "versao",
  "periodo",
  "empresa",
  "avaliadores",
  "canais",
  "casos",
  "totais",
  "anonimo",
  "primeiraRespostaHoras",
  "encerramentoDias",
  "abertoNoFimDoPeriodo",
  "mensagensDenunciante",
  "mensagensEquipe",
  "anexos",
  "transicoesDeStatus",
  "anonimos",
  "identificados",
  "porStatus",
  "porCategoria",
  "porUnidade",
  "abertosNoFimDoPeriodo",
  "encerradosNoPeriodo",
  "comResposta",
  "respondidosEm7Dias",
  "primeiraResposta",
  "encerramento",
  "n",
  "mediaHoras",
  "medianaHoras",
  "mediaDias",
  "medianaDias",
]);

const CHAVES_DICIONARIO: Record<string, (k: string) => boolean> = {
  porStatus: (k) => STATUS.has(k),
  porCategoria: (k) => CATEGORIAS.has(k),
  porUnidade: (k) => REGEX_SLUG.test(k),
};

const PROFUNDIDADE_MAX = 8;

function falhar(caminho: string, motivo: string): never {
  throw new ErroConteudoNaoPermitido(caminho, motivo);
}

function percorrer(valor: unknown, caminho: string, chave: string, nivel: number): void {
  if (nivel > PROFUNDIDADE_MAX) falhar(caminho, "profundidade excessiva");
  if (valor === null || typeof valor === "boolean") return;
  if (typeof valor === "number") {
    if (!Number.isFinite(valor)) falhar(caminho, "número não finito");
    return;
  }
  if (typeof valor === "string") {
    const regra = STRINGS_POR_CHAVE[chave];
    if (!regra) falhar(caminho, "string em chave que não admite texto");
    if (!regra(valor)) falhar(caminho, "string fora do vocabulário da chave");
    if (valor.length > 80) falhar(caminho, "string longa demais");
    return;
  }
  if (Array.isArray(valor)) {
    valor.forEach((item, i) => percorrer(item, `${caminho}[${i}]`, chave, nivel + 1));
    return;
  }
  if (typeof valor === "object") {
    if (Object.getPrototypeOf(valor) !== Object.prototype && Object.getPrototypeOf(valor) !== null) {
      falhar(caminho, "objeto de classe não permitida");
    }
    const validaChave = CHAVES_DICIONARIO[chave];
    for (const [k, v] of Object.entries(valor as Record<string, unknown>)) {
      const sub = caminho ? `${caminho}.${k}` : k;
      if (validaChave) {
        if (!validaChave(k)) falhar(sub, "chave de dicionário fora do vocabulário");
        percorrer(v, sub, "__contagem__", nivel + 1);
        continue;
      }
      if (!CHAVES_OBJETO.has(k) && !(k in STRINGS_POR_CHAVE)) {
        falhar(sub, "chave desconhecida");
      }
      percorrer(v, sub, k, nivel + 1);
    }
    return;
  }
  falhar(caminho, `tipo não permitido (${typeof valor})`);
}

// Lança ErroConteudoNaoPermitido se qualquer folha/chave fugir do
// vocabulário. Devolve o próprio snapshot (tipado) para encadear.
export function assertSomenteMetadados(x: unknown): Snapshot {
  if (x === null || typeof x !== "object" || Array.isArray(x)) {
    falhar("", "snapshot não é objeto");
  }
  percorrer(x, "", "", 0);
  return x as Snapshot;
}
