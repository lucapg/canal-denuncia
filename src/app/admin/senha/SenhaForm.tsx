"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { validityMsg } from "@/lib/form-validation";
import { PasswordStrength } from "@/components/PasswordStrength";
import { requestPasswordChange, type ChangePasswordState } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError } from "@/components/FormError";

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
      <FormError error={state.error} />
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
        <SubmitButton
          label="Enviar link de confirmação"
          pendingLabel="Enviando..."
        />
      </p>
    </form>
  );
}
