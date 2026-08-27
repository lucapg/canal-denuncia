"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { validityMsg } from "@/lib/form-validation";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError } from "@/components/FormError";
import {
  cadastrarFilial,
  removerUnidade,
  salvarUnidade,
  type UnidadeActionState,
} from "./actions";

// Formulários client do cadastro de unidades. Só o papel ADMIN os recebe (a
// página nem os renderiza para GESTOR); a regra vale de novo no servidor
// (domínio src/lib/empresa/unidades.ts).

const CNPJ_PROPS = {
  placeholder: "00.000.000/0000-00",
  maxLength: 18,
  autoComplete: "off",
  inputMode: "numeric",
} as const;

export function FormNovaFilial() {
  const [state, action] = useActionState<UnidadeActionState, FormData>(
    cadastrarFilial,
    {},
  );
  const formRef = useRef<HTMLFormElement>(null);

  // Limpa o formulário após um cadastro bem-sucedido.
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state.ok]);

  return (
    <form ref={formRef} action={action}>
      <FormError error={state.error} />
      {state.ok && (
        <p className="muted">
          Filial cadastrada. O endereço público dela já aparece na lista acima e
          na página de Divulgação (link, QR code e cartaz).
        </p>
      )}
      <label htmlFor="filial-nome">Nome da filial</label>
      <input
        id="filial-nome"
        name="nome"
        required
        minLength={2}
        maxLength={80}
        placeholder="Ex.: Filial Campinas"
        {...validityMsg("Informe o nome da filial (entre 2 e 80 caracteres).")}
      />
      <label htmlFor="filial-cnpj">CNPJ da filial (opcional)</label>
      <input id="filial-cnpj" name="cnpj" {...CNPJ_PROPS} />
      <p className="muted" style={{ fontSize: "0.88rem" }}>
        O contrato do canal é um só, pelo CNPJ da matriz — as filiais
        compartilham a raiz do CNPJ da matriz (os 8 primeiros dígitos). Grupo
        econômico com CNPJs de raiz distinta contrata por proposta dedicada:
        fale com o comercial. A filial ganha um endereço público próprio,
        gerado automaticamente.
      </p>
      <p style={{ marginTop: 20 }}>
        <SubmitButton label="Cadastrar filial" pendingLabel="Cadastrando..." />
      </p>
    </form>
  );
}

// Ações de uma linha da tabela: Editar (nome + CNPJ; o endereço público nunca
// muda) e Excluir (confirmação em duas etapas, como a exclusão de usuários —
// sem window.confirm). A matriz não mostra Excluir; as demais regras (unidade
// com denúncias etc.) respondem do servidor com a mensagem na própria linha.
export function AcoesDaUnidade({
  unidadeId,
  nome,
  cnpj,
  principal,
}: {
  unidadeId: string;
  nome: string;
  cnpj: string | null;
  principal: boolean;
}) {
  const [modo, setModo] = useState<"fechado" | "editando" | "excluindo">(
    "fechado",
  );
  const [salvarState, salvarAction] = useActionState<
    UnidadeActionState,
    FormData
  >(salvarUnidade, {});
  const [removerState, removerAction] = useActionState<
    UnidadeActionState,
    FormData
  >(removerUnidade, {});

  // Fecha o formulário de edição quando o servidor confirma o salvamento.
  useEffect(() => {
    if (salvarState.ok) setModo("fechado");
  }, [salvarState.ok]);

  const btnCompacto = { padding: "6px 12px", fontSize: "0.85rem" } as const;

  if (modo === "editando") {
    return (
      <form
        action={salvarAction}
        style={{ display: "grid", gap: 6, minWidth: 240 }}
      >
        <input type="hidden" name="unidadeId" value={unidadeId} />
        <label htmlFor={`nome-${unidadeId}`} style={{ marginTop: 0 }}>
          Nome
        </label>
        <input
          id={`nome-${unidadeId}`}
          name="nome"
          defaultValue={nome}
          required
          minLength={2}
          maxLength={80}
          {...validityMsg(
            "Informe o nome da unidade (entre 2 e 80 caracteres).",
          )}
        />
        <label htmlFor={`cnpj-${unidadeId}`}>CNPJ (opcional)</label>
        <input
          id={`cnpj-${unidadeId}`}
          name="cnpj"
          defaultValue={cnpj ?? ""}
          {...CNPJ_PROPS}
        />
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <SubmitButton
            label="Salvar"
            pendingLabel="Salvando..."
            style={btnCompacto}
          />
          <button
            type="button"
            className="btn-secondary"
            style={btnCompacto}
            onClick={() => setModo("fechado")}
          >
            Cancelar
          </button>
        </div>
        {salvarState.error && (
          <span className="error" role="alert">
            {salvarState.error}
          </span>
        )}
      </form>
    );
  }

  if (modo === "excluindo") {
    return (
      <form
        action={removerAction}
        style={{
          display: "inline-flex",
          gap: 6,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <input type="hidden" name="unidadeId" value={unidadeId} />
        <SubmitButton
          label="Confirmar exclusão"
          pendingLabel="Excluindo..."
          className="btn-danger"
          style={btnCompacto}
        />
        <button
          type="button"
          className="btn-secondary"
          style={btnCompacto}
          onClick={() => setModo("fechado")}
        >
          Cancelar
        </button>
        {removerState.error && (
          <span className="error" role="alert" style={{ display: "block" }}>
            {removerState.error}
          </span>
        )}
      </form>
    );
  }

  return (
    <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
      <button
        type="button"
        className="btn-secondary"
        style={btnCompacto}
        onClick={() => setModo("editando")}
        aria-label={`Editar unidade ${nome}`}
      >
        Editar
      </button>
      {!principal && (
        <button
          type="button"
          className="btn-danger"
          style={btnCompacto}
          onClick={() => setModo("excluindo")}
          aria-label={`Excluir unidade ${nome}`}
        >
          Excluir
        </button>
      )}
    </div>
  );
}
