"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { statusLabel, categoryLabel } from "@/lib/constants";
import { statusBadgeClass } from "@/lib/brand";
import { validityMsg } from "@/lib/form-validation";
import { loadReport, sendReporterMessage, type TrackState } from "./actions";

function fmt(d: Date | string) {
  return new Date(d).toLocaleString("pt-BR");
}

function Pending({ children, label }: { children: string; label: string }) {
  const { pending } = useFormStatus();
  return <button type="submit">{pending ? label : children}</button>;
}

export function TrackClient({ slug }: { slug: string }) {
  const login = loadReport.bind(null, slug);
  const send = sendReporterMessage.bind(null, slug);

  const [loginState, loginAction] = useActionState<TrackState, FormData>(login, {
    ok: false,
  });
  const [msgState, msgAction] = useActionState<TrackState, FormData>(send, {
    ok: false,
  });

  // O estado mais recente com uma view valida controla a tela.
  const active = msgState.view ? msgState : loginState;

  if (!active.ok || !active.view) {
    return (
      <form className="card" action={loginAction}>
        <h2>Acompanhar denúncia</h2>
        <p className="muted">
          Informe o protocolo e a senha de acesso recebidos no momento do envio.
        </p>
        {loginState.error && <p className="error">{loginState.error}</p>}
        <label htmlFor="protocol">Protocolo</label>
        <input
          id="protocol"
          name="protocol"
          required
          placeholder="XXXX-XXXX-XXXX"
          {...validityMsg("Informe o protocolo.")}
        />
        <label htmlFor="password">Senha de acesso</label>
        <input
          id="password"
          name="password"
          required
          type="password"
          {...validityMsg("Informe a senha de acesso.")}
        />
        <p style={{ marginTop: 20 }}>
          <Pending label="Verificando...">Acessar</Pending>
        </p>
      </form>
    );
  }

  const v = active.view;
  const protocol = active.protocol ?? "";
  const password = active.password ?? "";

  return (
    <>
      <div className="card">
        <h2>Denúncia {v.protocol}</h2>
        <p>
          <span className={`badge ${statusBadgeClass(v.status)}`}>
            {statusLabel(v.status)}
          </span>{" "}
          <span className="muted">{categoryLabel(v.category)}</span>
        </p>
        <p className="muted">Registrada em {fmt(v.createdAt)}</p>
        {v.incidentDate && (
          <p>
            <strong>Data aproximada:</strong> {v.incidentDate}
          </p>
        )}
        {v.location && (
          <p>
            <strong>Local aproximado:</strong> {v.location}
          </p>
        )}
        <p>
          <strong>Descrição:</strong>
        </p>
        <p style={{ whiteSpace: "pre-wrap" }}>{v.description}</p>
      </div>

      <div className="card">
        <h2>Mensagens</h2>
        {v.messages.length === 0 && (
          <p className="muted">Nenhuma mensagem ainda.</p>
        )}
        <div className="chat">
          {v.messages.map((m) => (
            <div
              key={m.id}
              className={`msg ${m.sender === "ADMIN" ? "msg-admin" : "msg-reporter"}`}
            >
              <div>{m.body}</div>
              <time>
                {m.sender === "ADMIN" ? "Responsável" : "Você"} · {fmt(m.createdAt)}
              </time>
            </div>
          ))}
        </div>

        <form action={msgAction}>
          <input type="hidden" name="protocol" value={protocol} />
          <input type="hidden" name="password" value={password} />
          {msgState.error && <p className="error">{msgState.error}</p>}
          <label htmlFor="body">Nova mensagem</label>
          <textarea
            id="body"
            name="body"
            required
            {...validityMsg("Escreva a mensagem.")}
          />
          <p style={{ marginTop: 12 }}>
            <Pending label="Enviando...">Enviar mensagem</Pending>
          </p>
        </form>
      </div>
    </>
  );
}
