"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { validityMsg } from "@/lib/form-validation";
import { PasswordStrength } from "@/components/PasswordStrength";
import { resetPassword, type ResetState } from "./actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? "Salvando..." : "Definir nova senha"}
    </button>
  );
}

export function RedefinirForm({ token }: { token: string }) {
  const [state, action] = useActionState<ResetState, FormData>(resetPassword, {
    ok: false,
  });
  const [password, setPassword] = useState("");

  if (state.ok) {
    return (
      <div className="card">
        <h2>Senha redefinida ✓</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Sua senha foi atualizada. Por segurança, encerramos as sessões
          abertas. Entre novamente com a nova senha.
        </p>
        <p className="stack" style={{ marginTop: 16 }}>
          <Link className="btn btn-beacon" href="/admin/login">
            Ir para o login
          </Link>
        </p>
      </div>
    );
  }

  // Token invalidado (expirado/usado) descoberto no submit: caminho de saída.
  if (state.invalidToken) {
    return (
      <div className="card">
        <h2>Link inválido ou expirado</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          {state.error}
        </p>
        <p className="stack" style={{ marginTop: 16 }}>
          <Link className="btn btn-beacon" href="/admin/recuperar">
            Solicitar novo link
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form className="card" action={action}>
      <h2>Definir nova senha</h2>
      <p className="muted">Escolha uma senha com pelo menos 8 caracteres.</p>
      {state.error && <p className="error">{state.error}</p>}
      <input type="hidden" name="token" value={token} />
      <label htmlFor="password">Nova senha</label>
      <input
        id="password"
        name="password"
        type="password"
        required
        minLength={8}
        maxLength={200}
        autoComplete="new-password"
        {...validityMsg("A senha deve ter pelo menos 8 caracteres.")}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <PasswordStrength password={password} />
      <label htmlFor="confirm">Confirme a nova senha</label>
      <input
        id="confirm"
        name="confirm"
        type="password"
        required
        minLength={8}
        maxLength={200}
        autoComplete="new-password"
        {...validityMsg("Repita a nova senha.")}
      />
      <p style={{ marginTop: 20 }}>
        <SubmitButton />
      </p>
    </form>
  );
}
