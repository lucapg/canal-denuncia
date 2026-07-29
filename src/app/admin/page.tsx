import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireCompanyAccess } from "@/lib/session";
import {
  CATEGORIES,
  STATUSES,
  categoryLabel,
  statusLabel,
} from "@/lib/constants";
import { statusBadgeClass } from "@/lib/brand";
import { priorityLabel, priorityBadgeClass, slaFlag } from "@/lib/priority";
import { isBlockedForAdmin } from "@/lib/screening";
import { AdminTopbar } from "./AdminTopbar";
import { Dashboard } from "./Dashboard";
import { purgeExpiredAttachments } from "@/lib/attachments";

export default async function AdminHome(
  props: {
    searchParams: Promise<{ status?: string; category?: string; unidade?: string; pagina?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  // Guard do painel: exige login e redireciona para /admin/assinatura se o
  // trial venceu (o canal público do denunciante nunca é bloqueado).
  const admin = await requireCompanyAccess();

  // Expurgo oportunista dos anexos vencidos (retenção de 1 ano).
  await purgeExpiredAttachments();

  // Canais (unidades) da empresa: com mais de um, o painel ganha filtro e
  // coluna de unidade; com um só, nada muda visualmente.
  const channels = await prisma.channel.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "asc" },
    select: { id: true, slug: true, name: true },
  });
  const multiUnit = channels.length > 1;

  const where: {
    companyId: string;
    status?: string;
    category?: string;
    channelId?: string;
  } = { companyId: admin.companyId };
  if (searchParams.status && STATUSES.some((s) => s.value === searchParams.status)) {
    where.status = searchParams.status;
  }
  if (
    searchParams.category &&
    CATEGORIES.some((c) => c.value === searchParams.category)
  ) {
    where.category = searchParams.category;
  }
  // O filtro só aceita slugs de canais da própria empresa (validação implícita).
  const selectedChannel = channels.find((c) => c.slug === searchParams.unidade);
  if (multiUnit && selectedChannel) {
    where.channelId = selectedChannel.id;
  }

  const allReports = await prisma.report.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { messages: true } },
      channel: { select: { name: true } },
      // Basta saber SE o comitê já respondeu — uma mensagem ADMIN resolve.
      messages: {
        where: { sender: "ADMIN" },
        select: { id: true },
        take: 1,
      },
    },
  });
  // Triagem de conflito de interesse: casos que citam este avaliador
  // (nome/setor) não aparecem para ele.
  const reports = allReports.filter(
    (r) => !isBlockedForAdmin(r.screeningBlockedIds, admin.id),
  );

  // Paginação da lista (10 por página), preservando os filtros na URL.
  const PAGE_SIZE = 10;
  const totalReports = reports.length;
  const totalPages = Math.max(1, Math.ceil(totalReports / PAGE_SIZE));
  const pageParam = Number.parseInt(searchParams.pagina ?? "1", 10);
  const page = Math.min(
    totalPages,
    Math.max(1, Number.isNaN(pageParam) ? 1 : pageParam),
  );
  const pageReports = reports.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pageHref = (p: number) => {
    const q = new URLSearchParams();
    if (searchParams.status) q.set("status", searchParams.status);
    if (searchParams.category) q.set("category", searchParams.category);
    if (searchParams.unidade) q.set("unidade", searchParams.unidade);
    if (p > 1) q.set("pagina", String(p));
    const qs = q.toString();
    return qs ? `/admin?${qs}` : "/admin";
  };

  // Dados do dashboard: TODOS os casos visíveis da empresa (ignora os filtros
  // da lista, respeita a triagem). A 1ª mensagem ADMIN dá o tempo de resposta.
  const dashAll = await prisma.report.findMany({
    where: { companyId: admin.companyId },
    select: {
      createdAt: true,
      category: true,
      status: true,
      screeningBlockedIds: true,
      messages: {
        where: { sender: "ADMIN" },
        orderBy: { createdAt: "asc" },
        take: 1,
        select: { createdAt: true },
      },
    },
  });
  const dashVisible = dashAll.filter(
    (r) => !isBlockedForAdmin(r.screeningBlockedIds, admin.id),
  );
  const firstResponses = dashVisible
    .filter((r) => r.messages.length > 0)
    .map((r) => r.messages[0].createdAt.getTime() - r.createdAt.getTime())
    .filter((ms) => ms >= 0);
  const avgFirstResponseMs =
    firstResponses.length > 0
      ? firstResponses.reduce((a, b) => a + b, 0) / firstResponses.length
      : null;
  const dashReports = dashVisible.map((r) => ({
    createdAt: r.createdAt,
    category: r.category,
    status: r.status,
    hasAdminReply: r.messages.length > 0,
  }));

  return (
    <>
      <AdminTopbar adminName={admin.name} role={admin.role} />
      <main className="container-wide">
        <h1>Denúncias</h1>

        <Dashboard reports={dashReports} avgFirstResponseMs={avgFirstResponseMs} />

        <form className="card inline-actions" method="get">
          <div>
            <label htmlFor="status">Status</label>
            <select id="status" name="status" defaultValue={searchParams.status ?? ""}>
              <option value="">Todos</option>
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="category">Categoria</label>
            <select
              id="category"
              name="category"
              defaultValue={searchParams.category ?? ""}
            >
              <option value="">Todas</option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          {multiUnit && (
            <div>
              <label htmlFor="unidade">Unidade</label>
              <select
                id="unidade"
                name="unidade"
                defaultValue={selectedChannel?.slug ?? ""}
              >
                <option value="">Todas</option>
                {channels.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div style={{ flex: "0 0 auto" }}>
            <button type="submit">Filtrar</button>
          </div>
          <div style={{ flex: "0 0 auto" }}>
            <Link className="btn btn-secondary" href="/admin">
              Limpar
            </Link>
          </div>
        </form>

        <div className="card">
          {reports.length === 0 ? (
            <p className="muted">Nenhuma denúncia encontrada.</p>
          ) : (
            <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Protocolo</th>
                  {multiUnit && <th>Unidade</th>}
                  <th>Categoria</th>
                  <th>Status</th>
                  <th>Prioridade</th>
                  <th>Mensagens</th>
                  <th>Recebida em</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {pageReports.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <code>{r.protocol}</code>
                    </td>
                    {multiUnit && (
                      // Denúncias sem canal (anteriores ao backfill) contam
                      // como da unidade principal.
                      (<td>{r.channel?.name ?? "Principal"}</td>)
                    )}
                    <td>{categoryLabel(r.category)}</td>
                    <td>
                      <span
                        style={{
                          display: "inline-flex",
                          flexDirection: "column",
                          gap: 4,
                          alignItems: "flex-start",
                        }}
                      >
                        <span className={`badge ${statusBadgeClass(r.status)}`}>
                          {statusLabel(r.status)}
                        </span>
                        {(() => {
                          const flag = slaFlag({
                            status: r.status,
                            createdAt: r.createdAt,
                            hasAdminReply: r.messages.length > 0,
                          });
                          return flag ? (
                            <span className={`badge badge-sla-${flag.level}`}>
                              {flag.label}
                            </span>
                          ) : null;
                        })()}
                      </span>
                    </td>
                    <td>
                      {r.priority ? (
                        <span className={`badge ${priorityBadgeClass(r.priority)}`}>
                          {priorityLabel(r.priority)}
                        </span>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td>{r._count.messages}</td>
                    <td>{new Date(r.createdAt).toLocaleDateString("pt-BR")}</td>
                    <td>
                      <Link
                        className="btn btn-secondary"
                        style={{ padding: "6px 14px" }}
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
            <nav className="admin-pagination" aria-label="Paginação de denúncias">
              {page > 1 ? (
                <Link className="btn btn-secondary" href={pageHref(page - 1)}>
                  ← Anteriores
                </Link>
              ) : (
                <span className="btn btn-secondary btn-disabled" aria-disabled="true">
                  ← Anteriores
                </span>
              )}
              <span className="muted">
                {(page - 1) * PAGE_SIZE + 1}–
                {Math.min(page * PAGE_SIZE, totalReports)} de {totalReports}{" "}
                denúncias · página {page} de {totalPages}
              </span>
              {page < totalPages ? (
                <Link className="btn btn-secondary" href={pageHref(page + 1)}>
                  Próximas →
                </Link>
              ) : (
                <span className="btn btn-secondary btn-disabled" aria-disabled="true">
                  Próximas →
                </span>
              )}
            </nav>
          )}
        </div>
      </main>
    </>
  );
}
