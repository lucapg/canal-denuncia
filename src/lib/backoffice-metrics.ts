// Cálculos de métricas do backoffice (funções puras, sem Prisma): churn,
// evolução de cadastros, vencimentos de trial/contrato e histogramas de
// atividade a partir da trilha de auditoria. A página /backoffice consulta o
// banco e delega as contas para cá.

const DAY_MS = 24 * 60 * 60 * 1000;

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
