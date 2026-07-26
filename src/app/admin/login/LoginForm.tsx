"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { login, type LoginState } from "../actions";
import { validityMsg } from "@/lib/form-validation";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? "Entrando..." : "Entrar"}
    </button>
  );
}

export function LoginForm() {
  const [state, action] = useActionState<LoginState, FormData>(login, {});
  return (
    <form className="card" action={action}>
      <h2>Entrar no painel</h2>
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
      <p style={{ marginTop: 20 }}>
        <SubmitButton />
      </p>
      <p className="muted" style={{ fontSize: "0.9rem", marginTop: 14 }}>
        <Link href="/admin/recuperar">Esqueci minha senha</Link>
      </p>
    </form>
  );
}
