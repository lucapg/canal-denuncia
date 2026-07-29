import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireCompanyAccess } from "@/lib/session";
import { decrypt, decryptNullable } from "@/lib/crypto";
import { categoryLabel, statusLabel } from "@/lib/constants";
import { statusBadgeClass } from "@/lib/brand";
import { priorityLabel, priorityBadgeClass, slaFlag } from "@/lib/priority";
import { isBlockedForAdmin } from "@/lib/screening";
import { AdminTopbar } from "../../AdminTopbar";
import { StatusForm, PriorityForm, NoteForm, ReplyForm } from "./CaseForms";

function fmt(d: Date) {
  return new Date(d).toLocaleString("pt-BR");
}

export default async function CaseDetail(
  props: {
    params: Promise<{ id: string }>;
  }
) {
  const params = await props.params;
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

  return (
    <>
      <AdminTopbar adminName={admin.name} role={admin.role} />
      <main className="container-wide">
        <p>
          <Link href="/admin">← Voltar à lista</Link>
        </p>
        <h1>
          Denúncia <code>{report.protocol}</code>
        </h1>

        <div className="card">
          <p style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <span className={`badge ${statusBadgeClass(report.status)}`}>
              {statusLabel(report.status)}
            </span>
            {report.priority && (
              <span className={`badge ${priorityBadgeClass(report.priority)}`}>
                Prioridade {priorityLabel(report.priority)?.toLowerCase()}
              </span>
            )}
            {(() => {
              const flag = slaFlag({
                status: report.status,
                createdAt: report.createdAt,
                hasAdminReply: report.messages.some((m) => m.sender === "ADMIN"),
              });
              return flag ? (
                <span className={`badge badge-sla-${flag.level}`}>{flag.label}</span>
              ) : null;
            })()}
            <span className="muted">{categoryLabel(report.category)}</span>
          </p>
          <p className="muted">Recebida em {fmt(report.createdAt)}</p>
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
            <div className="notice notice-warn">
              Relato identificado: os dados do denunciante são pessoais e
              sensíveis (LGPD). Trate-os com sigilo funcional — não os reproduza
              fora do painel. Todo acesso e ação neste caso fica registrado na
              trilha de auditoria.
            </div>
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
          {report.attachments.length > 0 && (
            <>
              <p>
                <strong>Anexos do denunciante:</strong>
              </p>
              <ul style={{ marginTop: 4 }}>
                {report.attachments.map((a) => (
                  <li key={a.id}>
                    <a href={`/admin/anexos/${a.id}`}>{a.filename}</a>{" "}
                    <span className="muted">
                      ({Math.max(1, Math.round(a.size / 1024))} KB · disponível
                      até {new Date(a.expiresAt).toLocaleDateString("pt-BR")})
                    </span>
                  </li>
                ))}
              </ul>
              <p className="muted" style={{ fontSize: "0.85rem" }}>
                Anexos são excluídos automaticamente 1 ano após o envio
                (retenção informada ao denunciante e prevista no termo).
              </p>
            </>
          )}
        </div>

        <div className="card">
          <h2>Status</h2>
          <StatusForm reportId={report.id} current={report.status} />
          <PriorityForm reportId={report.id} current={report.priority} />
          <p className="muted" style={{ fontSize: "0.88rem", marginBottom: 0 }}>
            A lei não fixa prazo em dias para responder — vale a diligência. O
            painel sinaliza casos sem 1ª resposta em 3 dias e abertos há mais
            de 30 (boas práticas de compliance).
          </p>
        </div>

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
                  · {fmt(m.createdAt)}
                </time>
              </div>
            ))}
          </div>
          <ReplyForm reportId={report.id} />
        </div>

        <div className="card">
          <h2>Notas internas</h2>
          <p className="muted">Visíveis apenas para a equipe. O denunciante não as vê.</p>
          {report.notes.length === 0 && (
            <p className="muted">Nenhuma nota registrada.</p>
          )}
          <div className="stack">
            {report.notes.map((n) => (
              <div key={n.id} className="notice">
                <div style={{ whiteSpace: "pre-wrap" }}>{decrypt(n.bodyEnc)}</div>
                <time className="muted">
                  {(authorName.get(n.authorId) ?? "Responsável") + " · "}
                  {fmt(n.createdAt)}
                </time>
              </div>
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
                  <td>{fmt(a.createdAt)}</td>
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
      </main>
    </>
  );
}
