import { StatusBadge } from "@/components/StatusBadge";
import { Notice } from "@/components/Notice";
import {
  MSG_COMITE,
  MSG_DENUNCIANTE,
  PROTOCOL,
  REPLY_EM,
  RESPOSTA_EM,
  statusForStep,
} from "../_roteiro";

// Passos 3 a 5, lado de quem denuncia: o acompanhamento pelo protocolo — o
// aviso de mudança de status, a conversa anônima e o fecho do caso.
export function LeftTrack({ step }: { step: number }) {
  const status = statusForStep(step) ?? "RECEBIDA";
  const showChat = step >= 4;
  return (
    <div className="card demo-card">
      <span className="demo-eyebrow">Você, acompanhando o caso</span>
      <div className="demo-track-head">
        <code>{PROTOCOL}</code>
        <StatusBadge status={status} />
      </div>
      <p className="muted demo-hint">
        Acesso só com protocolo e senha. Você continua anônimo.
      </p>

      {step === 3 && (
        <Notice tipo="warn">
          O comitê moveu seu caso para <strong>Em análise</strong>.
        </Notice>
      )}

      {showChat && (
        <>
          <div className="chat" aria-label="Conversa com o comitê">
            <div className="msg msg-admin">
              <div>{MSG_COMITE}</div>
              <time>Comitê · {RESPOSTA_EM}</time>
            </div>
            <div className="msg msg-reporter">
              <div>{MSG_DENUNCIANTE}</div>
              <time>Você · {REPLY_EM}</time>
            </div>
          </div>
          <label className="demo-flabel" htmlFor="demo-left-reply">
            Responder (anônimo)
          </label>
          <textarea
            id="demo-left-reply"
            className="demo-textarea demo-reply"
            readOnly
            rows={2}
            placeholder="Escreva uma resposta anônima…"
            value=""
          />
          <button type="button" className="btn btn-block" disabled>
            Enviar resposta
          </button>
        </>
      )}

      {step === 5 && (
        <div className="notice demo-done">
          Seu caso foi <strong>concluído</strong>. O histórico completo continua
          disponível com seu protocolo e senha.
        </div>
      )}
    </div>
  );
}
