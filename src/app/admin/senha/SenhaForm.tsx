"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { validityMsg } from "@/lib/form-validation";
import { PasswordStrength } from "@/components/PasswordStrength";
import { requestPasswordChange, type ChangePasswordState } from "./actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? "Enviando..." : "Enviar link de confirmação"}
    </button>
  );
}

export function SenhaForm() {
  const [state, action] = useActionState<ChangePasswordState, FormData>(
    requestPasswordChange,
    { ok: false },
  );
  const formRef = useRef<HTMLFormElement>(null);
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      setNewPassword("");
    }
  }, [state.ok]);

  return (
    <form ref={formRef} action={action}>
      {state.error && <p className="error">{state.error}</p>}
      {state.ok && (
        <p className="muted" role="status">
          Enviamos um link de confirmação para{" "}
          <strong>{state.maskedEmail}</strong>. A senha só muda depois que você
          confirmar (válido por 1 hora).
        </p>
      )}
      <label htmlFor="current">Senha atual</label>
      <input
        id="current"
        name="current"
        type="password"
        required
        autoComplete="current-password"
        {...validityMsg("Informe a senha atual.")}
      />
      <label htmlFor="password">Nova senha</label>
      <input
        id="password"
        name="password"
        type="password"
        required
        autoComplete="new-password"
        minLength={8}
        {...validityMsg("A nova senha deve ter pelo menos 8 caracteres.")}
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
      />
      <PasswordStrength password={newPassword} />
      <label htmlFor="confirm">Confirme a nova senha</label>
      <input
        id="confirm"
        name="confirm"
        type="password"
        required
        autoComplete="new-password"
        minLength={8}
        {...validityMsg("Repita a nova senha.")}
      />
      <p style={{ marginTop: 20 }}>
        <SubmitButton />
      </p>
    </form>
  );
}
