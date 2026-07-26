// Prioridade manual do comitê + alerta automático de prazo de resposta.
//
// Base legal do prazo: nem a Lei 14.457/2022 (art. 23) nem a NR-1 (item
// 1.4.1.1-b) fixam prazo em dias para responder ou concluir a apuração de uma
// denúncia — exigem procedimentos de recebimento, acompanhamento e apuração,
// avaliados pela fiscalização sob o critério de diligência. Na ausência de
// prazo legal, os limites abaixo seguem boas práticas de compliance
// (primeira resposta em até 3 dias; conclusão da apuração em até 30) e a
// trilha de auditoria documenta que o tratamento foi tempestivo.

export const PRIORITIES = [
  { value: "ALTA", label: "Alta" },
  { value: "MEDIA", label: "Média" },
  { value: "BAIXA", label: "Baixa" },
] as const;

export const PRIORITY_VALUES = PRIORITIES.map((p) => p.value) as string[];

export function priorityLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  return PRIORITIES.find((p) => p.value === value)?.label ?? value;
}

export function priorityBadgeClass(value: string | null | undefined): string {
  const map: Record<string, string> = {
    ALTA: "badge-prio-alta",
    MEDIA: "badge-prio-media",
    BAIXA: "badge-prio-baixa",
  };
  return (value && map[value]) || "";
}

// Boas práticas (não são prazos legais — ver nota acima).
export const FIRST_RESPONSE_DAYS = 3;
export const RESOLUTION_DAYS = 30;

const OPEN_STATUSES = new Set(["RECEBIDA", "EM_ANALISE", "EM_INVESTIGACAO"]);

export type SlaFlag = { level: "danger" | "warn"; label: string };

// Alerta de prazo de um caso aberto. "Sem resposta" = nenhuma mensagem do
// comitê ao denunciante E status ainda RECEBIDA (mover o status já demonstra
// que o tratamento começou); depois disso vale o limite de conclusão.
export function slaFlag(report: {
  status: string;
  createdAt: Date;
  hasAdminReply: boolean;
}): SlaFlag | null {
  if (!OPEN_STATUSES.has(report.status)) return null;

  const days = Math.floor(
    (Date.now() - new Date(report.createdAt).getTime()) / 86_400_000,
  );

  if (!report.hasAdminReply && report.status === "RECEBIDA") {
    if (days >= FIRST_RESPONSE_DAYS) {
      return { level: "danger", label: `Sem resposta há ${days} dias` };
    }
    if (days >= 1) {
      return { level: "warn", label: "Aguardando 1ª resposta" };
    }
  }

  if (days >= RESOLUTION_DAYS) {
    return { level: "danger", label: `Aberta há ${days} dias — concluir` };
  }
  return null;
}
