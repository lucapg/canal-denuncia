"use client";

import { useState, type ReactNode } from "react";

// Tabela paginada só na TELA: o DOM recebe todas as linhas (o servidor já as
// renderizou), mas exibe uma página por vez. Na impressão/PDF o tbody completo
// é que aparece (classes print-only/print-hide) — o documento sai inteiro.
export function PaginatedTable({
  head,
  rows,
  pageSize = 25,
  itemLabel = "registros",
}: {
  head: ReactNode;
  rows: ReactNode[];
  pageSize?: number;
  itemLabel?: string;
}) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const cur = Math.min(page, pages - 1);
  const visible = rows.slice(cur * pageSize, (cur + 1) * pageSize);

  return (
    <>
      <div className="table-wrap">
        <table>
          <thead>{head}</thead>
          <tbody className="print-hide">{visible}</tbody>
          <tbody className="print-only">{rows}</tbody>
        </table>
      </div>
      {pages > 1 && (
        <nav className="pagination no-print" aria-label="Paginação da tabela">
          <button
            type="button"
            className="btn-secondary"
            disabled={cur === 0}
            onClick={() => setPage(cur - 1)}
          >
            ← Anteriores
          </button>
          <span className="muted">
            Página {cur + 1} de {pages} · {rows.length} {itemLabel} (o PDF
            inclui todos)
          </span>
          <button
            type="button"
            className="btn-secondary"
            disabled={cur >= pages - 1}
            onClick={() => setPage(cur + 1)}
          >
            Próximos →
          </button>
        </nav>
      )}
    </>
  );
}
