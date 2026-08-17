// Formatação de datas, horas e valores para exibição — SEMPRE em pt-BR e no
// fuso de Brasília. Fonte única: antes cada tela tinha o seu helper e as que
// não passavam timeZone usavam o fuso do servidor (UTC na VPS), mostrando o
// dia seguinte para tudo o que acontece depois das 21h em Brasília.
//
// Fora daqui, de propósito: src/lib/relatorio-fiscalizacao/datas.ts (módulo
// isolado, offset fixo -3h por exigência do documento), src/lib/termo/versoes.ts e
// src/lib/asaas.ts (datas ISO "aaaa-mm-dd" para contrato/API, en-CA) e
// src/lib/backoffice/metrics.ts (partes de data em en-US para agrupar).

export const FUSO_BRASILIA = "America/Sao_Paulo";
const LOCALE = "pt-BR";

// "17/08/2026"
export function fmtData(d: Date): string {
  return d.toLocaleDateString(LOCALE, { timeZone: FUSO_BRASILIA });
}

// "17/08/26" — tabelas densas do backoffice.
export function fmtDataCurta(d: Date): string {
  return d.toLocaleDateString(LOCALE, {
    timeZone: FUSO_BRASILIA,
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
}

// "17 de agosto de 2026"
export function fmtDataExtenso(d: Date): string {
  return d.toLocaleDateString(LOCALE, {
    timeZone: FUSO_BRASILIA,
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

// "17/08/2026, 20:30:00"
export function fmtDataHora(d: Date): string {
  return d.toLocaleString(LOCALE, { timeZone: FUSO_BRASILIA });
}

// "17/08/2026, 20:30" — sem segundos (registros de aceite, assinatura).
export function fmtDataHoraMin(d: Date): string {
  return d.toLocaleString(LOCALE, {
    timeZone: FUSO_BRASILIA,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Número em pt-BR; `casas` limita as casas decimais (padrão do Intl: até 3).
export function fmtNumero(v: number, casas?: number): string {
  return v.toLocaleString(LOCALE, { maximumFractionDigits: casas });
}

// Valor monetário sem o símbolo (para quando o "R$" é um elemento próprio):
// inteiro sem centavos ("49"), fracionário com 2 casas ("40,83").
export function fmtPreco(v: number): string {
  return v.toLocaleString(LOCALE, {
    minimumFractionDigits: Number.isInteger(v) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

// "R$ 1.234,50"
export function fmtBRL(v: number): string {
  return `R$ ${fmtPreco(v)}`;
}

// Duração legível: "18 min", "6 h 20 min", "3 d 4 h".
export function fmtDuracao(ms: number): string {
  const totalMin = Math.round(ms / 60000);
  if (totalMin < 60) return `${totalMin} min`;
  const totalHours = Math.floor(totalMin / 60);
  const min = totalMin % 60;
  if (totalHours < 24) {
    return min > 0 ? `${totalHours} h ${min} min` : `${totalHours} h`;
  }
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return hours > 0 ? `${days} d ${hours} h` : `${days} d`;
}
