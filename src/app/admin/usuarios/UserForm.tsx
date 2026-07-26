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
      {state.ok && !state.warn && (
        <p className="muted">
          Usuário cadastrado. Ele recebeu um e-mail com o link para definir a
          própria senha.
        </p>
      )}
      {state.ok && state.warn && <p className="error">{state.warn}</p>}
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
      <label htmlFor="role">Papel</label>
      <select id="role" name="role" defaultValue="GESTOR" required>
        <option value="GESTOR">Gestor — trata as denúncias</option>
        <option value="ADMIN">
          Administrador — trata denúncias e gerencia usuários
        </option>
      </select>
      <p className="muted" style={{ fontSize: "0.88rem" }}>
        A pessoa recebe um e-mail com um link (válido por 48h) para definir a
        própria senha. Ninguém além dela conhece a senha.
      </p>
      <p style={{ marginTop: 20 }}>
        <SubmitButton />
      </p>
    </form>
  );
}
