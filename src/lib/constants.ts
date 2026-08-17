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

// Status em que o caso ainda está aberto (conta como pendente no dashboard e
// entra no alerta de prazo). Fonte única — antes havia duas cópias iguais em
// src/app/admin/page.tsx e src/lib/priority.ts.
export const OPEN_STATUSES: ReadonlySet<string> = new Set([
  "RECEBIDA",
  "EM_ANALISE",
  "EM_INVESTIGACAO",
]);

export function categoryLabel(value: string): string {
  return CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

export function statusLabel(value: string): string {
  return STATUSES.find((s) => s.value === value)?.label ?? value;
}

// Papéis dos usuários do painel (Admin.role) e seus rótulos.
export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrador",
  GESTOR: "Gestor",
};

export function roleLabel(value: string): string {
  return ROLE_LABELS[value] ?? value;
}
