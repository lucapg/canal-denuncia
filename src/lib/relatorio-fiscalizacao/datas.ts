// Datas do relatório: tudo em DIAS no horário de Brasília (UTC-3, sem
// horário de verão desde 2019 — deslocamento fixo, determinístico em qualquer
// servidor). Decisão 3 do plano: por caso só o dia (sem hora); tempos em
// horas/dias, nunca minutos.
import { ErroRelatorio } from "./erros";

export const FUSO_OFFSET_MS = -3 * 60 * 60 * 1000;
const REGEX_DIA = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_HORA = 60 * 60 * 1000;
const MS_DIA = 24 * MS_HORA;

// "AAAA-MM-DD" do instante, no horário de Brasília.
export function diaISO(d: Date): string {
  return new Date(d.getTime() + FUSO_OFFSET_MS).toISOString().slice(0, 10);
}

// "dd/mm/aaaa" a partir de "AAAA-MM-DD".
export function diaBR(dia: string): string {
  const m = REGEX_DIA.exec(dia);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : dia;
}

// "dd/mm/aaaa hh:mm (horário de Brasília)" — para o cabeçalho do documento.
export function instanteBR(d: Date): string {
  const local = new Date(d.getTime() + FUSO_OFFSET_MS);
  const iso = local.toISOString(); // AAAA-MM-DDThh:mm:ss.sssZ (já deslocado)
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)} ${iso.slice(11, 16)}`;
}

// Valida "AAAA-MM-DD" (existência real do dia) e devolve o instante do
// início do dia em Brasília. null se malformado.
export function inicioDoDia(dia: string): Date | null {
  const m = REGEX_DIA.exec(dia);
  if (!m) return null;
  const [ano, mes, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const utc = Date.UTC(ano, mes - 1, d);
  const check = new Date(utc);
  if (check.getUTCFullYear() !== ano || check.getUTCMonth() !== mes - 1 || check.getUTCDate() !== d) {
    return null;
  }
  return new Date(utc - FUSO_OFFSET_MS); // 00:00 -03:00 == 03:00Z
}

export function fimDoDia(dia: string): Date | null {
  const ini = inicioDoDia(dia);
  return ini ? new Date(ini.getTime() + MS_DIA - 1) : null;
}

export type Periodo = { inicioDia: string; fimDia: string; inicio: Date; fim: Date };

// Período por dias; lança PERIODO_INVALIDO se malformado, invertido ou com
// fim depois de hoje (Brasília).
export function periodoDeDias(inicioDia: string, fimDia: string, agora: Date): Periodo {
  const inicio = inicioDoDia(inicioDia);
  const fim = fimDoDia(fimDia);
  if (!inicio || !fim) {
    throw new ErroRelatorio("PERIODO_INVALIDO", "Período inválido: informe início e fim no formato AAAA-MM-DD.");
  }
  if (inicio.getTime() > fim.getTime()) {
    throw new ErroRelatorio("PERIODO_INVALIDO", "Período inválido: o início é posterior ao fim.");
  }
  if (fimDia > diaISO(agora)) {
    throw new ErroRelatorio("PERIODO_INVALIDO", "Período inválido: o fim não pode ser uma data futura.");
  }
  return { inicioDia, fimDia, inicio, fim };
}

export function horasEntre(a: Date, b: Date): number {
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / MS_HORA));
}

export function diasEntre(a: Date, b: Date): number {
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / MS_DIA));
}
