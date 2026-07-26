"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { validityMsg } from "@/lib/form-validation";
import { createUser, type UserActionState } from "./actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? "Cadastrando..." : "Cadastrar usuário"}
    </button>
  );
}

export function UserForm() {
  const [state, action] = useActionState<UserActionState, FormData>(createUser, {});
  const formRef = useRef<HTMLFormElement>(null);

  // Limpa o formulário após um cadastro bem-sucedido.
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state.ok]);

  return (
    <form ref={formRef} action={action}>
      {state.error && <p className="error">{state.error}</p>}
      {state.ok && <p className="muted">Usuário cadastrado com sucesso.</p>}
      <label htmlFor="name">Nome</label>
      <input
        id="name"
        name="name"
        required
        autoComplete="name"
        {...validityMsg("Informe o nome completo.")}
      />
      <label htmlFor="email">E-mail</label>
      <input
        id="email"
        name="email"
        type="email"
        required
        autoComplete="off"
        {...validityMsg("Informe um e-mail válido.")}
      />
      <label htmlFor="password">Senha</label>
      <input
        id="password"
        name="password"
        type="password"
        required
        autoComplete="new-password"
        minLength={8}
        {...validityMsg("A senha deve ter pelo menos 8 caracteres.")}
      />
      <p style={{ marginTop: 20 }}>
        <SubmitButton />
      </p>
    </form>
  );
}
