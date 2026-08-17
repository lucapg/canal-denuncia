"use client";

import { useActionState } from "react";
import { loginBackoffice, type BackofficeLoginState } from "../actions";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError } from "@/components/FormError";

export function LoginForm() {
  const [state, formAction] = useActionState<BackofficeLoginState, FormData>(
    loginBackoffice,
    {},
  );
  return (
    <form className="card" action={formAction}>
      <FormError error={state.error} />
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
        <SubmitButton
          label="Entrar"
          pendingLabel="Entrando..."
          className="btn-beacon"
        />
      </p>
    </form>
  );
}
