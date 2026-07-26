export const CATEGORIES = [
  { value: "ASSEDIO_SEXUAL", label: "Assédio sexual" },
  { value: "ASSEDIO_MORAL", label: "Assédio moral" },
  { value: "CORRUPCAO", label: "Corrupção" },
  { value: "FRAUDE", label: "Fraude" },
  { value: "DISCRIMINACAO", label: "Discriminação" },
  { value: "RISCOS_PSICOSSOCIAIS", label: "Riscos psicossociais" },
  { value: "SEGURANCA_TRABALHO", label: "Segurança do trabalho" },
  { value: "OUTROS", label: "Outros" },
] as const;

export const CATEGORY_VALUES = CATEGORIES.map((c) => c.value);

export const STATUSES = [
  { value: "RECEBIDA", label: "Recebida" },
  { value: "EM_ANALISE", label: "Em análise" },
  { value: "EM_INVESTIGACAO", label: "Em investigação" },
  { value: "CONCLUIDA", label: "Concluída" },
  { value: "ARQUIVADA", label: "Arquivada" },
] as const;

export const STATUS_VALUES = STATUSES.map((s) => s.value);

export function categoryLabel(value: string): string {
  return CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

export function statusLabel(value: string): string {
  return STATUSES.find((s) => s.value === value)?.label ?? value;
}
