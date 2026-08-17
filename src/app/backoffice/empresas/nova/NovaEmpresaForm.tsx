"use client";

import { useState } from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import {
  cadastrarEmpresa,
  type NovaEmpresaState,
  type NovaEmpresaResult,
} from "./actions";

type RangeOption = { value: number; label: string };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-beacon" disabled={pending}>
      {pending ? "Criando empresa..." : "Criar empresa e enviar convite"}
    </button>
  );
}

// Linha "pronta para copiar" do resultado (formato do docs/onboarding.md):
// input somente leitura + botão que usa a área de transferência.
function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: "block" }}>{label}</label>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          readOnly
          value={value}
          onFocus={(e) => e.currentTarget.select()}
          style={{ flex: 1, fontFamily: "monospace", fontSize: "0.88rem" }}
        />
        <button
          type="button"
          className="btn-secondary btn-compact"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              // Sem clipboard (http antigo): o input já seleciona ao focar.
            }
          }}
        >
          {copied ? "Copiado ✓" : "Copiar"}
        </button>
      </div>
    </div>
  );
}

function ResultPanel({ result }: { result: NovaEmpresaResult }) {
  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Empresa criada</h2>
      <p className="muted" style={{ marginTop: 0 }}>
        {result.status === "TRIAL"
          ? `Conta em TRIAL até ${result.trialEndsAt}. `
          : "Conta criada já ATIVA (sem trial). "}
        Convite para o responsável definir a senha{" "}
        {result.emailSent ? (
          <strong>enviado por e-mail para {result.adminEmail}</strong>
        ) : (
          <strong>
            NÃO enviado (e-mail indisponível) — copie o link de convite abaixo e
            envie você mesmo
          </strong>
        )}
        . O link vale por 48 horas e é de uso único; se expirar, o responsável
        usa &quot;Esqueci minha senha&quot; na tela de login.
      </p>

      <CopyRow label="Link do canal (público)" value={result.channelUrl} />
      <CopyRow label="Link de acompanhamento" value={result.trackUrl} />
      <CopyRow label="Área do admin" value={result.adminUrl} />
      <CopyRow label="E-mail do responsável" value={result.adminEmail} />
      <CopyRow
        label="Convite para definir a senha (48h, uso único)"
        value={result.inviteUrl}
      />

      <p className="muted">
        O aceite do Termo de Adesão <strong>não foi registrado</strong> (não há
        aceite por procuração — mesmo comportamento do onboarding via CLI):
        formalize no contato comercial.
      </p>
      <p
        style={{ marginBottom: 0, display: "flex", gap: 10, flexWrap: "wrap" }}
      >
        <Link
          className="btn btn-secondary btn-compact"
          href={`/backoffice/empresas/${result.companyId}`}
        >
          Abrir a empresa no backoffice
        </Link>
        {/* <a> de propósito: força recarregar a rota e zera o formulário
            (Link para a MESMA rota não remonta o estado do useActionState). */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          className="btn btn-secondary btn-compact"
          href="/backoffice/empresas/nova"
        >
          Cadastrar outra empresa
        </a>
      </p>
    </div>
  );
}

export function NovaEmpresaForm({
  ranges,
  enterprise,
}: {
  ranges: readonly RangeOption[];
  enterprise: RangeOption;
}) {
  const [state, formAction] = useActionState<NovaEmpresaState, FormData>(
    cadastrarEmpresa,
    {},
  );

  if (state.result) return <ResultPanel result={state.result} />;

  return (
    <form className="card" action={formAction}>
      {state.error && <p className="error">{state.error}</p>}

      <h2 style={{ marginTop: 0 }}>Empresa</h2>
      <label htmlFor="companyName">Razão social</label>
      <input id="companyName" name="companyName" required maxLength={200} />

      <label htmlFor="cnpj">CNPJ (opcional)</label>
      <input
        id="cnpj"
        name="cnpj"
        inputMode="numeric"
        placeholder="00.000.000/0000-00"
        maxLength={30}
      />

      <label htmlFor="headcount">Faixa de colaboradores</label>
      <select id="headcount" name="headcount" required defaultValue="">
        <option value="" disabled>
          Selecione a faixa
        </option>
        {ranges.map((r) => (
          <option key={r.value} value={r.value}>
            {r.label} colaboradores
          </option>
        ))}
        <option value={enterprise.value}>
          {enterprise.label} colaboradores (proposta dedicada)
        </option>
      </select>

      <label htmlFor="inicio">Situação inicial</label>
      <select id="inicio" name="inicio" defaultValue="TRIAL" required>
        <option value="TRIAL">Trial de 30 dias (como no self-service)</option>
        <option value="ACTIVE">
          Ativa, sem trial (como no CLI — registre a adesão depois)
        </option>
      </select>

      <h2>Primeiro administrador</h2>
      <p className="muted" style={{ marginTop: 0 }}>
        A pessoa recebe um convite por e-mail para definir a própria senha (link
        de 48h) — ninguém, nem o backoffice, conhece a senha inicial.
      </p>
      <label htmlFor="adminName">Nome</label>
      <input id="adminName" name="adminName" required maxLength={200} />

      <label htmlFor="adminEmail">E-mail</label>
      <input
        id="adminEmail"
        name="adminEmail"
        type="email"
        required
        maxLength={200}
      />

      <label htmlFor="adminSector">Setor (opcional)</label>
      <input
        id="adminSector"
        name="adminSector"
        maxLength={120}
        placeholder="ex.: Recursos Humanos"
      />

      <p style={{ marginTop: 16, marginBottom: 0 }}>
        <SubmitButton />
      </p>
    </form>
  );
}
