"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  updateAccentColor,
  uploadLogo,
  type BrandingState,
} from "./actions";

function SubmitButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? pendingLabel : label}
    </button>
  );
}

// Cor de destaque: o seletor visual e o campo de texto ficam sincronizados;
// o que é enviado ao servidor é o hex do campo de texto (validado por zod lá).
export function ColorForm({ initialColor }: { initialColor: string | null }) {
  const [state, action] = useActionState<BrandingState, FormData>(
    updateAccentColor,
    {},
  );
  const [color, setColor] = useState(initialColor ?? "#f6a821");

  // O input type=color só aceita hex completo; o de texto aceita digitação
  // parcial (a validação final é do servidor).
  const validHex = /^#[0-9a-fA-F]{6}$/.test(color);

  return (
    <form action={action}>
      {state.error && <p className="error">{state.error}</p>}
      {state.ok && <p className="muted">Cor salva com sucesso.</p>}
      <label htmlFor="accentColorPicker">Cor de destaque</label>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <input
          id="accentColorPicker"
          type="color"
          value={validHex ? color : "#f6a821"}
          onChange={(e) => setColor(e.target.value)}
          style={{ width: 52, height: 44, padding: 4, flex: "0 0 auto" }}
          aria-label="Seletor visual de cor"
        />
        <input
          id="accentColor"
          name="accentColor"
          type="text"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          placeholder="#f6a821"
          maxLength={7}
          style={{ maxWidth: 140 }}
          aria-label="Cor em hexadecimal"
        />
        <SubmitButton label="Salvar cor" pendingLabel="Salvando..." />
      </div>
      <p className="muted" style={{ fontSize: "0.88rem", marginTop: 8 }}>
        Formato hexadecimal, ex.: <code>#0a7d4f</code>. A cor é aplicada no
        botão de envio e nos destaques da página pública do canal.
      </p>
    </form>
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
