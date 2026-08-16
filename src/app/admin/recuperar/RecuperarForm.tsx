"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { validityMsg } from "@/lib/form-validation";
import { Turnstile } from "@/components/Turnstile";
import { requestPasswordReset, type RecoverState } from "./actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? "Enviando..." : "Enviar link de redefinição"}
    </button>
  );
}

// `turnstileSiteKey` vem do servidor (page.tsx), lido em runtime; o widget é
// reiniciado a cada resposta da action (token de uso único).
export function RecuperarForm({
  turnstileSiteKey = null,
}: {
  turnstileSiteKey?: string | null;
}) {
  const [state, action] = useActionState<RecoverState, FormData>(
    requestPasswordReset,
    { ok: false },
  );

  // Resposta genérica: não revela se o e-mail existe.
  if (state.ok) {
    return (
      <div className="card">
        <h2>Verifique seu e-mail</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Se houver uma conta com este e-mail, enviamos um link para redefinir a
          senha. O link vale por 1 hora.
        </p>
        <p className="stack" style={{ marginTop: 16 }}>
          <Link className="btn" href="/admin/login">
            Voltar ao login
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form className="card" action={action}>
      <h2>Redefinir senha</h2>
      <p className="muted">
        Informe o e-mail da sua conta. Enviaremos um link para você criar uma
        nova senha.
      </p>
      {state.error && <p className="error">{state.error}</p>}
      <label htmlFor="email">E-mail</label>
      <input
        id="email"
        name="email"
        type="email"
        required
        autoComplete="username"
        {...validityMsg("Informe um e-mail válido.")}
      />
      <Turnstile siteKey={turnstileSiteKey} resetKey={state} />
      <p style={{ marginTop: 20 }}>
        <SubmitButton />
      </p>
      <p className="muted" style={{ fontSize: "0.9rem", marginTop: 14 }}>
        Lembrou a senha? <Link href="/admin/login">Voltar ao login</Link>.
      </p>
    </form>
  );
}
