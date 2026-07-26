"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { loginBackoffice, type BackofficeLoginState } from "../actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-beacon" disabled={pending}>
      {pending ? "Entrando..." : "Entrar"}
    </button>
  );
}

export function LoginForm() {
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
      <p style={{ marginTop: 16 }}>
        <SubmitButton />
      </p>
    </form>
  );
}
