"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { uploadLogo, type BrandingState } from "./actions";

function SubmitButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? pendingLabel : label}
    </button>
  );
}

export function LogoForm() {
  const [state, action] = useActionState<BrandingState, FormData>(uploadLogo, {});

  return (
    <form action={action}>
      {state.error && <p className="error">{state.error}</p>}
      {state.ok && <p className="muted">Logo atualizado com sucesso.</p>}
      <label htmlFor="logo">Arquivo do logo</label>
      <input
        id="logo"
        name="logo"
        type="file"
        required
        accept="image/png,image/jpeg,image/webp"
      />
      <p className="muted" style={{ fontSize: "0.88rem" }}>
        PNG, JPEG ou WebP, até 300 KB. SVG não é aceito por segurança. O tipo do
        arquivo é verificado no servidor.
      </p>
      <p style={{ marginTop: 16 }}>
        <SubmitButton label="Enviar logo" pendingLabel="Enviando..." />
      </p>
    </form>
  );
}
