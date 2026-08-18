// Cálculos de métricas do backoffice (funções puras, sem Prisma): MRR,
// funil do double opt-in, trials, renovações, churn, evolução de cadastros,
// buckets semanais e histogramas de atividade a partir da trilha de
// auditoria. A página /backoffice consulta o banco (consulta.ts) e delega as
// contas para cá.

import { mensalidadeParaSoma } from "../billing/assinatura";
import {
  monthlyPriceForHeadcount,
  planLabel,
  porteConflitaComHeadcount,
  PRICE_TIERS,
} from "../billing/plans";

export const DAY_MS = 24 * 60 * 60 * 1000;

// Fuso de exibição dos histogramas de acesso: o servidor grava createdAt em
// UTC; os clientes são empresas brasileiras, então o "pico de usuários" só
// faz sentido em horário de Brasília.
const TZ = "America/Sao_Paulo";

// ---------------------------------------------------------------------------
// Churn
// ---------------------------------------------------------------------------

export type ChurnEmpresa = {
  status: string;
  trialEndsAt: Date | null;
};

export type ChurnResultado = {
  perdidas: number; // canceladas/suspensas + trials vencidos sem conversão
  ativas: number;
  base: number; // ativas + perdidas (empresas que chegaram a um desfecho)
  taxa: number | null; // perdidas / base; null sem base
};

// Definição (exibida também na UI): perdida = empresa CANCELED ou SUSPENDED,
// ou trial cujo prazo venceu sem virar pagante (status ainda TRIAL com
// trialEndsAt no passado). A taxa divide as perdidas pelas empresas que já
// chegaram a um desfecho comercial (ativas + perdidas) — trials em andamento
// ficam fora da conta porque ainda não decidiram.
export function churn(
  empresas: ChurnEmpresa[],
  now: Date = new Date(),
): ChurnResultado {
  const vencidoSemConversao = (c: ChurnEmpresa) =>
    c.status === "TRIAL" &&
    c.trialEndsAt != null &&
    c.trialEndsAt.getTime() <= now.getTime();
  const perdidas = empresas.filter(
    (c) =>
      c.status === "CANCELED" ||
      c.status === "SUSPENDED" ||
      vencidoSemConversao(c),
  ).length;
  const ativas = empresas.filter((c) => c.status === "ACTIVE").length;
  const base = ativas + perdidas;
  return { perdidas, ativas, base, taxa: base > 0 ? perdidas / base : null };
}

// ---------------------------------------------------------------------------
// Evolução de cadastros (acumulado por mês)
// ---------------------------------------------------------------------------

const MES_CURTO = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

