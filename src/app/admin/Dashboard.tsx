import { CATEGORIES, STATUSES, statusLabel } from "@/lib/constants";
import { statusBadgeClass } from "@/lib/brand";

// Visão geral do canal (server component, SVG/HTML puro — sem libs).
// Decisões seguindo o método de dataviz:
// - Barras em UM matiz (navy da marca): a grandeza é a contagem; a identidade
//   de categoria/status vem dos rótulos de texto e dos badges, nunca da cor.
// - Colunas finas (<=24px), ponta de dado arredondada (4px) e base reta;
//   valores diretos nas pontas (todos rotulados -> sem eixo Y).
// - KPIs como stat tiles; grade/eixos recessivos.

type DashReport = {
  createdAt: Date;
  category: string;
  status: string;
  hasAdminReply: boolean;
};

const BAR = "#1d4361"; // --ink-600: um único matiz para todas as barras

function fmtDuration(ms: number): string {
  const totalMin = Math.round(ms / 60000);
  if (totalMin < 60) return `${totalMin} min`;
  const totalHours = Math.floor(totalMin / 60);
  const min = totalMin % 60;
  if (totalHours < 24) {
    return min > 0 ? `${totalHours} h ${min} min` : `${totalHours} h`;
  }
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return hours > 0 ? `${days} d ${hours} h` : `${days} d`;
}

// Últimos 6 meses (incluindo o atual), rótulo curto pt-BR.
function lastMonths(n: number): { key: string; label: string }[] {
  const out: { key: string; label: string }[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d
        .toLocaleDateString("pt-BR", { month: "short" })
        .replace(".", ""),
    });
  }
  return out;
}

export function Dashboard({
  reports,
  avgFirstResponseMs,
}: {
  reports: DashReport[];
  avgFirstResponseMs: number | null;
}) {
  const total = reports.length;
  const open = reports.filter(
    (r) => r.status !== "CONCLUIDA" && r.status !== "ARQUIVADA",
  ).length;
  const awaiting = reports.filter(
    (r) => r.status === "RECEBIDA" && !r.hasAdminReply,
  ).length;

  // ---- Denúncias por mês (colunas SVG) ----
  const months = lastMonths(6);
  const byMonth = months.map((m) => ({
    ...m,
    count: reports.filter((r) => {
      const d = new Date(r.createdAt);
      return `${d.getFullYear()}-${d.getMonth()}` === m.key;
    }).length,
  }));
  const maxMonth = Math.max(1, ...byMonth.map((m) => m.count));
  const W = 320;
  const H = 150;
  const plotH = 108;
  const baseY = 128;
  const slot = W / byMonth.length;
  const colW = 22;

  // ---- Por categoria / por status (barras horizontais rotuladas) ----
  const byCategory = CATEGORIES.map((c) => ({
    label: c.label,
    count: reports.filter((r) => r.category === c.value).length,
  }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);
  const maxCat = Math.max(1, ...byCategory.map((c) => c.count));

  const byStatus = STATUSES.map((s) => ({
    value: s.value,
    count: reports.filter((r) => r.status === s.value).length,
  })).filter((s) => s.count > 0);
  const maxStatus = Math.max(1, ...byStatus.map((s) => s.count));

  return (
    <section aria-label="Visão geral do canal">
      <div className="dash-kpis">
        <div className="dash-kpi">
          <span className="dash-kpi-value">{total}</span>
          <span className="dash-kpi-label">Denúncias recebidas</span>
        </div>
        <div className="dash-kpi">
          <span className="dash-kpi-value">{open}</span>
          <span className="dash-kpi-label">Casos abertos</span>
        </div>
        <div className="dash-kpi">
          <span className="dash-kpi-value">{awaiting}</span>
          <span className="dash-kpi-label">Aguardando 1ª resposta</span>
        </div>
        <div className="dash-kpi">
          <span className="dash-kpi-value">
            {avgFirstResponseMs !== null ? fmtDuration(avgFirstResponseMs) : "—"}
          </span>
          <span className="dash-kpi-label">Tempo médio de 1ª resposta</span>
        </div>
      </div>

      <div className="dash-charts">
        <div className="card dash-card">
          <h3>Denúncias por mês</h3>
          {total === 0 ? (
            <p className="muted">Sem dados ainda.</p>
          ) : (
            <svg
              viewBox={`0 0 ${W} ${H}`}
              role="img"
              aria-label={`Denúncias por mês nos últimos 6 meses: ${byMonth
                .map((m) => `${m.label} ${m.count}`)
                .join(", ")}`}
              style={{ width: "100%", height: "auto" }}
            >
              {/* linha de base recessiva */}
              <line
                x1={0}
                y1={baseY}
                x2={W}
                y2={baseY}
                stroke="#e3ded6"
                strokeWidth={1}
              />
              {byMonth.map((m, i) => {
                const h =
                  m.count === 0 ? 0 : Math.max(6, (m.count / maxMonth) * plotH);
                const x = i * slot + (slot - colW) / 2;
                const y = baseY - h;
                return (
                  <g key={m.key}>
                    {m.count > 0 && (
                      // ponta arredondada (4px) só no topo: retângulo com raio
                      // + remendo reto na base
                      <>
                        <rect
                          x={x}
                          y={y}
                          width={colW}
                          height={h}
                          rx={4}
                          fill={BAR}
                        />
                        <rect
                          x={x}
                          y={baseY - Math.min(4, h)}
                          width={colW}
                          height={Math.min(4, h)}
                          fill={BAR}
                        />
                      </>
                    )}
                    <text
                      x={x + colW / 2}
                      y={y - 6}
                      textAnchor="middle"
                      fontSize={12}
                      fontWeight={600}
                      fill="#143454"
                    >
                      {m.count}
                    </text>
                    <text
                      x={x + colW / 2}
                      y={H - 6}
                      textAnchor="middle"
                      fontSize={11}
                      fill="#6b7683"
                    >
                      {m.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        <div className="card dash-card">
          <h3>Por categoria</h3>
          {byCategory.length === 0 ? (
            <p className="muted">Sem dados ainda.</p>
          ) : (
            <div className="dash-bars">
              {byCategory.map((c) => (
                <div className="dash-bar-row" key={c.label}>
                  <span className="dash-bar-label">{c.label}</span>
                  <span className="dash-bar-track">
                    <span
                      className="dash-bar-fill"
                      style={{ width: `${(c.count / maxCat) * 100}%` }}
                    />
                  </span>
                  <span className="dash-bar-value">{c.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card dash-card">
          <h3>Por status</h3>
          {total === 0 ? (
            <p className="muted">Sem dados ainda.</p>
          ) : (
            <div className="dash-bars">
              {byStatus.map((s) => (
                <div className="dash-bar-row" key={s.value}>
                  <span className="dash-bar-label">
                    <span className={`badge ${statusBadgeClass(s.value)}`}>
                      {statusLabel(s.value)}
                    </span>
                  </span>
                  <span className="dash-bar-track">
                    <span
                      className="dash-bar-fill"
                      style={{ width: `${(s.count / maxStatus) * 100}%` }}
                    />
                  </span>
                  <span className="dash-bar-value">{s.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
