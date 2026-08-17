import { StatusBadge } from "@/components/StatusBadge";
import { Notice } from "@/components/Notice";
import {
  ADMIN,
  ANALISE_EM,
  ANEXO_INFO,
  ANEXO_NOME,
  CATEGORIA,
  CONCLUIDA_EM,
  MSG_COMITE,
  MSG_DENUNCIANTE,
  NOTA_EM,
  NOTA_INTERNA,
  PRIORIDADE_EM,
  PROTOCOL,
  RECEBIDA_EM,
  REPLY_EM,
  RESPOSTA_EM,
  statusForStep,
} from "../_roteiro";

// Passos 3 a 5, lado da empresa: o caso aberto no painel do comitê. Cada passo
// acende um bloco a mais — prioridade e nota interna (3), conversa (4), trilha
// de auditoria (5).
export function RightCase({ step }: { step: number }) {
  const status = statusForStep(step) ?? "RECEBIDA";
  const showNote = step >= 3;
  const showChat = step >= 4;
  const showAudit = step >= 5;

  return (
    <div className="card demo-card">
      <div className="demo-case-head">
        <h3 className="demo-card-title">
          Denúncia <code>{PROTOCOL}</code>
        </h3>
        <StatusBadge status={status} />
      </div>
      <p className="muted demo-case-meta">
        {CATEGORIA} · Recebida em {RECEBIDA_EM} · 1 anexo · Identificação:{" "}
        <span className="muted">Anônima</span>
      </p>

      <div className="demo-block">
        <span className="demo-block-label">Status</span>
        <StatusBadge status={status} />
      </div>

      {showNote && (
        <div className="demo-block">
          <span className="demo-block-label">Prioridade de tratamento</span>
          <span className="badge badge-prio-alta">Alta</span>
          <p className="muted demo-hint">
            Definida pelo comitê e registrada na trilha. Sem resposta em 3 dias,
            o painel sinaliza o caso automaticamente.
          </p>
        </div>
      )}

      {showNote && (
        <div className="demo-block">
          <span className="demo-block-label">Anexos do denunciante</span>
          <div className="demo-file">
            <span aria-hidden="true">📎</span> {ANEXO_NOME}
            <span className="muted"> ({ANEXO_INFO})</span>
          </div>
        </div>
      )}

      {showNote && (
        <div className="demo-block">
          <span className="demo-block-label">Notas internas</span>
          <p className="muted demo-hint">
            Visíveis apenas para a equipe. O denunciante não as vê.
          </p>
          <Notice>
            <div>{NOTA_INTERNA}</div>
            <time className="muted">
              {ADMIN} · {NOTA_EM}
            </time>
          </Notice>
        </div>
      )}

      {showChat && (
        <div className="demo-block">
          <span className="demo-block-label">Conversa com o denunciante</span>
          <div className="chat">
            <div className="msg msg-admin">
              <div>{MSG_COMITE}</div>
              <time>
                {ADMIN} · {RESPOSTA_EM}
              </time>
            </div>
            <div className="msg msg-reporter">
              <div>{MSG_DENUNCIANTE}</div>
              <time>Denunciante · {REPLY_EM}</time>
            </div>
          </div>
        </div>
      )}

      {showAudit && (
        <div className="demo-block">
          <span className="demo-block-label">Trilha de auditoria</span>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Quando</th>
                  <th>Autor</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{RECEBIDA_EM}</td>
                  <td>Denunciante</td>
                  <td>Denúncia registrada</td>
                </tr>
                <tr>
                  <td>{RECEBIDA_EM}</td>
                  <td>Triagem automática</td>
                  <td>Conflito de interesse: nenhum impedimento</td>
                </tr>
                <tr>
                  <td>{ANALISE_EM}</td>
                  <td>{ADMIN}</td>
                  <td>Status: Em análise</td>
                </tr>
                <tr>
                  <td>{PRIORIDADE_EM}</td>
                  <td>{ADMIN}</td>
                  <td>Prioridade definida: Alta</td>
                </tr>
                <tr>
                  <td>{NOTA_EM}</td>
                  <td>{ADMIN}</td>
                  <td>Nota interna adicionada</td>
                </tr>
                <tr>
                  <td>{RESPOSTA_EM}</td>
                  <td>{ADMIN}</td>
                  <td>Resposta enviada</td>
                </tr>
                <tr>
                  <td>{CONCLUIDA_EM}</td>
                  <td>{ADMIN}</td>
                  <td>Status: Concluída</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
