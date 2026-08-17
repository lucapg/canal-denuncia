"use client";

import { useActionState } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { ActionState } from "@/lib/action-state";
import { FormError } from "@/components/FormError";
import { Notice } from "@/components/Notice";

// Formulário com server action cujo resultado volta em ESTADO
// (`useActionState` + `ActionState`), não na URL — Fase 2 §6: mensagem em
// query string vaza no histórico do navegador e no cabeçalho Referer, e
// reaparece a cada recarga/compartilhamento do link.
//
// Os CAMPOS continuam vindo do componente de servidor, como `children`: só o
// <form> e as mensagens moram no cliente, então a página segue montando os
// campos com dados e helpers do servidor (nada de módulo de servidor no
// bundle do navegador).
//
// A action devolve a mensagem de sucesso em `result` (texto pronto, definido
// no servidor) e a de recusa em `error`. `ocultarFormulario` é para o caso em
// que a ação torna o próprio formulário sem sentido (revogar um relatório):
// o componente continua montado — e por isso o aviso continua na tela — mas
// só mostra a mensagem.

type AcaoComAviso = (
  anterior: ActionState<string>,
  formData: FormData,
) => Promise<ActionState<string>>;

export function FormComAviso({
  acao,
  className,
  style,
  avisoStyle,
  ocultarFormulario = false,
  children,
}: {
  acao: AcaoComAviso;
  className?: string;
  style?: CSSProperties;
  avisoStyle?: CSSProperties;
  ocultarFormulario?: boolean;
  children: ReactNode;
}) {
  const [state, formAction] = useActionState<ActionState<string>, FormData>(
    acao,
    {},
  );
  // Sucesso e recusa nunca coexistem (o estado é substituído a cada envio).
  const aviso =
    state.ok && state.result ? (
      <Notice role="status">{state.result}</Notice>
    ) : state.error ? (
      <FormError error={state.error} />
    ) : null;
  return (
    <>
      {!ocultarFormulario && (
        <form action={formAction} className={className} style={style}>
          {children}
        </form>
      )}
      {/* O invólucro só existe quando há mensagem: em contêiner flex (a linha
          de ações de cada emissão) um <div> vazio viraria item com gap. */}
      {aviso && <div style={avisoStyle ?? { marginTop: 12 }}>{aviso}</div>}
    </>
  );
}
