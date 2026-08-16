"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { validityMsg } from "@/lib/form-validation";
import { TRIAL_TOTAL_DAYS } from "@/lib/billing";
import { PasswordStrength } from "@/components/PasswordStrength";
import { confirmSignupForm, type ConfirmState } from "../actions";
import { SuccessPanel } from "../SuccessPanel";

function ActivateButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-beacon" disabled={pending}>
      {pending ? "Ativando seu canal..." : "Definir senha e ativar meu canal"}
    </button>
  );
}

// Confirmação da ativação: a pessoa DEFINE a própria senha aqui (nada de senha
// gerada viajando por e-mail) e o provisionamento só acontece no POST via
// server action — nunca no GET/prefetch da página.
export function ConfirmPanel({
  token,
  companyName,
}: {
  token: string;
  companyName: string;
}) {
  const [state, formAction] = useActionState<ConfirmState, FormData>(
    confirmSignupForm,
    { ok: false },
  );
  const [password, setPassword] = useState("");

  if (state.ok && state.result) {
    return <SuccessPanel r={state.result} />;
  }

  return (
    <form className="card" action={formAction}>
      <h2>Defina sua senha e ative o canal</h2>
      <p className="muted" style={{ marginTop: 0 }}>
        Tudo certo, {companyName}! Escolha a senha do seu acesso ao painel —
        você vai entrar sempre com o e-mail cadastrado e esta senha. Seus{" "}
        {TRIAL_TOTAL_DAYS} primeiros dias são grátis.
      </p>

      {state.error && <p className="error">{state.error}</p>}

      <input type="hidden" name="token" value={token} />

      <label htmlFor="password">Senha do painel</label>
      <input
        id="password"
        name="password"
        type="password"
        required
        minLength={8}
        maxLength={200}
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        {...validityMsg("A senha deve ter pelo menos 8 caracteres.")}
      />
      <PasswordStrength password={password} />

      <label htmlFor="confirm">Confirme a senha</label>
      <input
        id="confirm"
        name="confirm"
        type="password"
        required
        minLength={8}
        maxLength={200}
        autoComplete="new-password"
        {...validityMsg("Repita a senha.")}
      />

      <p style={{ marginTop: 16 }}>
        <ActivateButton />
      </p>
      <p className="muted" style={{ fontSize: "0.85rem", marginTop: 12 }}>
        Ao ativar, você confirma o aceite do{" "}
        <Link href="/termos" target="_blank">
          Termo de Adesão
        </Link>
        , do{" "}
        <Link href="/dpa" target="_blank">
          Acordo de Tratamento de Dados (DPA)
        </Link>{" "}
        e da{" "}
        <Link href="/privacidade" target="_blank">
          Política de Privacidade
        </Link>
        .
      </p>
    </form>
  );
}
