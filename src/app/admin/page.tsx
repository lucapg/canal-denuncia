import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireCompanyAccess } from "@/lib/session";
import {
  CATEGORIES,
  OPEN_STATUSES,
  categoryLabel,
  statusLabel,
} from "@/lib/constants";
import { statusBadgeClass } from "@/lib/brand";
import { isBlockedForAdmin } from "@/lib/screening";
import { purgeExpiredAttachments } from "@/lib/attachments";
import { BarChart, HBars } from "@/app/backoffice/charts";
import { AdminShell } from "./AdminShell";

// Dashboard — home da área do cliente. REGRA CRÍTICA: todos os números saem
// do MESMO conjunto filtrado pela triagem de conflito que a lista usa — um
// caso bloqueado para o admin logado não entra em nenhuma contagem, gráfico
// ou lista de recentes (nada de vazar a existência do caso pelos números).
// Gráficos SVG server-side reaproveitados do backoffice (sem libs novas).

const NAVY = "#1d4361"; // um único matiz para as séries (identidade do painel)

const PERIODS = [
  { key: "12m", label: "12 meses" },
  { key: "30d", label: "30 dias" },
  { key: "7d", label: "7 dias" },
] as const;

type PeriodKey = (typeof PERIODS)[number]["key"];

const DAY_MS = 24 * 60 * 60 * 1000;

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

