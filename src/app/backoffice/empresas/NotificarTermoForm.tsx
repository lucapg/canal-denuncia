"use client";

import { useActionState } from "react";
import type { ReactNode } from "react";
import { Notice } from "@/components/Notice";
import {
  notificarTermoDesatualizado,
  type NotificarTermoState,
} from "./actions";

// Botão "Notificar administradores das empresas desatualizadas" e o resultado
// do envio. As contagens vêm no estado devolvido pela action (Fase 2 §6);
// antes voltavam na URL (?termo=notificado&enviados=…&falhas=…&puladas=…).
//
// `children` é o parágrafo explicativo montado no servidor (números do
// levantamento das empresas), que fica entre o aviso e o botão — a mesma
// ordem de antes.
export function NotificarTermoForm({
  desabilitado,
  children,
}: {
  desabilitado: boolean;
  children: ReactNode;
}) {
  const [state, formAction] = useActionState<NotificarTermoState, FormData>(
    notificarTermoDesatualizado,
    {},
  );
  const resultado = state.ok ? state.result : undefined;
  return (
    <>
      {resultado && (
        <Notice role="status">
          Aviso do Termo {resultado.versao}:{" "}
          <strong>{resultado.enviados}</strong> e-mail(s) enviado(s),{" "}
          <strong>{resultado.falhas}</strong> falha(s)
          {resultado.puladas > 0
            ? `, ${resultado.puladas} empresa(s) já notificada(s) antes (puladas)`
            : ""}
          .
          {resultado.falhas > 0 && resultado.semChaveBrevo
            ? " Sem BREVO_API_KEY neste ambiente — nenhum e-mail sai de verdade."
            : ""}
        </Notice>
      )}
      {children}
      <form action={formAction}>
        <button
          type="submit"
          className="btn btn-beacon btn-compact"
          disabled={desabilitado}
        >
          Notificar administradores das empresas desatualizadas
        </button>
      </form>
    </>
  );
}
