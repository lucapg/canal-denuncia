"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

// Tabela client-side da lista de denúncias: recebe as linhas JÁ filtradas
// pela triagem e rotuladas no servidor; aqui só existem busca textual simples
// e paginação — nenhuma regra de acesso mora neste arquivo.

export type ReportRow = {
  id: string;
  protocol: string;
  isAnonymous: boolean;
  unit: string | null;
  category: string;
  statusLabel: string;
  statusClass: string;
  priorityLabel: string | null;
  priorityClass: string;
  slaLevel: "danger" | "warn" | null;
  slaLabel: string | null;
  messages: number;
  updatedAt: string;
  createdAt: string;
};

const PAGE_SIZE = 10;

function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function ReportsTable({
  rows,
  multiUnit,
}: {
  rows: ReportRow[];
  multiUnit: boolean;
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return rows;
    return rows.filter((r) =>
      normalize(
        [r.protocol, r.category, r.statusLabel, r.unit ?? "", r.priorityLabel ?? ""].join(" "),
      ).includes(q),
    );
  }, [rows, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageRows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <div className="card">
      <div className="rep-toolbar no-print">
        <label htmlFor="rep-search" className="sr-only">
          Buscar denúncia
        </label>
        <input
          id="rep-search"
          type="search"
          placeholder="Buscar por protocolo, categoria, status…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
        />
        <span className="muted">
          {filtered.length === rows.length
            ? `${rows.length} denúncia${rows.length === 1 ? "" : "s"}`
            : `${filtered.length} de ${rows.length}`}
        </span>
      </div>

      {rows.length === 0 ? (
        <p className="muted" style={{ marginBottom: 0 }}>
          Nenhuma denúncia encontrada.
        </p>
      ) : filtered.length === 0 ? (
        <p className="muted" style={{ marginBottom: 0 }}>
          Nada encontrado para “{query.trim()}”.
        </p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Denúncia</th>
                {multiUnit && <th>Unidade</th>}
                <th>Categoria</th>
                <th>Status</th>
                <th>Prioridade</th>
                <th>Msgs.</th>
                <th>Atualização</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {pageRows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <span className="rep-id">
                      <span
                        className={`rep-tag ${r.isAnonymous ? "rep-tag-anon" : "rep-tag-ident"}`}
                      >
                        {r.isAnonymous ? "Anônima" : "Identificada"}
                      </span>
                      <code>{r.protocol}</code>
                    </span>
                  </td>
                  {multiUnit && <td>{r.unit}</td>}
                  <td>{r.category}</td>
                  <td>
                    <span className="rep-badges">
                      <span className={`badge ${r.statusClass}`}>{r.statusLabel}</span>
                      {r.slaLevel && (
                        <span className={`badge badge-sla-${r.slaLevel}`}>
                          {r.slaLabel}
                        </span>
                      )}
                    </span>
                  </td>
                  <td>
                    {r.priorityLabel ? (
                      <span className={`badge ${r.priorityClass}`}>
                        {r.priorityLabel}
                      </span>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td>{r.messages}</td>
                  <td title={`Recebida em ${r.createdAt}`}>{r.updatedAt}</td>
                  <td>
                    <Link
                      className="btn btn-secondary btn-compact"
                      href={`/admin/denuncias/${r.id}`}
                    >
                      Abrir
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <nav className="admin-pagination no-print" aria-label="Paginação de denúncias">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={current <= 1}
            onClick={() => setPage(current - 1)}
          >
            ← Anteriores
          </button>
          <span className="muted">
            {(current - 1) * PAGE_SIZE + 1}–
            {Math.min(current * PAGE_SIZE, filtered.length)} de {filtered.length}{" "}
            · página {current} de {totalPages}
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={current >= totalPages}
            onClick={() => setPage(current + 1)}
          >
            Próximas →
          </button>
        </nav>
      )}
    </div>
  );
}
