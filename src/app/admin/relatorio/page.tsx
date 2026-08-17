import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireCompanyAccess } from "@/lib/session";
import { recordAudit } from "@/lib/audit";
import {
  CATEGORIES,
  STATUSES,
  categoryLabel,
  statusLabel,
} from "@/lib/constants";
import { statusBadgeClass } from "@/lib/brand";
import { isBlockedForAdmin } from "@/lib/screening";
import { AdminShell } from "../AdminShell";
import { PrintButton } from "./PrintButton";
import { PaginatedTable } from "./PaginatedTable";
import { AuditTrail, type AuditRow } from "./AuditTrail";
import { EmissoesPlataforma, paraPainel } from "./EmissoesPlataforma";
import { listarEmissoesDaEmpresa } from "@/lib/relatorio-fiscalizacao";

// O relatório NUNCA exibe conteúdo de denúncias (relatos, notas, mensagens são
// criptografados). Apenas metadados: protocolo, categoria, status, datas e
// contagens. Nomes de administradores podem aparecer (rastreabilidade); a
// identidade e o relato do denunciante jamais.

function fmtDateTime(d: Date) {
  return new Date(d).toLocaleString("pt-BR");
}

function fmtDate(d: Date) {
  return new Date(d).toLocaleDateString("pt-BR");
}

// Formata uma duração (ms) em algo legível: "3 d 4 h", "6 h 20 min" ou "18 min".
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

// Rótulos legíveis para os códigos de ação do AuditLog.
const ACTION_LABELS: Record<string, string> = {
  REPORT_CREATED: "Denúncia registrada",
  REPORTER_MESSAGE: "Mensagem do denunciante",
  ADMIN_MESSAGE: "Resposta ao denunciante",
  NOTE_ADDED: "Nota interna adicionada",
  STATUS_CHANGED: "Status alterado",
  ADMIN_LOGIN: "Login de usuário",
  ADMIN_LOGOUT: "Logout de usuário",
  USUARIO_CRIADO: "Usuário cadastrado",
  RELATORIO_GERADO: "Relatório de conformidade gerado",
  EMPRESA_CRIADA: "Empresa criada",
  TERMO_ACEITO: "Termo de Adesão aceito",
  TERMO_NOTIFICADO: "Aviso de nova versão do Termo de Adesão enviado",
  SENHA_REDEFINIDA: "Senha redefinida",
  SENHA_TROCA_SOLICITADA: "Troca de senha solicitada (aguardando confirmação por e-mail)",
  SENHA_ALTERADA: "Senha alterada",
  TRIAGEM_CONFLITO: "Triagem de conflito de interesses",
  RESTRICAO_MANUAL: "Restrição manual de avaliador",
  USUARIO_EXCLUIDO: "Usuário excluído",
  PRIORIDADE_ALTERADA: "Prioridade alterada",
  UNIDADE_CRIADA: "Unidade criada",
  PERSONALIZACAO_ALTERADA: "Personalização alterada",
  // Relatório de verificação emitido PELA PLATAFORMA à fiscalização (Termo v9,
  // cl. 8) — src/lib/relatorio-fiscalizacao/. Não confundir com RELATORIO_GERADO.
  RELATORIO_FISCALIZACAO_EMITIDO: "Relatório de verificação emitido pela plataforma",
  RELATORIO_FISCALIZACAO_REVOGADO: "Relatório de verificação revogado pela plataforma",
  RELATORIO_FISCALIZACAO_BAIXADO: "Relatório de verificação baixado",
  // Eventos de ACESSO (leitura) e de segurança — fora do filtro padrão da
  // trilha impressa (AuditTrail.DEFAULT_ACTIONS); entram quando o auditor
  // marca "todas".
  REPORT_VIEWED: "Caso aberto por avaliador",
  ATTACHMENT_DOWNLOADED: "Anexo baixado",
  ADMIN_LOGIN_FALHA: "Tentativa de login com senha incorreta",
};

function actionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action;
}

const CONCLUIDA_LABEL = statusLabel("CONCLUIDA");

export default async function RelatorioPage() {
  // Guard do painel: exige login e redireciona para /admin/assinatura se o
  // trial venceu (o canal público do denunciante nunca é bloqueado).
  const admin = await requireCompanyAccess();

  const company = await prisma.company.findUnique({
    where: { id: admin.companyId },
    select: { name: true },
  });
  if (!company) redirect("/admin/login");

  const generatedAt = new Date();

  // Registra a própria geração do relatório na trilha (evidência de que a
  // apresentação à fiscalização foi produzida e por quem).
  await recordAudit({
    companyId: admin.companyId,
    actorType: "ADMIN",
    actorId: admin.id,
    actorLabel: admin.name,
    action: "RELATORIO_GERADO",
    detail: "Relatório de conformidade gerado para exportação",
  });

  // Denúncias (só metadados). Inclui a primeira resposta do admin (para o
  // tempo de primeira resposta) e a contagem total de mensagens.
  // Unidades (canais) da empresa: com mais de uma, o resumo executivo ganha a
  // quebra "Por unidade".
  const channels = await prisma.channel.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true },
  });
  const multiUnit = channels.length > 1;

  const allReports = await prisma.report.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      protocol: true,
      category: true,
      status: true,
      channelId: true,
      screeningBlockedIds: true,
      isAnonymous: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { messages: true } },
      messages: {
        where: { sender: "ADMIN" },
        orderBy: { createdAt: "asc" },
        take: 1,
        select: { createdAt: true },
      },
    },
  });

  // Triagem de conflito de interesse: o relatório reflete apenas os casos
  // acessíveis a quem o gera — um avaliador citado num relato não pode vê-lo
  // nem aqui.
  const blockedReportIds = new Set(
    allReports
      .filter((r) => isBlockedForAdmin(r.screeningBlockedIds, admin.id))
      .map((r) => r.id),
  );
  const reports = allReports.filter((r) => !blockedReportIds.has(r.id));

  // Trilha de auditoria consolidada da empresa (ordem cronológica).
  const allAudits = await prisma.auditLog.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      reportId: true,
      actorType: true,
      actorId: true,
      actorLabel: true,
      action: true,
      detail: true,
      createdAt: true,
      report: { select: { protocol: true } },
    },
  });
  // Os eventos RELATORIO_FISCALIZACAO_* (relatório emitido PELA PLATAFORMA,
  // Termo v9 cl. 8) trazem no detail o código público e o total de casos do
  // período — 100% dos casos, inclusive os bloqueados pela triagem. Um GESTOR
  // bloqueado poderia usar o código em /verificar e comparar totais; por
  // isso, como a listagem (decisão 2 do plano), esses eventos só aparecem
  // ao papel ADMIN.
  const audits = allAudits.filter(
    (a) =>
      (!a.reportId || !blockedReportIds.has(a.reportId)) &&
      (admin.role === "ADMIN" || !a.action.startsWith("RELATORIO_FISCALIZACAO_")),
  );

  // Relatórios de verificação emitidos PELA PLATAFORMA (Termo v9, cl. 8):
  // listagem só para o papel ADMIN (decisão 2 do plano — cobre 100% dos
  // casos, inclusive os bloqueados pela triagem); GESTOR nem consulta.
  const emissoesPlataforma =
    admin.role === "ADMIN"
      ? (await listarEmissoesDaEmpresa(admin.companyId)).map(paraPainel)
      : [];

  // Resolve nomes atuais dos admins que aparecem na trilha (actorType=ADMIN).
  const adminIds = Array.from(
    new Set(
      audits
        .filter((a) => a.actorType === "ADMIN" && a.actorId)
        .map((a) => a.actorId as string),
    ),
  );
  const admins = adminIds.length
    ? await prisma.admin.findMany({
        where: { id: { in: adminIds } },
        select: { id: true, name: true },
      })
    : [];
  const adminName = new Map(admins.map((a) => [a.id, a.name]));

  function resolveActor(a: {
    actorType: string;
    actorId: string | null;
    actorLabel: string | null;
  }): string {
    if (a.actorType === "ADMIN" && a.actorId && adminName.has(a.actorId)) {
      return adminName.get(a.actorId) as string;
    }
    return a.actorLabel ?? a.actorType;
  }

  // ---- Resumo executivo ----
  const total = reports.length;

  const byStatus = STATUSES.map((s) => ({
    label: s.label,
    value: s.value,
    count: reports.filter((r) => r.status === s.value).length,
  }));

  const byCategory = CATEGORIES.map((c) => ({
    label: c.label,
    value: c.value,
    count: reports.filter((r) => r.category === c.value).length,
  })).filter((c) => c.count > 0);

  // Contagem por unidade. Denúncias sem channelId (anteriores ao backfill —
  // não deve haver) contam na unidade principal (a mais antiga).
  const byChannel = multiUnit
    ? channels.map((c, idx) => ({
        id: c.id,
        label: c.name,
        count: reports.filter(
          (r) => r.channelId === c.id || (idx === 0 && r.channelId === null),
        ).length,
      }))
    : [];

  const anonymous = reports.filter((r) => r.isAnonymous).length;
  const identified = total - anonymous;
  const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

  // Tempo médio de primeira resposta: Report.createdAt -> primeira Message ADMIN.
  const firstResponseDurations = reports
    .filter((r) => r.messages.length > 0)
    .map((r) => r.messages[0].createdAt.getTime() - r.createdAt.getTime())
    .filter((ms) => ms >= 0);
  const avgFirstResponse =
    firstResponseDurations.length > 0
      ? firstResponseDurations.reduce((a, b) => a + b, 0) /
        firstResponseDurations.length
      : null;

  // Tempo médio até conclusão: Report.createdAt -> primeiro STATUS_CHANGED cujo
  // destino é "Concluída" (detail termina com o rótulo do status CONCLUIDA).
  const reportCreatedAt = new Map(reports.map((r) => [r.protocol, r.createdAt]));
  const firstConclusionAt = new Map<string, Date>();
  for (const a of audits) {
    if (
      a.action === "STATUS_CHANGED" &&
      a.report?.protocol &&
      a.detail &&
      a.detail.trim().endsWith(CONCLUIDA_LABEL) &&
      !firstConclusionAt.has(a.report.protocol)
    ) {
      firstConclusionAt.set(a.report.protocol, a.createdAt);
    }
  }
  const conclusionDurations: number[] = [];
  for (const [protocol, concludedAt] of firstConclusionAt) {
    const created = reportCreatedAt.get(protocol);
    if (created) {
      const ms = concludedAt.getTime() - created.getTime();
      if (ms >= 0) conclusionDurations.push(ms);
    }
  }
  const avgConclusion =
    conclusionDurations.length > 0
      ? conclusionDurations.reduce((a, b) => a + b, 0) /
        conclusionDurations.length
      : null;

  const periodStart = total > 0 ? reports[0].createdAt : null;

  // Trilha exibida do mais recente para o mais antigo (a consulta permanece
  // ascendente porque o cálculo de tempo até conclusão depende dessa ordem).
  const auditRows: AuditRow[] = audits
    .map((a) => ({
      id: a.id,
      when: fmtDateTime(a.createdAt),
      actor: resolveActor(a),
      action: a.action,
      label: actionLabel(a.action),
      protocol: a.report?.protocol ?? null,
      detail: a.detail ?? "",
    }))
    .reverse();

  return (
    <AdminShell admin={admin} active="none">
      <div className="report-doc">
        <div className="report-actions no-print">
          <div>
            <h1 style={{ marginBottom: 4 }}>Relatório de conformidade</h1>
            <p className="muted" style={{ margin: 0 }}>
              Documento pronto para apresentar à fiscalização. Contém apenas
              metadados — nenhum relato, mensagem ou identidade de denunciante é
              exibido.
            </p>
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              flex: "0 0 auto",
              minWidth: "auto",
            }}
          >
            <a className="btn btn-secondary" href="/admin/relatorio/csv">
              Exportar CSV
            </a>
            <PrintButton />
          </div>
        </div>

        {/* ---- Relatórios emitidos pela plataforma (só na tela) ---- */}
        <EmissoesPlataforma role={admin.role} emissoes={emissoesPlataforma} />

        {/* ---- Cabeçalho do relatório (aparece na impressão) ---- */}
        <div className="card report-header">
          <div className="report-brand">
            Relatório de conformidade — Canal de denúncias
          </div>
          <h2 style={{ marginBottom: 12 }}>{company.name}</h2>
          <div className="report-meta">
            <div>
              <span className="report-meta-label">Período coberto</span>
              <span>
                {periodStart
                  ? `${fmtDate(periodStart)} a ${fmtDate(generatedAt)}`
                  : "Sem denúncias registradas"}
              </span>
            </div>
            <div>
              <span className="report-meta-label">Gerado em</span>
              <span>{fmtDateTime(generatedAt)}</span>
            </div>
            <div>
              <span className="report-meta-label">Gerado por</span>
              <span>
                {admin.name} ({admin.email})
              </span>
            </div>
          </div>
        </div>

        {/* ---- Resumo executivo em números ---- */}
        <div className="card">
          <h2>Resumo executivo</h2>

          <div className="report-kpis">
            <div className="report-kpi">
              <span className="report-kpi-num">{total}</span>
              <span className="report-kpi-label">Denúncias recebidas</span>
            </div>
            <div className="report-kpi">
              <span className="report-kpi-num">
                {pct(anonymous)}% / {pct(identified)}%
              </span>
              <span className="report-kpi-label">
                Anônimas ({anonymous}) / identificadas ({identified})
              </span>
            </div>
            <div className="report-kpi">
              <span className="report-kpi-num">
                {avgFirstResponse !== null
                  ? fmtDuration(avgFirstResponse)
                  : "—"}
              </span>
              <span className="report-kpi-label">
                Tempo médio de 1ª resposta
              </span>
            </div>
            <div className="report-kpi">
              <span className="report-kpi-num">
                {avgConclusion !== null ? fmtDuration(avgConclusion) : "—"}
              </span>
              <span className="report-kpi-label">
                Tempo médio até conclusão
              </span>
            </div>
          </div>

          <div className="report-split">
            <div>
              <h3>Por status</h3>
              <table>
                <tbody>
                  {byStatus.map((s) => (
                    <tr key={s.value}>
                      <td>
                        <span className={`badge ${statusBadgeClass(s.value)}`}>
                          {s.label}
                        </span>
                      </td>
                      <td style={{ textAlign: "right", fontWeight: 600 }}>
                        {s.count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h3>Por categoria</h3>
              {byCategory.length === 0 ? (
                <p className="muted">Nenhuma denúncia registrada.</p>
              ) : (
                <table>
                  <tbody>
                    {byCategory.map((c) => (
                      <tr key={c.value}>
                        <td>{c.label}</td>
                        <td style={{ textAlign: "right", fontWeight: 600 }}>
                          {c.count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Quebra por unidade — só faz sentido com mais de um canal. */}
          {multiUnit && (
            <div style={{ marginTop: 18 }}>
              <h3>Por unidade</h3>
              <table>
                <tbody>
                  {byChannel.map((c) => (
                    <tr key={c.id}>
                      <td>{c.label}</td>
                      <td style={{ textAlign: "right", fontWeight: 600 }}>
                        {c.count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ---- Tabela de denúncias (metadados) ---- */}
        <div className="card">
          <h2>Denúncias registradas</h2>
          {total === 0 ? (
            <p className="muted">Nenhuma denúncia no período.</p>
          ) : (
            <PaginatedTable
              itemLabel="denúncias"
              head={
                <tr>
                  <th>Protocolo</th>
                  <th>Categoria</th>
                  <th>Status</th>
                  <th>Identificação</th>
                  <th>Recebida em</th>
                  <th>Última atualização</th>
                  <th>Mensagens</th>
                </tr>
              }
              rows={reports.map((r) => (
                <tr key={r.id}>
                  <td>
                    <code>{r.protocol}</code>
                  </td>
                  <td>{categoryLabel(r.category)}</td>
                  <td>
                    <span className={`badge ${statusBadgeClass(r.status)}`}>
                      {statusLabel(r.status)}
                    </span>
                  </td>
                  <td>{r.isAnonymous ? "Anônima" : "Identificada"}</td>
                  <td>{fmtDateTime(r.createdAt)}</td>
                  <td>{fmtDateTime(r.updatedAt)}</td>
                  <td>{r._count.messages}</td>
                </tr>
              ))}
            />
          )}
        </div>

        {/* ---- Trilha de auditoria consolidada ---- */}
        <div className="card">
          <h2>Trilha de auditoria</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            Registro dos eventos do canal, do mais recente para o mais antigo.
            Cada ação fica associada a quem a realizou, garantindo
            rastreabilidade.
          </p>
          {auditRows.length === 0 ? (
            <p className="muted">Nenhum evento registrado.</p>
          ) : (
            <AuditTrail rows={auditRows} />
          )}
        </div>

        {/* ---- Bloco de conformidade ---- */}
        <div className="card report-compliance">
          <h2>Base legal e o que este relatório evidencia</h2>
          <p>
            Este relatório demonstra a operação de um canal de denúncias com
            recebimento, acompanhamento, tratamento e rastreabilidade dos
            relatos, preservando o anonimato do denunciante. Ele serve como
            evidência documental para as seguintes exigências:
          </p>
          <ul>
            <li>
              <strong>Lei nº 14.457/2022</strong> — institui o Programa Emprega +
              Mulheres e obriga a criação de canais de denúncia e de mecanismos
              de recebimento e acompanhamento de denúncias de assédio e
              violência no âmbito da CIPA.
            </li>
            <li>
              <strong>NR-1, item 1.4.1.1</strong> — no âmbito do gerenciamento de
              riscos ocupacionais, inclusive os riscos psicossociais, cabe à
              organização adotar mecanismos para recebimento e tratamento de
              informações e denúncias, mantendo o devido registro.
            </li>
            <li>
              <strong>Lei nº 12.846/2013</strong> (Lei Anticorrupção) — entre os
              parâmetros de um programa de integridade avaliado, estão canais de
              denúncia abertos e a existência de trilhas que assegurem a
              apuração e o tratamento das ocorrências.
            </li>
          </ul>
          <p className="muted">
            Os campos sensíveis das denúncias (relato, identidade e mensagens)
            são armazenados de forma criptografada e não são reproduzidos neste
            documento. São apresentados apenas metadados — protocolo, categoria,
            status, datas e contagens — suficientes para comprovar o
            funcionamento do canal sem expor a pessoa denunciante.
          </p>
          <p className="muted" style={{ marginBottom: 0 }}>
            Guarda recomendada: conserve este relatório em arquivo seguro pelo
            prazo prescricional trabalhista (5 anos na vigência do contrato de
            trabalho e até 2 anos após o desligamento — art. 7º, XXIX, da
            CF/88). Ele é a evidência de que cada relato foi apurado com
            diligência e prazo, e a trilha de auditoria acima demonstra quem
            fez o quê, e quando.
          </p>
        </div>

        <p className="muted no-print" style={{ textAlign: "center" }}>
          A geração deste relatório foi registrada na trilha de auditoria.
        </p>
      </div>
    </AdminShell>
  );
}