export default async function AdminHome(props: {
  searchParams: Promise<{
    periodo?: string;
    // Parâmetros da antiga lista (que morava em /admin): quem chega com eles
    // num link salvo é levado à lista nova com os filtros preservados.
    status?: string;
    category?: string;
    unidade?: string;
    pagina?: string;
  }>;
}) {
  const searchParams = await props.searchParams;
  // Guard do painel: exige login e redireciona para /admin/assinatura se o
  // trial venceu (o canal público do denunciante nunca é bloqueado).
  const admin = await requireCompanyAccess();

  if (searchParams.status || searchParams.category || searchParams.unidade) {
    const q = new URLSearchParams();
    if (searchParams.status) q.set("status", searchParams.status);
    if (searchParams.category) q.set("category", searchParams.category);
    if (searchParams.unidade) q.set("unidade", searchParams.unidade);
    redirect(`/admin/denuncias?${q.toString()}`);
  }

  // Expurgo oportunista dos anexos vencidos (retenção de 1 ano).
  await purgeExpiredAttachments();

  const period: PeriodKey = PERIODS.some((p) => p.key === searchParams.periodo)
    ? (searchParams.periodo as PeriodKey)
    : "12m";

  // Uma consulta só (metadados) alimenta KPIs, gráficos e recentes.
  const all = await prisma.report.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      protocol: true,
      category: true,
      status: true,
      isAnonymous: true,
      createdAt: true,
      updatedAt: true,
      screeningBlockedIds: true,
      // Basta saber SE o comitê já respondeu — e quando foi a 1ª resposta.
      messages: {
        where: { sender: "ADMIN" },
        orderBy: { createdAt: "asc" },
        take: 1,
        select: { createdAt: true },
      },
    },
  });
  // Triagem de conflito de interesse: o MESMO filtro da lista.
  const visible = all.filter(
    (r) => !isBlockedForAdmin(r.screeningBlockedIds, admin.id),
  );

  const now = new Date();
  const cutoff =
    period === "7d"
      ? new Date(now.getTime() - 7 * DAY_MS)
      : period === "30d"
        ? new Date(now.getTime() - 30 * DAY_MS)
        : new Date(now.getFullYear(), now.getMonth() - 11, 1);
  const subset = visible.filter((r) => r.createdAt >= cutoff);

  const total = subset.length;
  const abertas = subset.filter((r) => OPEN_STATUSES.has(r.status)).length;
  const concluidas = subset.filter((r) => r.status === "CONCLUIDA").length;
  const pendentes = subset.filter(
    (r) => r.status === "RECEBIDA" && r.messages.length === 0,
  ).length;

  // Tempo médio até a 1ª resposta do comitê (casos visíveis, todo o histórico).
  const firstResponses = visible
    .filter((r) => r.messages.length > 0)
    .map((r) => r.messages[0].createdAt.getTime() - r.createdAt.getTime())
    .filter((ms) => ms >= 0);
  const avgFirstResponseMs =
    firstResponses.length > 0
      ? firstResponses.reduce((a, b) => a + b, 0) / firstResponses.length
      : null;

  // ---- Evolução no período (barras SVG server-side) ----
  let evolution: { label: string; value: number }[];
  let labelEvery = 1;
  if (period === "12m") {
    evolution = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      return {
        label: d
          .toLocaleDateString("pt-BR", { month: "short" })
          .replace(".", ""),
        value: subset.filter((r) => {
          const c = r.createdAt;
          return `${c.getFullYear()}-${c.getMonth()}` === key;
        }).length,
      };
    });
  } else {
    const days = period === "30d" ? 30 : 7;
    labelEvery = period === "30d" ? 5 : 1;
    evolution = Array.from({ length: days }, (_, i) => {
      const d = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - (days - 1) + i,
      );
      const next = new Date(d.getTime() + DAY_MS);
      return {
        label: d.toLocaleDateString("pt-BR", {
          day: "2-digit",
          month: "2-digit",
        }),
        value: subset.filter((r) => r.createdAt >= d && r.createdAt < next)
          .length,
      };
    });
  }

  // ---- Distribuição por categoria ----
  const byCategory = CATEGORIES.map((c) => ({
    label: c.label,
    value: subset.filter((r) => r.category === c.value).length,
  }))
    .filter((c) => c.value > 0)
    .sort((a, b) => b.value - a.value);

  const recentes = visible.slice(0, 5);
  const periodHref = (p: PeriodKey) =>
    p === "12m" ? "/admin" : `/admin?periodo=${p}`;

  return (
    <AdminShell
      admin={admin}
      active="dashboard"
      title="Dashboard"
      actions={
        <Link className="btn btn-beacon" href="/admin/relatorio">
          Exportar relatório
        </Link>
      }
    >
      <nav className="dash-periods no-print" aria-label="Período do dashboard">
        {PERIODS.map((p) => (
          <Link
            key={p.key}
            href={periodHref(p.key)}
            className={`dash-period${period === p.key ? " is-active" : ""}`}
            aria-current={period === p.key ? "page" : undefined}
          >
            {p.label}
          </Link>
        ))}
      </nav>

      <div className="dash-kpis" data-tour="dash-kpis">
        <div className="dash-kpi">
          <span className="dash-kpi-value">{total}</span>
          <span className="dash-kpi-label">Denúncias no período</span>
        </div>
        <div className="dash-kpi">
          <span className="dash-kpi-value">{abertas}</span>
          <span className="dash-kpi-label">Abertas / em análise</span>
        </div>
        <div className="dash-kpi">
          <span className="dash-kpi-value">{concluidas}</span>
          <span className="dash-kpi-label">Concluídas</span>
        </div>
        <div className="dash-kpi">
          <span className="dash-kpi-value">{pendentes}</span>
          <span className="dash-kpi-label">Pendentes de resposta</span>
          {avgFirstResponseMs !== null && (
            <span className="dash-kpi-hint">
              1ª resposta em {fmtDuration(avgFirstResponseMs)} (média)
            </span>
          )}
        </div>
      </div>

      <div className="dash-grid" data-tour="dash-graficos">
        <div className="card dash-card">
          <h3>Evolução no período</h3>
          {total === 0 ? (
            <p className="muted">Sem denúncias no período selecionado.</p>
          ) : (
            <BarChart
              data={evolution}
              color={NAVY}
              title={`Denúncias recebidas — ${PERIODS.find((p) => p.key === period)?.label}`}
              labelEvery={labelEvery}
              titlePrefix="Recebidas em "
            />
          )}
        </div>
        <div className="card dash-card">
          <h3>Por categoria</h3>
          {byCategory.length === 0 ? (
            <p className="muted">Sem denúncias no período selecionado.</p>
          ) : (
            <HBars data={byCategory} color={NAVY} />
          )}
        </div>
      </div>

      <div className="card" data-tour="dash-recentes">
        <div className="dash-recent-head">
          <h3>Denúncias recentes</h3>
          <Link href="/admin/denuncias">Ver todas →</Link>
        </div>
        {recentes.length === 0 ? (
          <p className="muted" style={{ marginBottom: 0 }}>
            Nenhuma denúncia recebida ainda. Divulgue o canal para a equipe —
            veja <Link href="/admin/divulgacao">Divulgação</Link>.
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Denúncia</th>
                  <th>Categoria</th>
                  <th>Status</th>
                  <th>Recebida em</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {recentes.map((r) => (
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
                    <td>{categoryLabel(r.category)}</td>
                    <td>
                      <span className={`badge ${statusBadgeClass(r.status)}`}>
                        {statusLabel(r.status)}
                      </span>
                    </td>
                    <td>{r.createdAt.toLocaleDateString("pt-BR")}</td>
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
      </div>
    </AdminShell>
  );
}
