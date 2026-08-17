import { statusBadgeClass } from "@/lib/brand";
import { statusLabel } from "@/lib/constants";

// Badge de status de denúncia (rótulo + classe visual). Só apresentação.
export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge ${statusBadgeClass(status)}`}>
      {statusLabel(status)}
    </span>
  );
}