// Total acumulado de empresas ao fim de cada um dos últimos `meses` meses
// (o mês corrente conta até agora). Cadastros anteriores à janela entram no
// ponto de partida — a curva mostra o total, não só as novas.
export function acumuladoPorMes(
  datas: Date[],
  meses = 12,
  now: Date = new Date(),
): { label: string; value: number }[] {
  const out: { label: string; value: number }[] = [];
  for (let i = meses - 1; i >= 0; i--) {
    const fim = new Date(now.getFullYear(), now.getMonth() - i + 1, 1); // 1º do mês seguinte
    const ref = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const value = datas.filter((d) => d.getTime() < fim.getTime()).length;
    out.push({
      label: `${MES_CURTO[ref.getMonth()]}/${String(ref.getFullYear()).slice(2)}`,
      value,
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Vencimentos: trial e aniversário de contrato
// ---------------------------------------------------------------------------

// Dias restantes do trial (arredonda para cima: "vence hoje à noite" = 1 dia).
// Negativo ou zero = vencido.
export function diasRestantes(fim: Date, now: Date = new Date()): number {
  return Math.ceil((fim.getTime() - now.getTime()) / DAY_MS);
}

// Próximo aniversário do contrato de uma empresa ativa, contado do aceite do
// termo (ou do cadastro, para contas antigas sem aceite registrado). O sistema
// não guarda ciclo de cobrança por empresa — o aniversário é a melhor
// aproximação disponível de "vencimento da assinatura" e a UI diz isso.
export function proximoAniversario(base: Date, now: Date = new Date()): Date {
  const aniv = new Date(base);
  aniv.setFullYear(now.getFullYear());
  if (aniv.getTime() < now.getTime()) aniv.setFullYear(now.getFullYear() + 1);
  return aniv;
}

// ---------------------------------------------------------------------------
// Histogramas de atividade (trilha de auditoria)
// ---------------------------------------------------------------------------

// Extrai hora (0–23) e dia da semana (0 = segunda) de uma data no fuso de
// Brasília via Intl — sem depender do fuso do servidor (UTC na VPS).
const fmtPartes = new Intl.DateTimeFormat("en-US", {
  timeZone: TZ,
  hour: "numeric",
  hourCycle: "h23",
  weekday: "short",
});

const DIA_IDX: Record<string, number> = {
  Mon: 0,
  Tue: 1,
  Wed: 2,
  Thu: 3,
  Fri: 4,
  Sat: 5,
  Sun: 6,
};

export const DIAS_SEMANA = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];

function horaEDia(d: Date): { hora: number; dia: number } {
  let hora = 0;
  let dia = 0;
  for (const p of fmtPartes.formatToParts(d)) {
    if (p.type === "hour") hora = Number(p.value) % 24;
    if (p.type === "weekday") dia = DIA_IDX[p.value] ?? 0;
  }
  return { hora, dia };
}

// Contagem de eventos por hora do dia (24 posições, horário de Brasília).
export function histogramaPorHora(
  datas: Date[],
): { label: string; value: number }[] {
  const buckets = Array.from({ length: 24 }, (_, h) => ({
    label: `${h}h`,
    value: 0,
  }));
  for (const d of datas) buckets[horaEDia(d).hora].value += 1;
  return buckets;
}

// Contagem de eventos por dia da semana (segunda a domingo).
export function histogramaPorDiaSemana(
  datas: Date[],
): { label: string; value: number }[] {
  const buckets = DIAS_SEMANA.map((label) => ({ label, value: 0 }));
  for (const d of datas) buckets[horaEDia(d).dia].value += 1;
  return buckets;
}

// ---------------------------------------------------------------------------
// Semanas do gráfico (cadastros e denúncias por semana)
// ---------------------------------------------------------------------------

export const SEMANAS_GRAFICO = 12;

// Segunda-feira 00:00 da semana de uma data (semanas do gráfico).
export function weekStart(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dow = (x.getDay() + 6) % 7; // 0 = segunda
  x.setDate(x.getDate() - dow);
  return x;
}

// Contagem por semana nas últimas SEMANAS_GRAFICO semanas (a atual inclusa),
// rótulo dd/mm da segunda-feira; datas anteriores à janela ficam fora.
export function weeklyBuckets(
  dates: Date[],
  now: Date = new Date(),
): { label: string; value: number }[] {
  const start = weekStart(now);
  const buckets: { key: number; label: string; value: number }[] = [];
  for (let i = SEMANAS_GRAFICO - 1; i >= 0; i--) {
    const s = new Date(start.getTime() - i * 7 * DAY_MS);
    buckets.push({
      key: s.getTime(),
      label: `${String(s.getDate()).padStart(2, "0")}/${String(s.getMonth() + 1).padStart(2, "0")}`,
      value: 0,
    });
  }
  const first = buckets[0].key;
  for (const d of dates) {
    const k = weekStart(d).getTime();
    if (k < first) continue;
    const b = buckets.find((x) => x.key === k);
    if (b) b.value += 1;
  }
  return buckets.map(({ label, value }) => ({ label, value }));
}

// ---------------------------------------------------------------------------
// Receita: MRR (preço vem da FAIXA de colaboradores, não do plano, que é único)
// ---------------------------------------------------------------------------

// A condição de fundador entra aqui porque MRR é dinheiro que entra: somar o
// preço de tabela de quem paga R$ 49 infla a receita e esconde o custo do
// programa.
export type EmpresaComFaixa = {
  headcount: number | null;
  founderMonthlyPrice: number | null;
  founderPriceUntil: Date | null;
};

// Soma das mensalidades das empresas dadas (ativas → MRR ativo; trials → MRR
// potencial).
export function mrr(empresas: EmpresaComFaixa[]): number {
  return empresas.reduce((s, c) => s + mensalidadeParaSoma(c), 0);
}

// MRR por faixa de colaboradores (passar só as pagantes); o rótulo traz
// quantas empresas caem em cada faixa. A faixa é do PORTE — uma fundadora de
// 20 a 99 continua contando nessa faixa, com a receita que ela de fato paga,
// senão o gráfico deixaria de somar as fundadoras em qualquer linha.
export function mrrPorFaixa(
  ativas: EmpresaComFaixa[],
): { label: string; value: number }[] {
  return PRICE_TIERS.map((t) => {
    const doTier = ativas.filter(
      (c) => monthlyPriceForHeadcount(c.headcount) === t.monthly,
    );
    return {
      label: `${t.label} (${doTier.length})`,
      value: doTier.reduce((s, c) => s + mensalidadeParaSoma(c), 0),
    };
  });
}

// Empresas por plano (só os planos com alguma empresa).
export function contarPorPlano(
  empresas: { plan: string }[],
): { label: string; value: number }[] {
  return ["UNICO", "ESSENCIAL", "CRESCIMENTO", "SOB_MEDIDA"]
    .map((p) => ({
      label: planLabel(p),
      value: empresas.filter((c) => c.plan === p).length,
    }))
    .filter((p) => p.value > 0);
}

// ---------------------------------------------------------------------------
// Funil do double opt-in (cadastros iniciados x confirmados desde uma data)
// ---------------------------------------------------------------------------

export function funilOptIn(
  pendings: { createdAt: Date; consumedAt: Date | null }[],
  desde: Date,
): { iniciados: number; confirmados: number; taxaPct: number | null } {
  const janela = pendings.filter((p) => p.createdAt >= desde);
  const confirmados = janela.filter((p) => p.consumedAt).length;
  return {
    iniciados: janela.length,
    confirmados,
    taxaPct:
      janela.length > 0
        ? Math.round((confirmados / janela.length) * 100)
        : null,
  };
}

// ---------------------------------------------------------------------------
// Trials e renovações
// ---------------------------------------------------------------------------

// Trials que vencem depois de agora e até `dias` dias à frente.
export function trialsExpirandoEm<T extends { trialEndsAt: Date | null }>(
  trials: T[],
  now: Date,
  dias: number,
): T[] {
  const limite = new Date(now.getTime() + dias * DAY_MS);
  return trials.filter(
    (c) =>
      c.trialEndsAt &&
      c.trialEndsAt.getTime() > now.getTime() &&
      c.trialEndsAt <= limite,
  );
}

// Trials com contagem regressiva (inclui vencidos ainda não convertidos),
// do mais urgente para o mais folgado.
export function trialsDetalhe<T extends { trialEndsAt: Date | null }>(
  trials: T[],
  now: Date,
): (T & { fim: Date; dias: number })[] {
  return trials
    .filter((c) => c.trialEndsAt)
    .map((c) => ({
      ...c,
      fim: c.trialEndsAt as Date,
      dias: diasRestantes(c.trialEndsAt as Date, now),
    }))
    .sort((a, b) => a.dias - b.dias);
}

// Janela de "renovação próxima": aniversários de contrato nos próximos 45 dias.
export const RENOVACAO_DIAS = 45;

export type EmpresaParaRenovacao = {
  createdAt: Date;
  termsAcceptedAt: Date | null;
  subscriptionStartedAt: Date | null;
  subscriptionEndsAt: Date | null;
};

// Renovações próximas: com adesão registrada no backoffice, o vencimento é
// a validade real (subscriptionEndsAt) — inclusive vencidas dentro da
// carência, que aparecem com dias negativos. Sem registro (contas antigas),
// cai na aproximação de sempre: aniversário do início da vigência, do aceite
// do termo ou do cadastro (o que existir primeiro, nessa ordem) — "estimado".
export function renovacoesProximas<T extends EmpresaParaRenovacao>(
  ativas: T[],
  now: Date,
  janelaDias: number = RENOVACAO_DIAS,
): (T & { base: Date; renovaEm: Date; estimado: boolean; dias: number })[] {
  return ativas
    .map((c) => {
      const base = c.subscriptionStartedAt ?? c.termsAcceptedAt ?? c.createdAt;
      const renovaEm = c.subscriptionEndsAt ?? proximoAniversario(base, now);
      return {
        ...c,
        base,
        renovaEm,
        estimado: c.subscriptionEndsAt == null,
        dias: diasRestantes(renovaEm, now),
      };
    })
    .filter((c) => c.dias <= janelaDias)
    .sort((a, b) => a.dias - b.dias);
}

// Porte na Receita incompatível com o número de colaboradores declarado.
export function divergentesDePorte<
  T extends { cnpjPorte: string | null; headcount: number | null },
>(empresas: T[]): T[] {
  return empresas.filter((c) =>
    porteConflitaComHeadcount(c.cnpjPorte, c.headcount),
  );
}
