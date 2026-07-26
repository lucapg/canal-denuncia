"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { validityMsg } from "@/lib/form-validation";
import { createUnit, type UnitActionState } from "./actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? "Criando..." : "Criar unidade"}
    </button>
  );
}

export function UnitForm() {
  const [state, action] = useActionState<UnitActionState, FormData>(createUnit, {});
  const formRef = useRef<HTMLFormElement>(null);

  // Limpa o formulário após criar com sucesso.
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state.ok]);

  return (
    <form ref={formRef} action={action}>
      {state.error && <p className="error">{state.error}</p>}
      {state.ok && <p className="muted">Unidade criada com sucesso.</p>}
      <label htmlFor="name">Nome da unidade</label>
      <input
        id="name"
        name="name"
        required
        minLength={2}
        placeholder="Ex.: Filial Campinas"
        autoComplete="off"
        {...validityMsg("Informe o nome da unidade.")}
      />
      <p className="muted" style={{ fontSize: "0.88rem" }}>
        O endereço público (link) da unidade é gerado automaticamente, com um
        sufixo aleatório para não ser adivinhável.
      </p>
      <p style={{ marginTop: 16 }}>
        <SubmitButton />
      </p>
    </form>
  );
}
