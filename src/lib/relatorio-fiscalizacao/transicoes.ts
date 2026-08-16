// Único arquivo do módulo que interpreta `AuditLog.detail`.
//
// O painel grava a mudança de status como texto com os rótulos de
// src/lib/constants.ts, no formato "<rótulo de> → <rótulo para>"
// (src/app/admin/denuncias/[id]/actions.ts). Aqui o texto é convertido em
// CÓDIGOS de status e nada mais sai: qualquer detail que não case
// exatamente com dois rótulos conhecidos devolve null (fail-closed).
// Fragilidade herdada do painel: se um rótulo mudar em constants.ts,
// transições antigas deixam de ser reconhecidas (plano §6.9a).
import { STATUSES } from "@/lib/constants";
import type { Status, StatusEncerrado } from "./selecao";

const SEPARADOR = " → ";
const CODIGO_POR_ROTULO = new Map<string, Status>(
  STATUSES.map((s) => [s.label, s.value]),
);

export type TransicaoStatus = { de: Status; para: Status };

export function parseTransicaoStatus(
  detail: string | null | undefined,
): TransicaoStatus | null {
  if (typeof detail !== "string") return null;
  const partes = detail.trim().split(SEPARADOR);
  if (partes.length !== 2) return null;
  const de = CODIGO_POR_ROTULO.get(partes[0].trim());
  const para = CODIGO_POR_ROTULO.get(partes[1].trim());
  if (!de || !para) return null;
  return { de, para };
}

export function statusEncerrado(status: Status): status is StatusEncerrado {
  return status === "CONCLUIDA" || status === "ARQUIVADA";
}

// Primeira transição de encerramento (CONCLUIDA/ARQUIVADA) até `ate`
// (inclusive), ou null. `transicoes` deve vir em ordem cronológica.
export function primeiroEncerramento(
  transicoes: { createdAt: Date; detail: string | null }[],
  ate?: Date,
): { em: Date; como: StatusEncerrado } | null {
  for (const t of transicoes) {
    if (ate && t.createdAt.getTime() > ate.getTime()) break;
    const p = parseTransicaoStatus(t.detail);
    if (p && statusEncerrado(p.para)) return { em: t.createdAt, como: p.para };
  }
  return null;
}
