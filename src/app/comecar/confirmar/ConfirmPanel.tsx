"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { confirmSignupForm, type ConfirmState } from "../actions";
import { SuccessPanel } from "../SuccessPanel";

function ActivateButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-beacon" disabled={pending}>
      {pending ? "Ativando seu canal..." : "Ativar meu canal"}
    </button>
  );
}

// Confirmação da ativação: o provisionamento só acontece quando o gestor clica
// no botão (POST via server action), nunca no GET/prefetch da página.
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

  if (state.ok && state.result) {
    return <SuccessPanel r={state.result} />;
  }

  return (
    <form className="card" action={formAction}>
      <h2>Confirmar ativação</h2>
      <p className="muted" style={{ marginTop: 0 }}>
        Tudo certo, {companyName}! Confirme abaixo para provisionar o seu canal
        de denúncias e receber os acessos. Seu 1º mês é grátis.
      </p>

      {state.error && <p className="error">{state.error}</p>}

      <input type="hidden" name="token" value={token} />
      <p style={{ marginTop: 16 }}>
        <ActivateButton />
      </p>
      <p className="muted" style={{ fontSize: "0.85rem", marginTop: 12 }}>
        Ao ativar, você confirma o aceite do{" "}
        <Link href="/termos" target="_blank">
          Termo de Adesão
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
