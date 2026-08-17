"use client";

import { useActionState } from "react";
import type { ReactNode } from "react";
import type { ActionState } from "@/lib/action-state";
import { CopyField } from "@/components/CopyField";
import { FormError } from "@/components/FormError";
import { Notice } from "@/components/Notice";
import {
  emitirRelatorioFiscalizacao,
  type AvisoEmissao,
} from "./relatorios/actions";

// Formulário de emissão do relatório de verificação: os CAMPOS vêm prontos do
// componente de servidor (`children` — eles usam rótulos e helpers do módulo
// src/lib/relatorio-fiscalizacao, que não pode ir para o bundle do
// navegador); aqui ficam só o <form>, o estado da action e o aviso.
//
// O aviso de sucesso (código, link público e downloads) era montado pela
// página a partir de `?msg=rel-emitido&rid=…`; agora vem da própria action,
// em `result`, com os textos já formatados no servidor (Fase 2 §6).

function downloadHref(
  companyId: string,
  rid: string,
  formato: "pdf" | "csv",
): string {
  return `/backoffice/empresas/${companyId}/relatorios/${rid}/${formato}`;
}

function NoticeEmissao({ aviso }: { aviso: AvisoEmissao }) {
  return (
    <Notice style={{ marginTop: 16 }} role="status">
      <p style={{ marginTop: 0 }}>
        <strong>Relatório de verificação emitido</strong> — {aviso.totalCasos}{" "}
        caso(s) no período {aviso.periodoInicioBR} a {aviso.periodoFimBR}. A
        emissão foi registrada na trilha de auditoria da empresa.
      </p>
      <CopyField label="Código de verificação" value={aviso.codigo} />
      <CopyField
        label="Link público de verificação"
        value={aviso.urlVerificacao}
      />
      <p
        style={{
          marginBottom: 0,
          marginTop: 12,
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <a
          className="btn btn-beacon btn-compact"
          href={downloadHref(aviso.companyId, aviso.id, "pdf")}
        >
          Baixar PDF
        </a>
        <a
          className="btn btn-secondary btn-compact"
          href={downloadHref(aviso.companyId, aviso.id, "csv")}
        >
          Baixar CSV
        </a>
        <a
          className="btn btn-secondary btn-compact"
          href={`/verificar/${aviso.codigo}`}
        >
          Abrir /verificar
        </a>
      </p>
    </Notice>
  );
}

export function FormEmissaoRelatorio({ children }: { children: ReactNode }) {
  const [state, formAction] = useActionState<
    ActionState<AvisoEmissao>,
    FormData
  >(emitirRelatorioFiscalizacao, {});
  return (
    <>
      <form action={formAction}>{children}</form>
      {state.ok && state.result && <NoticeEmissao aviso={state.result} />}
      <FormError error={state.error} />
    </>
  );
}
