// Estado comercial da conta e checkout por faixa de colaboradores.
//
// Regra de ouro: cobrança só bloqueia o PAINEL da empresa. O canal público do
// denunciante (/c/[slug], envio e acompanhamento) NUNCA passa por estas
// funções — denunciante não pode ser punido por trial vencido da empresa.

import {
  PRICE_TIERS,
  ENTERPRISE_HEADCOUNT,
  ANNUAL_MONTHS_CHARGED,
  type PriceTier,
} from "./plans";
import { fmtData } from "../formato";

export type EmpresaParaCobranca = {
  status: string;
  trialEndsAt: Date | null;
  // Fim da vigência paga registrada pelo backoffice (nulo = sem adesão
  // registrada; contas antigas ACTIVE sem registro nunca são bloqueadas
  // por vencimento — só manualmente via SUSPENDED).
  subscriptionEndsAt: Date | null;
};

// Ciclo de cobrança gravado em Company.billingCycle (SQLite não tem enum no
// Prisma — String validada aqui). Distinto de CicloDaOferta ("mensal"/"anual"),
// que é o rótulo das ofertas no checkout/mailto.
export const CICLOS_DE_COBRANCA = ["MENSAL", "ANUAL"] as const;
export type CicloDeCobranca = (typeof CICLOS_DE_COBRANCA)[number];

export function ehCicloDeCobranca(v: string): v is CicloDeCobranca {
  return (CICLOS_DE_COBRANCA as readonly string[]).includes(v);
}

export function rotuloDoCiclo(ciclo: string | null | undefined): string {
  if (ciclo === "MENSAL") return "mensal";
  if (ciclo === "ANUAL") return "anual";
  return "—";
}

// Carência após o fim da vigência paga (subscriptionEndsAt) antes de bloquear
// o painel: 7 dias. Cobre o intervalo normal entre vencer e o pagamento da
// renovação ser confirmado manualmente (sem gateway, a ativação depende do
// backoffice) sem punir o cliente pontual. Depois disso, o painel bloqueia
// como no trial vencido — e o canal do denunciante segue NUNCA bloqueado.
export const CARENCIA_DIAS = 7;
const DIA_MS = 24 * 60 * 60 * 1000;

// Duração do trial gratuito (dias corridos). Fonte única: o cadastro
// (/comecar) grava trialEndsAt com ela e a página de assinatura desenha a
// barra de progresso do teste sobre o mesmo total.
export const TRIAL_DIAS_TOTAIS = 30;

// Trial vencido: nasceu TRIAL e o prazo (trialEndsAt) já passou.
export function trialExpirado(
  empresa: EmpresaParaCobranca,
  agora: Date = new Date(),
): boolean {
  return (
    empresa.status === "TRIAL" &&
    empresa.trialEndsAt != null &&
    empresa.trialEndsAt.getTime() <= agora.getTime()
  );
}

// Assinatura vencida: há vigência registrada e ela já terminou (independe da
// carência — usada para AVISAR na página de assinatura desde o dia seguinte).
export function assinaturaVencida(
  empresa: EmpresaParaCobranca,
  agora: Date = new Date(),
): boolean {
  return (
    empresa.status !== "TRIAL" &&
    empresa.subscriptionEndsAt != null &&
    empresa.subscriptionEndsAt.getTime() <= agora.getTime()
  );
}

// Painel bloqueado até regularizar: trial vencido, conta suspensa ou
// assinatura vencida há mais de CARENCIA_DIAS. PAST_DUE sem vigência registrada
// mantém acesso (carência manual) e CANCELED sem vigência cai na suspensão só
// quando o backoffice marcar SUSPENDED; com vigência registrada, o vencimento
// + carência bloqueia em qualquer status pago.
export function painelBloqueado(
  empresa: EmpresaParaCobranca,
  agora: Date = new Date(),
): boolean {
  if (trialExpirado(empresa, agora) || empresa.status === "SUSPENDED") {
    return true;
  }
  return (
    assinaturaVencida(empresa, agora) &&
    agora.getTime() - (empresa.subscriptionEndsAt as Date).getTime() >
      CARENCIA_DIAS * DIA_MS
  );
}

// Dias até uma data (arredonda para cima: "vence hoje à noite" = 1). Zero ou
// negativo = já passou. Mesma régua do diasRestantes do backoffice.
export function diasAte(fim: Date, agora: Date = new Date()): number {
  return Math.ceil((fim.getTime() - agora.getTime()) / DIA_MS);
}

export type AssinaturaParaResumo = {
  status: string;
  trialEndsAt: Date | null;
  billingCycle: string | null;
  subscriptionEndsAt: Date | null;
};

