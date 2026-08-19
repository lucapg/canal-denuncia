import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireCompanyAccess } from "@/lib/auth/session";
import {
  CATEGORIES,
  STATUSES,
  categoryLabel,
  statusLabel,
} from "@/lib/constants";
import { statusBadgeClass } from "@/lib/brand";
import {
  priorityLabel,
  priorityBadgeClass,
  slaFlag,
} from "@/lib/caso/priority";
import { isBlockedForAdmin } from "@/lib/caso/screening";
import { bloqueadoPorReivindicacao } from "@/lib/caso/acesso";
import { AdminShell } from "../AdminShell";
import { ReportsTable, type ReportRow } from "./ReportsTable";
import { fmtData } from "@/lib/formato";

// Lista de denúncias (antes morava em /admin): tabela no estilo da referência
// — protocolo + tag Anônima/Identificada, categoria, status como chip,
// prioridade/prazo e última atualização — mantendo TODA a lógica de antes:
// triagem de conflito, filtros por status/categoria/unidade e papéis. A busca
// e a paginação são client-side (os metadados já vêm inteiros do servidor).

export default async function DenunciasPage(props: {
  searchParams: Promise<{
    status?: string;
    category?: string;
    unidade?: string;
  }>;
}) {
  const searchParams = await props.searchParams;
  // Guard do painel: exige login e redireciona para /admin/assinatura se o
  // trial venceu (o canal público do denunciante nunca é bloqueado).
  const admin = await requireCompanyAccess();

  // Canais (unidades) da empresa: com mais de um, a lista ganha filtro e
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
  if (
    searchParams.status &&
    STATUSES.some((s) => s.value === searchParams.status)
  ) {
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
    (r) =>
      !isBlockedForAdmin(r.screeningBlockedIds, admin.id) &&
      !bloqueadoPorReivindicacao(r, admin),
  );

  // Linhas prontas para o client component (tudo já rotulado/formatado aqui —
  // o cliente só busca e pagina, sem regra de negócio).
  const rows: ReportRow[] = reports.map((r) => {
    const flag = slaFlag({
      status: r.status,
      createdAt: r.createdAt,
      hasAdminReply: r.messages.length > 0,
    });
    return {
      id: r.id,
      protocol: r.protocol,
      isAnonymous: r.isAnonymous,
      // Denúncias sem canal (anteriores ao backfill) contam como da principal.
      unit: multiUnit ? (r.channel?.name ?? "Principal") : null,
      category: categoryLabel(r.category),
      statusLabel: statusLabel(r.status),
      statusClass: statusBadgeClass(r.status),
      priorityLabel: priorityLabel(r.priority),
      priorityClass: priorityBadgeClass(r.priority),
      slaLevel: flag?.level ?? null,
      slaLabel: flag?.label ?? null,
      messages: r._count.messages,
      updatedAt: fmtData(r.updatedAt),
      createdAt: fmtData(r.createdAt),
    };
  });

  return (
    <AdminShell
      admin={admin}
      active="denuncias"
      title="Denúncias"
      actions={
        <Link className="btn btn-beacon" href="/admin/relatorio">
          Exportar relatório
        </Link>
      }
    >
      <form className="card inline-actions no-print" method="get">
        <div>
          <label htmlFor="status">Status</label>
          <select
            id="status"
            name="status"
            defaultValue={searchParams.status ?? ""}
          >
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
          <Link className="btn btn-secondary" href="/admin/denuncias">
            Limpar
          </Link>
        </div>
      </form>

      <ReportsTable rows={rows} multiUnit={multiUnit} />
    </AdminShell>
  );
}
