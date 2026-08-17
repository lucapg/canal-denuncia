"use client";

import type { CSSProperties } from "react";
import { useFormStatus } from "react-dom";

// Botão de envio de formulários com server action: desabilita e troca o
// rótulo enquanto a action está pendente. Precisa estar DENTRO do <form>
// (useFormStatus lê o form pai). Sem className vale o estilo padrão de button.
export function SubmitButton({
  label,
  pendingLabel,
  className,
  style,
}: {
  label: string;
  pendingLabel: string;
  className?: string;
  style?: CSSProperties;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      style={style}
      disabled={pending}
    >
      {pending ? pendingLabel : label}
    </button>
  );
}