function plural(n: number): string {
  return n === 1 ? "" : "s";
}

// Resumo CURTO do estado da assinatura, com o tempo restante quando existe —
// usado no hint do hub de Configurações (e onde mais couber uma linha).
// Ex.: "Trial — 12 dias restantes" · "Anual — válida até 09/07/2027" ·
// "Vencida há 3 dias" · "Ativa — renovação não registrada".
export function resumoAssinatura(
  c: AssinaturaParaResumo,
  agora: Date = new Date(),
): string {
  if (c.status === "TRIAL") {
    if (!c.trialEndsAt) return "Trial";
    const dias = diasAte(c.trialEndsAt, agora);
    return dias > 0
      ? `Trial — ${dias} dia${plural(dias)} restante${plural(dias)}`
      : "Trial vencido";
  }
  if (c.status === "SUSPENDED") return "Conta suspensa";
  if (c.billingCycle && c.subscriptionEndsAt) {
    const ciclo = rotuloDoCiclo(c.billingCycle);
    const cicloCap = ciclo.charAt(0).toUpperCase() + ciclo.slice(1);
    const dias = diasAte(c.subscriptionEndsAt, agora);
    if (dias <= 0) {
      const ha = -dias;
      return ha === 0
        ? `${cicloCap} — venceu hoje`
        : `${cicloCap} — vencida há ${ha} dia${plural(ha)}`;
    }
    return `${cicloCap} — válida até ${fmtData(c.subscriptionEndsAt)}`;
  }
  if (c.status === "PAST_DUE") return "Pagamento pendente";
  if (c.status === "ACTIVE") return "Ativa — renovação não registrada";
  return c.status;
}

// Fim da vigência a partir do início e do ciclo: +1 mês (MENSAL) ou +12 meses
// (ANUAL), no calendário, com clamp no fim do mês (31/01 + 1 mês = 28/02 ou
// 29/02 — nunca transborda para março). Usada pelo backoffice ao registrar
// adesão/renovação.
export function fimDaVigencia(inicio: Date, ciclo: CicloDeCobranca): Date {
  const meses = ciclo === "MENSAL" ? 1 : 12;
  const d = new Date(inicio);
  const dia = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + meses);
  const ultimoDia = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(dia, ultimoDia));
  return d;
}

// Faixa de preço da empresa a partir do headcount gravado (teto da faixa do
// cadastro ou número livre dos cadastros antigos). "ENTERPRISE" (2000+) não
// tem checkout self-service: vai para proposta dedicada. Sem headcount
// (cadastros muito antigos), assume a menor faixa — coerente com o MRR.
export function faixaPorColaboradores(
  n: number | null | undefined,
): PriceTier | "ENTERPRISE" {
  if (n == null) return PRICE_TIERS[0];
  if (n >= ENTERPRISE_HEADCOUNT.value) return "ENTERPRISE";
  return PRICE_TIERS.find((t) => n <= t.upTo) ?? "ENTERPRISE";
}

// Preço anual a partir de QUALQUER mensalidade — a da faixa ou a da condição
// de fundador (paga ANNUAL_MONTHS_CHARGED mensalidades, usa 12). Uma fórmula
// só: precosVigentes chamava a mesma multiplicação por conta própria.
export function precoAnualDoMensal(mensal: number): number {
  return mensal * ANNUAL_MONTHS_CHARGED;
}

// Açúcar para quem já tem a faixa em mãos (checkout, testes de preço público).
export function precoAnualDaFaixa(faixa: PriceTier): number {
  return precoAnualDoMensal(faixa.monthly);
}

// ---------------------------------------------------------------------------
// Condição de fundador
// ---------------------------------------------------------------------------
//
// O Programa Fundador (docs/trafego/programa-fundador.md) troca o preço da
// faixa por uma mensalidade fixa, registrada por escrito na carta-compromisso
// (docs/trafego/carta-fundador.md): 90 dias sem cobrança e, depois, R$ 49/mês
// sem reajuste por 24 meses. Passados os 24, o valor NÃO volta para a tabela —
// só passa a poder ser corrigido pelo IPCA, como qualquer contrato (Cláusula
// 6.1 do Termo). Por isso o preço é um campo da empresa, e não algo derivado
// do headcount: crescer de porte não tira a condição.
//
// Antes destes campos, o R$ 49 era aplicado na mão no painel do Asaas a cada
// mês — o que sobrevive a dois fundadores e falha no terceiro.

export type EmpresaParaPreco = {
  headcount: number | null;
  founderMonthlyPrice: number | null;
  founderPriceUntil: Date | null;
};

