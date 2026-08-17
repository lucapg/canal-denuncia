import { priorityBadgeClass, priorityLabel } from "@/lib/caso/priority";

// Badge de prioridade (classe visual por nível). `texto` substitui o rótulo
// padrão quando a tela quer uma frase ("Prioridade alta").
export function PriorityBadge({
  priority,
  texto,
}: {
  priority: string;
  texto?: string;
}) {
  return (
    <span className={`badge ${priorityBadgeClass(priority)}`}>
      {texto ?? priorityLabel(priority)}
    </span>
  );
}
