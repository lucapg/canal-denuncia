"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { login, type LoginState } from "../actions";
import { validityMsg } from "@/lib/form-validation";
import { Turnstile } from "@/components/Turnstile";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-block" disabled={pending}>
      {pending ? "Entrando..." : "Entrar"}
    </button>
  );
}

// `turnstileSiteKey` vem do servidor (page.tsx), lido em runtime. O widget é
// reiniciado a cada resposta da action (resetKey): o token é de uso único e a
// pessoa que erra a senha precisa de outro na tentativa seguinte.
export function LoginForm({
  turnstileSiteKey = null,
}: {
  turnstileSiteKey?: string | null;
}) {
  const [state, action] = useActionState<LoginState, FormData>(login, {});
  return (
    <form className="auth-form" action={action}>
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
      <label htmlFor="password">Senha</label>
      <input
        id="password"
        name="password"
        type="password"
        required
        autoComplete="current-password"
        {...validityMsg("Informe a senha.")}
      />
      <Turnstile siteKey={turnstileSiteKey} resetKey={state} />
      <p style={{ marginTop: 22, marginBottom: 0 }}>
        <SubmitButton />
      </p>
      <p className="muted" style={{ fontSize: "0.9rem", marginTop: 14, marginBottom: 0 }}>
        <Link href="/admin/recuperar">Esqueci minha senha</Link>
      </p>
    </form>
  );
}