// Limites de sanidade do valor gravado pelo backoffice: R$ 1 a R$ 9.999. Não é
// regra de negócio, é rede contra dedo escorregado — um zero a mais numa
// mensalidade de fundador vira cobrança indevida no cartão de um cliente real.
export const PRECO_FUNDADOR_MIN = 1;
export const PRECO_FUNDADOR_MAX = 9999;

export function ehPrecoDeFundadorValido(v: unknown): v is number {
  return (
    typeof v === "number" &&
    Number.isInteger(v) &&
    v >= PRECO_FUNDADOR_MIN &&
    v <= PRECO_FUNDADOR_MAX
  );
}

// O que chega do formulário é string. Aqui fica a única leitura desse campo,
// para o par "regex + validador" ter teste — a action só decide o que fazer
// com null. Aceita apenas dígitos ASCII (o \d sem flag u não casa dígito
// árabe-índico nem fullwidth) e recusa notação científica, decimal, sinal e
// hexadecimal, que Number() aceitaria de bom grado.
export function interpretarPrecoDeFundador(v: unknown): number | null {
  const bruto = typeof v === "string" ? v.trim() : "";
  if (!/^\d{1,5}$/.test(bruto)) return null;
  const n = Number(bruto);
  return ehPrecoDeFundadorValido(n) ? n : null;
}

export function ehCondicaoDeFundador(e: EmpresaParaPreco): boolean {
  return ehPrecoDeFundadorValido(e.founderMonthlyPrice);
}

// Preços que a empresa paga de fato: os de fundador quando existem, senão os
// da faixa. `null` = enterprise (2000+ sem condição de fundador), que não tem
// preço self-service e vai para proposta dedicada — devolver null em vez de um
// sentinela de string deixa o narrowing do TypeScript fazer o trabalho de
// lembrar quem chama de tratar esse caso.
//
// O anual mantém a mecânica de sempre (paga ANNUAL_MONTHS_CHARGED, usa 12),
// inclusive para o fundador.
export function precosVigentes(
  e: EmpresaParaPreco,
): { mensal: number; anual: number } | null {
  const mensal = ehCondicaoDeFundador(e)
    ? (e.founderMonthlyPrice as number)
    : (() => {
        const faixa = faixaPorColaboradores(e.headcount);
        return faixa === "ENTERPRISE" ? null : faixa.monthly;
      })();
  if (mensal == null) return null;
  return { mensal, anual: precoAnualDoMensal(mensal) };
}

// Mensalidade para SOMAR (MRR e relatórios do backoffice): enterprise entra
// pela maior faixa, que é o comportamento histórico de monthlyPriceForHeadcount
// — subestimar é melhor que ignorar a empresa na conta.
export function mensalidadeParaSoma(e: EmpresaParaPreco): number {
  const precos = precosVigentes(e);
  if (precos) return precos.mensal;
  return PRICE_TIERS[PRICE_TIERS.length - 1].monthly;
}

// A proteção contra reajuste acabou: passou de founderPriceUntil. O preço
// segue valendo — isto só habilita o reajuste anual, que é ato manual do
// backoffice. Sem data registrada, nunca vence (nada a cobrar de quem cuida).
export function reajusteDeFundadorLiberado(
  e: EmpresaParaPreco,
  agora: Date = new Date(),
): boolean {
  return (
    ehCondicaoDeFundador(e) &&
    e.founderPriceUntil != null &&
    e.founderPriceUntil.getTime() <= agora.getTime()
  );
}

// Linha curta para o backoffice e para a página de assinatura da empresa.
// Ex.: "Fundador — R$ 49/mês, sem reajuste até 12/09/2028" ·
//      "Fundador — R$ 49/mês, reajuste liberado desde 12/09/2028".
export function resumoCondicaoDeFundador(
  e: EmpresaParaPreco,
  agora: Date = new Date(),
): string | null {
  if (!ehCondicaoDeFundador(e)) return null;
  const preco = `Fundador — R$ ${e.founderMonthlyPrice}/mês`;
  if (!e.founderPriceUntil) return `${preco}, sem prazo de reajuste registrado`;
  return reajusteDeFundadorLiberado(e, agora)
    ? `${preco}, reajuste liberado desde ${fmtData(e.founderPriceUntil)}`
    : `${preco}, sem reajuste até ${fmtData(e.founderPriceUntil)}`;
}

// Rótulo das ofertas mensal/anual no checkout e no mailto comercial. O
// checkout self-service (Asaas) vive em src/lib/billing/asaas.ts + na action da
// página /admin/assinatura — regra de lá: a FAIXA vem sempre do headcount
// (faixaPorColaboradores); o cliente escolhe só o ciclo.
export type CicloDaOferta = "mensal" | "anual";
