"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Turnstile } from "@/components/Turnstile";
import { loginBackoffice, type BackofficeLoginState } from "../actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-beacon" disabled={pending}>
      {pending ? "Entrando..." : "Entrar"}
    </button>
  );
}

export function LoginForm({
  turnstileSiteKey = null,
}: {
  turnstileSiteKey?: string | null;
}) {
  const [state, formAction] = useActionState<BackofficeLoginState, FormData>(
    loginBackoffice,
    {},
  );
  return (
    <form className="card" action={formAction}>
      {state.error && <p className="error">{state.error}</p>}
      <label htmlFor="password">Senha</label>
      <input
        id="password"
        name="password"
        type="password"
        required
        autoFocus
        autoComplete="current-password"
      />
      <Turnstile siteKey={turnstileSiteKey} />
      <p style={{ marginTop: 16 }}>
        <SubmitButton />
      </p>
    </form>
  );
}
