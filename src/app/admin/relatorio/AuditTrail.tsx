"use client";

import { useMemo, useState } from "react";
import { PaginatedTable } from "./PaginatedTable";

export type AuditRow = {
  id: string;
  when: string;
  actor: string;
  action: string;
  label: string;
  protocol: string | null;
  detail: string;
};

// Ações que demonstram o tratamento das denúncias — é o que interessa à
// auditoria por padrão. O restante (logins, personalização, gestão de
// usuários) fica disponível via filtro para quando o auditor exigir tudo.
// Os relatórios de verificação emitidos/revogados PELA PLATAFORMA (Termo v9,
// cl. 8) entram por padrão: são fatos relevantes para o cliente. O download
// deles (_BAIXADO) é evento de acesso e fica fora, como REPORT_VIEWED.
const DEFAULT_ACTIONS = new Set([
  "REPORT_CREATED",
  "REPORTER_MESSAGE",
  "ADMIN_MESSAGE",
  "NOTE_ADDED",
  "STATUS_CHANGED",
  "PRIORIDADE_ALTERADA",
  "RELATORIO_FISCALIZACAO_EMITIDO",
  "RELATORIO_FISCALIZACAO_REVOGADO",
]);

export function AuditTrail({ rows }: { rows: AuditRow[] }) {
  // Tipos presentes nos dados, na ordem em que aparecem, com contagem.
  const types = useMemo(() => {
    const map = new Map<string, { label: string; count: number }>();
    for (const r of rows) {
      const t = map.get(r.action);
      if (t) t.count += 1;
      else map.set(r.action, { label: r.label, count: 1 });
    }
    return Array.from(map, ([action, t]) => ({ action, ...t }));
  }, [rows]);

  const defaultSelection = useMemo(() => {
    const sel = types
      .filter((t) => DEFAULT_ACTIONS.has(t.action))
      .map((t) => t.action);
    // Sem nenhuma ação de tratamento registrada, mostra tudo.
    return new Set(sel.length > 0 ? sel : types.map((t) => t.action));
  }, [types]);

  const [selected, setSelected] = useState(defaultSelection);

  const toggle = (action: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(action)) next.delete(action);
      else next.add(action);
      return next;
    });
  };

  const filtered = rows.filter((r) => selected.has(r.action));

  return (
    <>
      <div className="notice no-print" style={{ marginBottom: 14 }}>
        <strong>Ações incluídas</strong> — vale para a tela e para o
        Imprimir/salvar PDF. Por padrão entram só as ações de tratamento das
        denúncias; marque todas se o auditor exigir o registro completo.
        <div className="audit-filter">
          {types.map((t) => (
            <label key={t.action} className="audit-filter-item">
              <input
                type="checkbox"
                checked={selected.has(t.action)}
                onChange={() => toggle(t.action)}
              />{" "}
              {t.label} ({t.count})
            </label>
          ))}
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: "6px 12px", fontSize: "0.85rem" }}
            onClick={() => setSelected(new Set(types.map((t) => t.action)))}
          >
            Marcar todas
          </button>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: "6px 12px", fontSize: "0.85rem" }}
            onClick={() => setSelected(new Set(defaultSelection))}
          >
            Somente tratamento de denúncias
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="muted">Nenhum evento com os filtros atuais.</p>
      ) : (
        <PaginatedTable
          itemLabel="eventos"
          head={
            <tr>
              <th>Data e hora</th>
              <th>Ator</th>
              <th>Ação</th>
              <th>Protocolo</th>
              <th>Detalhe</th>
            </tr>
          }
          rows={filtered.map((a) => (
            <tr key={a.id}>
              <td>{a.when}</td>
              <td>{a.actor}</td>
              <td>{a.label}</td>
              <td>
                {a.protocol ? (
                  <code>{a.protocol}</code>
                ) : (
                  <span className="muted">—</span>
                )}
              </td>
              <td>{a.detail}</td>
            </tr>
          ))}
        />
      )}
    </>
  );
}
