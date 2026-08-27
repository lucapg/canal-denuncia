"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { CATEGORIES } from "@/lib/constants";
import { validityMsg } from "@/lib/form-validation";
import { CopyField } from "@/components/CopyField";
import { Turnstile } from "@/components/Turnstile";
import { submitReport, type SubmitState } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError } from "@/components/FormError";
import { Notice } from "@/components/Notice";

const RELATIONS = [
  { value: "COLABORADOR", label: "Colaborador(a)" },
  { value: "EX_COLABORADOR", label: "Ex-colaborador(a)" },
  { value: "FORNECEDOR", label: "Fornecedor / prestador de serviço" },
  { value: "CLIENTE", label: "Cliente" },
  { value: "OUTRO", label: "Outro" },
];

export function ReportForm({
  slug,
  turnstileSiteKey = null,
  unidades,
  unidadeAtualId,
}: {
  slug: string;
  turnstileSiteKey?: string | null;
  // Unidades (canais) da empresa, da mais antiga (matriz/principal) para a
  // mais nova — presentes só quando há mais de uma. O denunciante pode
  // indicar em qual delas o fato aconteceu; o padrão é a unidade do link
  // por onde ele entrou.
  unidades?: { id: string; name: string }[];
  unidadeAtualId?: string;
}) {
  const action = submitReport.bind(null, slug);
  const [state, formAction] = useActionState<SubmitState, FormData>(action, {
    ok: false,
  });
  const [identify, setIdentify] = useState<"anonimo" | "identificar">(
    "anonimo",
  );
  const [credsSaved, setCredsSaved] = useState(false);

  // Data máxima = hoje (fuso local do denunciante): o acontecimento não pode
  // estar no futuro. Evita toISOString(), que usa UTC e erraria perto da meia-noite.
  const now = new Date();
  const maxDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  // Chrome/Android só abrem o calendário ao clicar exatamente no ícone;
  // showPicker() garante que clicar em qualquer parte do campo abra.
  // (No iOS o comportamento nativo já abre; a chamada pode lançar em
  // contextos sem gesto do usuário, por isso o try/catch.)
  const openDatePicker = (e: React.MouseEvent<HTMLInputElement>) => {
    try {
      e.currentTarget.showPicker?.();
    } catch {
      // sem suporte ou sem gesto — o comportamento padrão do input resolve
    }
  };

  if (state.ok && state.result) {
    return (
      <div className="card">
        <h2>Denúncia registrada ✓</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Obrigado pelo relato. Agora guarde os dados abaixo — é com eles que
          você acompanha o caso.
        </p>

        <Notice tipo="warn">
          <strong>⚠️ Atenção: estes dados são exibidos uma única vez.</strong>{" "}
          Anote ou copie o protocolo e a senha agora. Sem eles não é possível
          acompanhar a denúncia nem receber respostas — e, por segurança, não
          conseguimos recuperá-los depois.
        </Notice>

        <CopyField label="Protocolo" value={state.result.protocol} />
        <CopyField label="Senha de acesso" value={state.result.password} />

        <label className="confirm-check" style={{ marginTop: 18 }}>
          <input
            type="checkbox"
            checked={credsSaved}
            onChange={(e) => setCredsSaved(e.target.checked)}
          />{" "}
          Anotei o protocolo e a senha. Entendo que eles não serão mostrados
          novamente.
        </label>

        <p className="stack" style={{ marginTop: 14 }}>
          {credsSaved ? (
            <Link className="btn btn-beacon" href={`/c/${slug}/acompanhar`}>
              Acompanhar minha denúncia
            </Link>
          ) : (
            <span className="btn btn-beacon btn-disabled" aria-disabled="true">
              Acompanhar minha denúncia
            </span>
          )}
        </p>
        {!credsSaved && (
          <p className="muted" style={{ fontSize: "0.85rem", marginTop: 4 }}>
            Marque a confirmação acima para continuar.
          </p>
        )}
      </div>
    );
  }

  return (
    <form className="card" action={formAction}>
      <h2>Registrar denúncia</h2>
      <p className="muted">
        Não coletamos seu IP nem qualquer dado que possa identificá-lo. O
        preenchimento é totalmente anônimo, salvo se você optar por se
        identificar.
      </p>

      <FormError error={state.error} />

      <label htmlFor="category">Categoria *</label>
      <select
        id="category"
        name="category"
        required
        defaultValue=""
        {...validityMsg("Selecione uma categoria.")}
      >
        <option value="" disabled>
          Selecione...
        </option>
        {CATEGORIES.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>

      <label htmlFor="description">Descrição do ocorrido *</label>
      <textarea
        id="description"
        name="description"
        required
        minLength={20}
        placeholder="Descreva o que aconteceu, com o máximo de detalhes possível."
        {...validityMsg("Descreva o ocorrido com pelo menos 20 caracteres.")}
      />

      {unidades && unidades.length > 1 && (
        <>
          <label htmlFor="unidadeId">Em qual unidade aconteceu?</label>
          <select id="unidadeId" name="unidadeId" defaultValue={unidadeAtualId}>
            {unidades.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
          <p className="muted" style={{ fontSize: "0.85rem" }}>
            A unidade indicada fica registrada no caso, visível à empresa, e
            ajuda no encaminhamento. Em uma unidade com poucas pessoas,
            indicá-la pode estreitar quem poderia ter relatado — se preferir,
            deixe como está.
          </p>
        </>
      )}

      <div className="row">
        <div>
          <label htmlFor="incidentDate">Data aproximada</label>
          <input
            id="incidentDate"
            name="incidentDate"
            type="date"
            max={maxDate}
            onClick={openDatePicker}
          />
        </div>
        <div>
          <label htmlFor="location">Local aproximado</label>
          <input
            id="location"
            name="location"
            type="text"
            placeholder="Ex.: setor de produção"
          />
        </div>
      </div>

      <label htmlFor="relation">
        Qual a sua relação com a empresa? (opcional)
      </label>
      <select id="relation" name="relation" defaultValue="">
        <option value="">Prefiro não informar</option>
        {RELATIONS.map((r) => (
          <option key={r.value} value={r.value}>
            {r.label}
          </option>
        ))}
      </select>

      {/* Detalhes opcionais, recolhidos por padrão: o formulário continua
          curto para quem só quer relatar, sem perder quem tem mais a dizer. */}
      <details className="optional-details">
        <summary>Detalhes que ajudam a apuração (opcional)</summary>
        <label htmlFor="witnesses">Testemunhas</label>
        <textarea
          id="witnesses"
          name="witnesses"
          rows={2}
          maxLength={2000}
          placeholder="Quem presenciou ou pode confirmar o ocorrido?"
        />
        <label htmlFor="evidence">Evidências</label>
        <textarea
          id="evidence"
          name="evidence"
          rows={2}
          maxLength={2000}
          placeholder="Existem documentos, mensagens ou registros? Onde podem ser encontrados?"
        />
        <p className="muted" style={{ fontSize: "0.85rem" }}>
          Importante: não remova nem manuseie provas — apenas indique onde
          estão. Isso preserva a apuração.
        </p>
        <label htmlFor="attachments">
          Arquivos (prints, fotos, documentos)
        </label>
        <input
          id="attachments"
          name="attachments"
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
        />
        <p className="muted" style={{ fontSize: "0.85rem" }}>
          Até 5 arquivos de 5 MB cada, 15 MB no total (JPG, PNG ou PDF),
          guardados criptografados e{" "}
          <strong>excluídos automaticamente após 1 ano</strong>. Atenção: fotos
          podem conter metadados (como localização) — se quiser anonimato total,
          prefira prints ou remova os metadados antes de enviar.
        </p>
      </details>

      <label htmlFor="identify">Identificação</label>
      <select
        id="identify"
        name="identify"
        value={identify}
        onChange={(e) =>
          setIdentify(e.target.value as "anonimo" | "identificar")
        }
      >
        <option value="anonimo">Permanecer anônimo</option>
        <option value="identificar">Quero me identificar</option>
      </select>

      {identify === "identificar" && (
        <>
          <label htmlFor="identityName">Nome *</label>
          <input
            id="identityName"
            name="identityName"
            type="text"
            required
            placeholder="Seu nome"
            {...validityMsg("Informe seu nome.")}
          />

          <div className="row">
            <div>
              <label htmlFor="identityEmail">E-mail (opcional)</label>
              <input
                id="identityEmail"
                name="identityEmail"
                type="email"
                placeholder="voce@exemplo.com"
                {...validityMsg("Informe um e-mail válido.")}
              />
            </div>
            <div>
              <label htmlFor="identityPhone">Telefone (opcional)</label>
              <input
                id="identityPhone"
                name="identityPhone"
                type="tel"
                placeholder="(00) 00000-0000"
              />
            </div>
          </div>
        </>
      )}

      <Turnstile siteKey={turnstileSiteKey} />

      <p style={{ marginTop: 20 }}>
        <SubmitButton
          label="Enviar denúncia"
          pendingLabel="Enviando..."
          className="btn-beacon"
        />
      </p>
    </form>
  );
}
