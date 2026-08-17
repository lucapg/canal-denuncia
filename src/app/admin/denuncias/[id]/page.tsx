import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireCompanyAccess } from "@/lib/session";
import { recordAuditDedup } from "@/lib/audit";
import { decrypt, decryptNullable } from "@/lib/crypto";
import { categoryLabel } from "@/lib/constants";
import { priorityLabel, slaFlag } from "@/lib/priority";
import { isBlockedForAdmin, parseBlockedIds } from "@/lib/screening";
import { AdminShell } from "../../AdminShell";
import {
  StatusForm,
  PriorityForm,
  NoteForm,
  ReplyForm,
  RestrictForm,
} from "./CaseForms";
import { PriorityBadge } from "@/components/PriorityBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { Notice } from "@/components/Notice";
import { fmtData, fmtDataHora } from "@/lib/formato";

// Detalhe do caso reorganizado em abas (Visão geral · Mensagens & linha do
// tempo · Anexos), como na referência. As abas são links com ?aba= — tudo
// server-rendered, sem JS novo — e NENHUMA regra mudou: mesmo guard, mesma
// triagem de conflito, mesmas actions e mesmo acesso a anexos de antes.

const TABS = [
  { key: "visao-geral", label: "Visão geral" },
  { key: "mensagens", label: "Mensagens & linha do tempo" },
  { key: "anexos", label: "Anexos" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

// Janela de deduplicação do REPORT_VIEWED (mesmo avaliador, mesmo caso).
const REPORT_VIEWED_DEDUP_MS = 60 * 60 * 1000;

export default async function CaseDetail(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aba?: string; restringir?: string }>;
}) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  // Guard do painel: exige login e redireciona para /admin/assinatura se o
  // trial venceu (o canal público do denunciante nunca é bloqueado).
  const admin = await requireCompanyAccess();

  const report = await prisma.report.findUnique({
    where: { id: params.id },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
      notes: { orderBy: { createdAt: "desc" } },
      audits: { orderBy: { createdAt: "desc" } },
      attachments: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!report || report.companyId !== admin.companyId) notFound();
  // Conflito de interesse: avaliador citado no relato não acessa o caso —
  // para ele, é como se não existisse.
  if (isBlockedForAdmin(report.screeningBlockedIds, admin.id)) notFound();

  // Trilha de LEITURA: abrir o caso expõe relato, identidade e mensagens
  // decriptados, então fica registrado quem acessou. Deduplicado por ator e
  // caso em 60 min — troca de aba e recarga não viram linhas novas. (A
  // linha recém-gravada aparece na trilha do caso na próxima renderização.)
  await recordAuditDedup(
    {
      companyId: admin.companyId,
      reportId: report.id,
      actorType: "ADMIN",
      actorId: admin.id,
      actorLabel: admin.name,
      action: "REPORT_VIEWED",
    },
    REPORT_VIEWED_DEDUP_MS,
  );

  const tab: TabKey = TABS.some((t) => t.key === searchParams.aba)
    ? (searchParams.aba as TabKey)
    : "visao-geral";
  const tabHref = (t: TabKey) =>
    t === "visao-geral"
      ? `/admin/denuncias/${report.id}`
      : `/admin/denuncias/${report.id}?aba=${t}`;

  // Resolve os nomes dos autores (Admin) das mensagens e notas via authorId.
  const authorIds = Array.from(
    new Set(
      [
        ...report.messages.map((m) => m.authorId),
        ...report.notes.map((n) => n.authorId),
      ].filter((id): id is string => Boolean(id)),
    ),
  );
  const authors = authorIds.length
    ? await prisma.admin.findMany({
        where: { id: { in: authorIds } },
        select: { id: true, name: true },
      })
    : [];
  const authorName = new Map(authors.map((a) => [a.id, a.name]));

  // Restrição manual: avaliadores da empresa que AINDA têm acesso ao caso
  // (quem já foi bloqueado pela triagem ou por restrição anterior fica de
  // fora do select — e a lista, de propósito, não revela quem são).
  const members = await prisma.admin.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, sector: true },
  });
  const blockedIds = parseBlockedIds(report.screeningBlockedIds);
  const evaluatorsWithAccess = members.filter(
    (m) => !blockedIds.includes(m.id),
  );
  // Vindo da sugestão "você citou fulano": pré-seleciona o alvo e pré-preenche
  // o motivo (editável). Só aceita id que ainda tem acesso ao caso.
  const suggestedTarget = evaluatorsWithAccess.find(
    (m) => m.id === searchParams.restringir,
  );

  const description = decrypt(report.descriptionEnc);
  const location = decryptNullable(report.locationEnc);
  const witnesses = decryptNullable(report.witnessesEnc);
  const evidence = decryptNullable(report.evidenceEnc);
  const identity = decryptNullable(report.identityEnc);

  const RELATION_LABELS: Record<string, string> = {
    COLABORADOR: "Colaborador(a)",
    EX_COLABORADOR: "Ex-colaborador(a)",
    FORNECEDOR: "Fornecedor / prestador de serviço",
    CLIENTE: "Cliente",
    OUTRO: "Outro",
  };

  // A identificação é armazenada como JSON estruturado {nome, email?, telefone?}.
  // Registros antigos podem estar em texto livre — nesse caso, exibe-se cru.
  type Contato = { nome?: string; email?: string; telefone?: string };
  let contato: Contato | null = null;
  if (identity) {
    try {
      const p = JSON.parse(identity);
      if (p && typeof p === "object") contato = p as Contato;
    } catch {
      contato = null;
    }
  }

  const flag = slaFlag({
    status: report.status,
    createdAt: report.createdAt,
    hasAdminReply: report.messages.some((m) => m.sender === "ADMIN"),
  });

  return (
    <AdminShell admin={admin} active="denuncias">
      <p className="case-back">
        <Link href="/admin/denuncias">← Voltar à lista</Link>
      </p>

      {/* Cabeçalho do caso: categoria em destaque, protocolo + tag de
          identificação e os chips de estado (sempre com rótulo, nunca só cor). */}
      <header className="card case-head">
        <div className="case-head-main">
          <h1>{categoryLabel(report.category)}</h1>
          <p className="case-head-id">
            <span
              className={`rep-tag ${report.isAnonymous ? "rep-tag-anon" : "rep-tag-ident"}`}
            >
              {report.isAnonymous ? "Anônima" : "Identificada"}
            </span>
            <code>{report.protocol}</code>
          </p>
          <p className="case-head-badges">
            <StatusBadge status={report.status} />
            {report.priority && (
              <PriorityBadge
                priority={report.priority}
                texto={`Prioridade ${priorityLabel(report.priority)?.toLowerCase()}`}
              />
            )}
            {flag && (
              <span className={`badge badge-sla-${flag.level}`}>
                {flag.label}
              </span>
            )}
          </p>
        </div>
        <dl className="case-head-meta">
          <div>
            <dt>Recebida em</dt>
            <dd>{fmtDataHora(report.createdAt)}</dd>
          </div>
          <div>
            <dt>Última atualização</dt>
            <dd>{fmtDataHora(report.updatedAt)}</dd>
          </div>
        </dl>
      </header>

      <nav className="case-tabs" aria-label="Seções do caso">
        {TABS.map((t) => {
          const count =
            t.key === "mensagens"
              ? report.messages.length
              : t.key === "anexos"
                ? report.attachments.length
                : null;
          return (
            <Link
              key={t.key}
              href={tabHref(t.key)}
              className={`case-tab${tab === t.key ? " is-active" : ""}`}
              aria-current={tab === t.key ? "page" : undefined}
            >
              {t.label}
              {count !== null && count > 0 && (
                <span className="case-tab-count">{count}</span>
              )}
            </Link>
          );
        })}
      </nav>

      {tab === "visao-geral" && (
        <>
          <div className="card">
            <h2>Relato</h2>
            {report.incidentDate && (
              <p>
                <strong>Data aproximada:</strong> {report.incidentDate}
              </p>
            )}
            {location && (
              <p>
                <strong>Local aproximado:</strong> {location}
              </p>
            )}
            {report.reporterRelation && (
              <p>
                <strong>Relação com a empresa:</strong>{" "}
                {RELATION_LABELS[report.reporterRelation] ??
                  report.reporterRelation}
              </p>
            )}
            {report.isAnonymous ? (
              <p>
                <strong>Identificação:</strong>{" "}
                <span className="muted">Anônima</span>
              </p>
            ) : contato ? (
              <div>
                <p style={{ marginBottom: 4 }}>
                  <strong>Identificação:</strong>
                </p>
                <p style={{ margin: 0 }}>
                  <strong>Nome:</strong> {contato.nome}
                </p>
                {contato.email && (
                  <p style={{ margin: 0 }}>
                    <strong>E-mail:</strong>{" "}
                    <a href={`mailto:${contato.email}`}>{contato.email}</a>
                  </p>
                )}
                {contato.telefone && (
                  <p style={{ margin: 0 }}>
                    <strong>Telefone:</strong> {contato.telefone}
                  </p>
                )}
              </div>
            ) : (
              <p>
                <strong>Identificação:</strong> {identity}
              </p>
            )}
            {/* Recomendação jurídica: denúncia identificada envolve dado pessoal
                sensível (LGPD) — lembrete de sigilo funcional para a comissão. */}
            {!report.isAnonymous && (
              <Notice tipo="warn">
                Relato identificado: os dados do denunciante são pessoais e
                sensíveis (LGPD). Trate-os com sigilo funcional — não os
                reproduza fora do painel. Todo acesso e ação neste caso fica
                registrado na trilha de auditoria.
              </Notice>
            )}
            <p>
              <strong>Descrição:</strong>
            </p>
            <p style={{ whiteSpace: "pre-wrap" }}>{description}</p>
            {witnesses && (
              <>
                <p>
                  <strong>Testemunhas indicadas:</strong>
                </p>
                <p style={{ whiteSpace: "pre-wrap" }}>{witnesses}</p>
              </>
            )}
            {evidence && (
              <>
                <p>
                  <strong>Evidências indicadas:</strong>
                </p>
                <p style={{ whiteSpace: "pre-wrap" }}>{evidence}</p>
              </>
            )}
          </div>

          <div className="card">
            <h2>Tratamento</h2>
            <StatusForm reportId={report.id} current={report.status} />
            <PriorityForm reportId={report.id} current={report.priority} />
            <p
              className="muted"
              style={{ fontSize: "0.88rem", marginBottom: 0 }}
            >
              A lei não fixa prazo em dias para responder — vale a diligência. O
              painel sinaliza casos sem 1ª resposta em 3 dias e abertos há mais
              de 30 (boas práticas de compliance).
            </p>
          </div>

          {/* Conflito de interesses: complemento MANUAL da triagem automática.
              Mesmo mecanismo (screeningBlockedIds), mesma semântica: só
              adiciona, sem desfazer — na dúvida, restringe. */}
          <div className="card" id="restricao">
            <h2>Conflito de interesses</h2>
            <p className="muted">
              Avaliadores com acesso a este caso:{" "}
              {evaluatorsWithAccess.map((m) => m.name).join(", ")}.
            </p>
            <p className="muted" style={{ fontSize: "0.88rem" }}>
              A triagem automática já impede avaliadores citados pelo
              denunciante. Se a apuração indicar que alguém da equipe está
              envolvido nos fatos — ou você mesmo se declarar impedido —,
              restrinja-o abaixo. A restrição não pode ser desfeita (na dúvida,
              restrinja); se todos ficarem restritos, o caso entra em stand-by
              até a empresa cadastrar um avaliador sem conflito.
            </p>
            <RestrictForm
              reportId={report.id}
              evaluators={evaluatorsWithAccess}
              selfId={admin.id}
              defaultTargetId={suggestedTarget?.id}
              defaultReason={
                suggestedTarget
                  ? "Citado em mensagem da investigação"
                  : undefined
              }
            />
          </div>
        </>
      )}

      {tab === "mensagens" && (
        <>
          <div className="card">
            <h2>Conversa com o denunciante</h2>
            {report.messages.length === 0 && (
              <p className="muted">Nenhuma mensagem ainda.</p>
            )}
            <div className="chat">
              {report.messages.map((m) => (
                <div
                  key={m.id}
                  className={`msg ${m.sender === "ADMIN" ? "msg-admin" : "msg-reporter"}`}
                >
                  <div>{decrypt(m.bodyEnc)}</div>
                  <time>
                    {m.sender === "ADMIN"
                      ? ((m.authorId && authorName.get(m.authorId)) ??
                        "Responsável")
                      : "Denunciante"}{" "}
                    · {fmtDataHora(m.createdAt)}
                  </time>
                </div>
              ))}
            </div>
            <ReplyForm reportId={report.id} />
          </div>

          <div className="card">
            <h2>Notas internas</h2>
            <p className="muted">
              Visíveis apenas para a equipe. O denunciante não as vê.
            </p>
            {report.notes.length === 0 && (
              <p className="muted">Nenhuma nota registrada.</p>
            )}
            <div className="stack">
              {report.notes.map((n) => (
                <Notice key={n.id}>
                  <div style={{ whiteSpace: "pre-wrap" }}>
                    {decrypt(n.bodyEnc)}
                  </div>
                  <time className="muted">
                    {(authorName.get(n.authorId) ?? "Responsável") + " · "}
                    {fmtDataHora(n.createdAt)}
                  </time>
                </Notice>
              ))}
            </div>
            <NoteForm reportId={report.id} />
          </div>

          <div className="card">
            <h2>Trilha de auditoria</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Quando</th>
                    <th>Autor</th>
                    <th>Ação</th>
                    <th>Detalhe</th>
                  </tr>
                </thead>
                <tbody>
                  {report.audits.map((a) => (
                    <tr key={a.id}>
                      <td>{fmtDataHora(a.createdAt)}</td>
                      <td>{a.actorLabel ?? a.actorType}</td>
                      <td>
                        <code>{a.action}</code>
                      </td>
                      <td>{a.detail ?? ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === "anexos" && (
        <div className="card">
          <h2>Anexos do denunciante</h2>
          {report.attachments.length === 0 ? (
            <p className="muted" style={{ marginBottom: 0 }}>
              Nenhum anexo enviado neste caso.
            </p>
          ) : (
            <>
              <ul className="case-files">
                {report.attachments.map((a) => (
                  <li key={a.id}>
                    <a href={`/admin/anexos/${a.id}`} className="case-file">
                      <span className="case-file-kind" aria-hidden="true">
                        {a.mime === "application/pdf" ? "PDF" : "IMG"}
                      </span>
                      <span className="case-file-name">{a.filename}</span>
                      <span className="case-file-meta muted">
                        {Math.max(1, Math.round(a.size / 1024))} KB · disponível
                        até {fmtData(new Date(a.expiresAt))}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
              <p
                className="muted"
                style={{ fontSize: "0.85rem", marginBottom: 0 }}
              >
                Anexos são excluídos automaticamente 1 ano após o envio
                (retenção informada ao denunciante e prevista no termo).
              </p>
            </>
          )}
        </div>
      )}
    </AdminShell>
  );
}
