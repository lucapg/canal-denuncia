import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireCompanyAccess } from "@/lib/auth/session";
import { CATEGORIES, OPEN_STATUSES, categoryLabel } from "@/lib/constants";
import { relatoVisivelPara } from "@/lib/caso/acesso";
import { agendarExpurgoDeAnexos } from "@/lib/caso/anexos";
import { BarChart, HBars } from "@/app/backoffice/charts";
import { AdminShell } from "./AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { fmtData, fmtDuracao } from "@/lib/formato";

// Dashboard — home da área do cliente. REGRA CRÍTICA: todos os números saem
// do MESMO conjunto filtrado pela triagem de conflito que a lista usa — um
// caso bloqueado para o admin logado não entra em nenhuma contagem, gráfico
// ou lista de recentes (nada de vazar a existência do caso pelos números).
// Com mais de um canal (multiUnit), há um filtro por unidade: ele recorta o
// conjunto NA CONSULTA (where), e a triagem continua sendo aplicada em cima —
// filtro composto, mesma semântica. Gráficos SVG server-side reaproveitados
// do backoffice (sem libs novas).

const NAVY = "#1d4361"; // um único matiz para as séries (identidade do painel)

const PERIODS = [
  { key: "12m", label: "12 meses" },
  { key: "30d", label: "30 dias" },
  { key: "7d", label: "7 dias" },
] as const;

type PeriodKey = (typeof PERIODS)[number]["key"];

const DAY_MS = 24 * 60 * 60 * 1000;

export default async function AdminHome(props: {
  searchParams: Promise<{
    periodo?: string;
    // Filtro por unidade do PRÓPRIO dashboard (slug do canal, como na lista).
    // Num link salvo da antiga lista (que morava em /admin), acompanha
    // status/categoria no redirect abaixo.
    unidade?: string;
    // Parâmetros da antiga lista: quem chega com eles num link salvo é levado
    // à lista nova com os filtros preservados.
    status?: string;
    category?: string;
    pagina?: string;
  }>;
}) {
  const searchParams = await props.searchParams;
  // Guard do painel: exige login e redireciona para /admin/assinatura se o
  // trial venceu (o canal público do denunciante nunca é bloqueado).
  const admin = await requireCompanyAccess();

  // `unidade` SOZINHA não redireciona: passou a ser o filtro por unidade do
  // próprio dashboard. Acompanhando status/categoria (link salvo da antiga
  // lista), segue junto para /admin/denuncias, como antes.
  if (searchParams.status || searchParams.category) {
    const q = new URLSearchParams();
    if (searchParams.status) q.set("status", searchParams.status);
    if (searchParams.category) q.set("category", searchParams.category);
    if (searchParams.unidade) q.set("unidade", searchParams.unidade);
    redirect(`/admin/denuncias?${q.toString()}`);
  }

  // Expurgo oportunista dos anexos vencidos (retenção de 1 ano) — roda
  // DEPOIS de a resposta sair (after()), fora do caminho da requisição.
  agendarExpurgoDeAnexos();

  const period: PeriodKey = PERIODS.some((p) => p.key === searchParams.periodo)
    ? (searchParams.periodo as PeriodKey)
    : "12m";

  // Canais (unidades) da empresa — mesmo padrão da lista de denúncias: com
  // mais de um, o dashboard ganha o filtro por unidade; com um só, nada
  // aparece e a visão é a geral de sempre.
  const channels = await prisma.channel.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "asc" },
    select: { id: true, slug: true, name: true },
  });
  const multiUnit = channels.length > 1;
  // Só canais da PRÓPRIA empresa: o findMany acima já é escopado por
  // companyId, então slug alheio (ou inválido) não casa e cai na visão geral.
  const selectedChannel = channels.find((c) => c.slug === searchParams.unidade);

  const where: {
    companyId: string;
    channelId?: string;
    OR?: { channelId: string | null }[];
  } = { companyId: admin.companyId };
  if (multiUnit && selectedChannel) {
    if (selectedChannel.id === channels[0].id) {
      // Unidade principal (a mais antiga, primeira da lista asc): os casos
      // legados sem channelId contam nela — mesma convenção de
      // contarPorUnidade (src/lib/painel-relatorio/kpis.ts) e da lista.
      where.OR = [{ channelId: selectedChannel.id }, { channelId: null }];
    } else {
      where.channelId = selectedChannel.id;
    }
  }

  // Uma consulta só (metadados) alimenta KPIs, gráficos e recentes — o
  // recorte por unidade entra aqui, então TODAS as contagens o respeitam.
  const all = await prisma.report.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      protocol: true,
      category: true,
      status: true,
      isAnonymous: true,
      companyId: true,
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
  // Triagem de conflito + conta reivindicada (cláusula 4.4): o MESMO filtro
  // da lista e do detalhe.
  const visible = all.filter((r) => relatoVisivelPara(r, admin));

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
  // Os links de período preservam a unidade filtrada (e o form da unidade
  // leva o período num campo oculto): os dois recortes convivem.
  const periodHref = (p: PeriodKey) => {
    const q = new URLSearchParams();
    if (p !== "12m") q.set("periodo", p);
    if (multiUnit && selectedChannel) q.set("unidade", selectedChannel.slug);
    const qs = q.toString();
    return qs ? `/admin?${qs}` : "/admin";
  };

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

      {/* Filtro por unidade (GESTOR e ADMIN — é leitura): recorta todos os
          números do dashboard; "Todas as unidades" é a visão geral padrão.
          Mesmo padrão visual do filtro da lista de denúncias. */}
      {multiUnit && (
        <form className="card inline-actions no-print" method="get">
          {period !== "12m" && (
            <input type="hidden" name="periodo" value={period} />
          )}
          <div>
            <label htmlFor="unidade">Unidade</label>
            <select
              id="unidade"
              name="unidade"
              defaultValue={selectedChannel?.slug ?? ""}
            >
              <option value="">Todas as unidades</option>
              {channels.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div style={{ flex: "0 0 auto" }}>
            <button type="submit">Filtrar</button>
          </div>
        </form>
      )}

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
              1ª resposta em {fmtDuracao(avgFirstResponseMs)} (média)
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
                      <StatusBadge status={r.status} />
                    </td>
                    <td>{fmtData(r.createdAt)}</td>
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
