"use client";

import { useActionState } from "react";
import Link from "next/link";
import { confirmPasswordChange, type ConfirmChangeState } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError } from "@/components/FormError";

export function ConfirmarForm({ token }: { token: string }) {
  const [state, action] = useActionState<ConfirmChangeState, FormData>(
    confirmPasswordChange,
    { ok: false },
  );

  if (state.ok) {
    return (
      <div className="card">
        <h2>Senha alterada ✓</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Senha alterada. Entre de novo com a nova senha. Por segurança,
          encerramos todas as sessões abertas — inclusive a que pediu a troca.
        </p>
        <p className="stack" style={{ marginTop: 16 }}>
          <Link className="btn btn-beacon" href="/admin/login">
            Ir para o login
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form className="card" action={action}>
      <h2>Confirmar troca de senha</h2>
      <p className="muted">
        Você pediu uma nova senha para o painel. Nada muda até você confirmar
        aqui. Ao confirmar, a nova senha passa a valer e todos os dispositivos
        conectados são desconectados — será preciso entrar de novo.
      </p>
      <FormError error={state.error} />
      <input type="hidden" name="token" value={token} />
      <p style={{ marginTop: 20 }}>
        <SubmitButton
          label="Confirmar nova senha"
          pendingLabel="Confirmando..."
        />
      </p>
      <p className="muted" style={{ marginTop: 16, fontSize: "0.9rem" }}>
        Não foi você quem pediu? Feche esta página: a senha não será alterada.
        Recomendamos trocar sua senha atual pelo painel.
      </p>
    </form>
  );
}
