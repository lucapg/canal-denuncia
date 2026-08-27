"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { validityMsg } from "@/lib/form-validation";
import { isValidCnpj } from "@/lib/signup/cnpj";
import { HEADCOUNT_RANGES, ENTERPRISE_HEADCOUNT } from "@/lib/billing/plans";
import { BRAND } from "@/lib/brand";
import { Turnstile } from "@/components/Turnstile";
import { submitSignup, type SignupState } from "./actions";
import { SuccessPanel } from "./SuccessPanel";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError } from "@/components/FormError";
import { Notice } from "@/components/Notice";

// Máscara leve de CNPJ enquanto o usuário digita (só apresentação; o servidor
// revalida e formata pelo formatCnpj/isValidCnpj).
function maskCnpj(value: string): string {
  const d = value.replace(/\D+/g, "").slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

type LookupStatus = "idle" | "loading" | "found" | "notFound" | "unavailable";

export function SignupForm({
  turnstileSiteKey = null,
  defaultHeadcount = null,
  intendedCycle = "mensal",
  avisoVigenciaTermo = null,
}: {
  turnstileSiteKey?: string | null;
  // Declaração do parecer 4 §3.2.B, montada pela página (server): aparece só
  // enquanto a versão publicada do Termo aguarda vigência (aviso prévio da
  // cláusula 12.2) — quem adere manifesta ciência da versão futura desde logo.
  avisoVigenciaTermo?: string | null;
  // Pré-seleção vinda do CTA por faixa da landing (?faixa=), já validada
  // pela página contra HEADCOUNT_RANGE_VALUES.
  defaultHeadcount?: number | null;
  // Ciclo da oferta clicada (?ciclo=) — segue num campo oculto e vira
  // Company.intendedBillingCycle no provisionamento.
  intendedCycle?: "mensal" | "anual";
}) {
  const [state, formAction] = useActionState<SignupState, FormData>(
    submitSignup,
    {
      ok: false,
    },
  );
  const [cnpj, setCnpj] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [lookupStatus, setLookupStatus] = useState<LookupStatus>("idle");
  const [situacao, setSituacao] = useState<string | null>(null);
  // "2000 ou mais" não tem self-service: troca o envio pelo fale conosco.
  const [isEnterprise, setIsEnterprise] = useState(false);
  // Último valor autopreenchido: só sobrescrevemos a razão social se o campo
  // estiver vazio ou ainda com o valor que nós mesmos colocamos.
  const autoFilledRef = useRef<string | null>(null);
  // Declaração de representante legal: o submit abre o diálogo (depois da
  // validação nativa dos campos); só o "Confirmo" envia de fato. O servidor
  // exige o campo legalRep de qualquer forma (signupSchema).
  const formRef = useRef<HTMLFormElement>(null);
  const [repDialogOpen, setRepDialogOpen] = useState(false);
  const [legalRepConfirmed, setLegalRepConfirmed] = useState(false);

  function confirmLegalRep() {
    // flushSync garante que o hidden legalRep="on" já esteja no DOM quando o
    // requestSubmit dispara — sem ele, o form seria serializado sem o campo.
    flushSync(() => {
      setLegalRepConfirmed(true);
      setRepDialogOpen(false);
    });
    formRef.current?.requestSubmit();
  }

  // Consulta a BrasilAPI assim que o CNPJ digitado fica válido e preenche a
  // razão social automaticamente. Sem debounce: só dispara com CNPJ completo.
  useEffect(() => {
    if (!isValidCnpj(cnpj)) {
      setLookupStatus("idle");
      setSituacao(null);
      return;
    }

    const controller = new AbortController();
    setLookupStatus("loading");
    setSituacao(null);

    fetch(`/api/cnpj?cnpj=${cnpj.replace(/\D+/g, "")}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(
        (data: {
          available?: boolean;
          found?: boolean;
          razaoSocial?: string;
          situacao?: string | null;
        }) => {
          if (!data.available) {
            setLookupStatus("unavailable");
            return;
          }
          if (!data.found || !data.razaoSocial) {
            setLookupStatus("notFound");
            return;
          }
          setLookupStatus("found");
          setSituacao(data.situacao ?? null);
          setCompanyName((current) => {
            const untouched =
              current.trim() === "" || current === autoFilledRef.current;
            if (!untouched) return current;
            autoFilledRef.current = data.razaoSocial!;
            return data.razaoSocial!;
          });
        },
      )
      .catch(() => {
        if (!controller.signal.aborted) setLookupStatus("unavailable");
      });

    return () => controller.abort();
  }, [cnpj]);

  // Double opt-in: cadastro criado, aguardando o clique no link de verificação.
  if (state.ok && state.pending) {
    return (
      <div className="card">
        <h2>Verifique seu e-mail ✉️</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Enviamos um link de confirmação para <strong>{state.email}</strong>.
          Clique nele para ativar o seu canal de denúncias. O link vale por 24
          horas.
        </p>
        <Notice>
          Não recebeu? Confira a caixa de spam. Se precisar, você pode{" "}
          <Link href="/comecar">refazer o cadastro</Link> para reenviar o link.
        </Notice>
      </div>
    );
  }

  // Provisionamento direto (sem verificação de e-mail): mostra as credenciais.
  if (state.ok && state.result) {
    return <SuccessPanel r={state.result} />;
  }

  return (
    <form
      ref={formRef}
      className="card"
      action={formAction}
      onSubmit={(e) => {
        if (!legalRepConfirmed) {
          e.preventDefault();
          setRepDialogOpen(true);
        }
      }}
    >
      <h2>Crie seu canal grátis</h2>
      <p className="muted">
        O canal fica pronto na hora, com 30 dias grátis para testar com o canal
        de verdade no ar — sem pedir cartão nem qualquer dado de pagamento.
      </p>

      <FormError error={state.error} />

      {/* Contrato único pela matriz: o cadastro pede só o CNPJ dela — as
          filiais entram depois, como unidades no painel. */}
      <label htmlFor="cnpj">CNPJ da matriz *</label>
      <input
        id="cnpj"
        name="cnpj"
        type="text"
        required
        inputMode="numeric"
        value={cnpj}
        onChange={(e) => setCnpj(maskCnpj(e.target.value))}
        placeholder="00.000.000/0000-00"
        {...validityMsg("Informe o CNPJ da matriz.")}
      />
      {lookupStatus === "loading" && (
        <p className="muted" style={{ marginTop: 4 }}>
          Consultando CNPJ na Receita Federal...
        </p>
      )}
      {lookupStatus === "notFound" && (
        <p className="muted" style={{ marginTop: 4 }}>
          CNPJ ainda não consta na base pública da Receita — normal para
          empresas recém-abertas (a base atualiza com atraso). Confira os
          números e, se estiverem certos, siga com o cadastro digitando a razão
          social abaixo.
        </p>
      )}
      {lookupStatus === "found" && situacao && situacao !== "ATIVA" && (
        <p className="error" style={{ marginTop: 4 }}>
          Este CNPJ consta como {situacao} na Receita Federal.
        </p>
      )}

      <label htmlFor="companyName">Razão social *</label>
      {/* Preenchida automaticamente pela Receita (via CNPJ) e somente leitura.
          Libera edição quando a consulta está indisponível E quando o CNPJ
          não consta na base pública (empresa recém-aberta: a BrasilAPI
          atualiza com atraso) — sem isso, esses cadastros travariam. O
          servidor sobrescreve com a razão social oficial sempre que a
          consulta encontra o CNPJ. */}
      <input
        id="companyName"
        name="companyName"
        type="text"
        required
        minLength={2}
        maxLength={200}
        value={companyName}
        readOnly={lookupStatus !== "unavailable" && lookupStatus !== "notFound"}
        onChange={(e) => setCompanyName(e.target.value)}
        placeholder="Preenchida automaticamente pelo CNPJ"
        style={
          lookupStatus !== "unavailable" && lookupStatus !== "notFound"
            ? { background: "#f4f6f8", cursor: "default" }
            : undefined
        }
        {...validityMsg("Informe a razão social da empresa.")}
      />
      {(lookupStatus === "unavailable" || lookupStatus === "notFound") && (
        <p className="muted" style={{ marginTop: 4 }}>
          Digite a razão social exatamente como no cartão CNPJ.
        </p>
      )}

      <div className="row">
        <div>
          <label htmlFor="adminName">Nome do responsável *</label>
          <input
            id="adminName"
            name="adminName"
            type="text"
            required
            minLength={2}
            maxLength={200}
            placeholder="Quem vai gerir o canal"
            {...validityMsg("Informe o nome do responsável.")}
          />
        </div>
        <div>
          <label htmlFor="adminEmail">E-mail do responsável *</label>
          <input
            id="adminEmail"
            name="adminEmail"
            type="email"
            required
            maxLength={200}
            placeholder="responsavel@empresa.com"
            {...validityMsg("Informe um e-mail válido.")}
          />
        </div>
      </div>

      <div className="row">
        <div>
          <label htmlFor="phone">Telefone *</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            required
            minLength={8}
            maxLength={50}
            placeholder="(00) 00000-0000"
            {...validityMsg("Informe um telefone de contato.")}
          />
        </div>
        <div>
          <label htmlFor="headcount">Nº de colaboradores *</label>
          <select
            id="headcount"
            name="headcount"
            required
            defaultValue={
              defaultHeadcount != null ? String(defaultHeadcount) : ""
            }
            onChange={(e) =>
              setIsEnterprise(
                e.target.value === String(ENTERPRISE_HEADCOUNT.value),
              )
            }
            {...validityMsg("Selecione a faixa de colaboradores.")}
          >
            <option value="" disabled>
              Selecione a faixa...
            </option>
            {HEADCOUNT_RANGES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
            <option value={ENTERPRISE_HEADCOUNT.value}>
              {ENTERPRISE_HEADCOUNT.label}
            </option>
          </select>
          <p className="muted" style={{ marginTop: 4 }}>
            Conta a soma de colaboradores de todas as unidades — matriz e
            filiais.
          </p>
        </div>
      </div>

      {/* Ciclo pretendido (oferta clicada na landing): segue com o cadastro e
          vira Company.intendedBillingCycle — a contratação em si acontece
          depois do teste, e o ciclo pode ser trocado lá. */}
      <input type="hidden" name="ciclo" value={intendedCycle} />
      {intendedCycle === "anual" && !isEnterprise && (
        <p className="muted" style={{ marginTop: 10, fontSize: "0.88rem" }}>
          Oferta escolhida: <strong>anual</strong> (paga 10 meses, usa 12) —
          você confirma na contratação, depois dos 30 dias grátis.
        </p>
      )}

      {isEnterprise ? (
        // Sem self-service a partir de 2000 colaboradores: o servidor também
        // rejeita esse valor (fora de HEADCOUNT_RANGE_VALUES).
        <div className="card" style={{ marginTop: 16 }}>
          <p style={{ marginTop: 0 }}>
            Para empresas com 2000 ou mais colaboradores, fazemos uma proposta
            com onboarding dedicado — fale com a gente e retornamos rápido.
          </p>
          <a
            className="btn btn-beacon"
            href={`mailto:${BRAND.contactEmail}?subject=${encodeURIComponent(
              "Canal para empresa com 2000 ou mais colaboradores",
            )}`}
          >
            Fale conosco
          </a>
        </div>
      ) : (
        <>
          <label className="confirm-check" style={{ marginTop: 16 }}>
            <input type="checkbox" name="acceptTerms" required /> Li e aceito o{" "}
            <Link
              href="/termos"
              target="_blank"
              onClick={(e) => e.stopPropagation()}
            >
              Termo de Adesão
            </Link>
            , o{" "}
            <Link
              href="/dpa"
              target="_blank"
              onClick={(e) => e.stopPropagation()}
            >
              Acordo de Tratamento de Dados (DPA)
            </Link>{" "}
            e a{" "}
            <Link
              href="/privacidade"
              target="_blank"
              onClick={(e) => e.stopPropagation()}
            >
              Política de Privacidade
            </Link>
            .
          </label>

          {avisoVigenciaTermo && (
            <p className="muted" style={{ fontSize: "0.85rem", marginTop: 6 }}>
              {avisoVigenciaTermo}
            </p>
          )}

          <Turnstile siteKey={turnstileSiteKey} />

          <input
            type="hidden"
            name="legalRep"
            value={legalRepConfirmed ? "on" : ""}
          />

          <p style={{ marginTop: 20 }}>
            <SubmitButton
              label="Criar meu canal grátis"
              pendingLabel="Criando seu canal..."
              className="btn-beacon"
            />
          </p>

          {repDialogOpen && (
            <div
              className="rep-overlay"
              onClick={() => setRepDialogOpen(false)}
            >
              <div
                className="rep-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="rep-dialog-title"
                onClick={(e) => e.stopPropagation()}
              >
                <h3 id="rep-dialog-title">Antes de criar o canal</h3>
                <p>
                  Você confirma que é <strong>representante legal</strong> da
                  empresa informada — ou que um dos representantes legais o
                  autorizou a fazer este cadastro em nome dela?
                </p>
                <p className="muted rep-dialog-note">
                  Essa declaração fica registrada na trilha de auditoria junto
                  com o aceite do Termo de Adesão.
                </p>
                <div className="rep-dialog-actions">
                  <button
                    type="button"
                    className="btn-beacon"
                    onClick={confirmLegalRep}
                  >
                    Confirmo, criar o canal
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setRepDialogOpen(false)}
                  >
                    Voltar e revisar
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </form>
  );
}
