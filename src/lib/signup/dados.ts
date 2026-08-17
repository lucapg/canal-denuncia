// Dados do cadastro self-service: leitura do formulário (Zod), normalização
// (CNPJ formatado, telefone, ciclo pretendido) e enriquecimento com a Receita
// (BrasilAPI). O produto é um `CadastroPronto` — o MESMO objeto que o fluxo A
// provisiona na hora, que o fluxo B guarda em PendingSignup e que a
// confirmação do e-mail reconstrói para provisionar (src/lib/signup/pendente.ts).

import { signupSchema } from "@/lib/validation";
import { formatCnpj } from "@/lib/signup/cnpj";
import { lookupCnpj } from "@/lib/signup/brasilapi";
import { planFromHeadcount } from "@/lib/billing/plans";
import { CURRENT_TERMS_VERSION } from "@/lib/termo/versoes";
import { primeiroErro } from "@/lib/action-guards";
import { sinaisDeCadastro } from "@/lib/signup/sinais";

// Versão vigente do Termo de Adesão: fonte única em src/lib/termo/versoes.ts
// (TERMS_HISTORY + CURRENT_TERMS_VERSION) — fica gravada no aceite de cada
// empresa. O histórico de mudanças (v6 reivindicação, v7 razão social/foro,
// v8 carência sem juros, v9 revisão do advogado, v10 cláusula de alterações)
// vive lá, com resumo por versão. Como publicar uma versão nova:
// docs/termos-versionamento.md.
export const TERMS_VERSION = CURRENT_TERMS_VERSION;

// Cadastro validado e normalizado, ainda sem a Receita.
export type CadastroLido = {
  companyName: string;
  // Sempre formatado ("00.000.000/0000-00") — é assim que Company.cnpj guarda.
  cnpj: string;
  // Dígitos como vieram (a BrasilAPI aceita com ou sem máscara).
  cnpjInformado: string;
  adminName: string;
  adminEmail: string;
  phone?: string;
  headcount: number;
  plan: string;
  termsVersion: string;
  // Ciclo pretendido (oferta clicada na landing, campo oculto do formulário).
  // Só intenção declarada — a adesão registrada é outra coluna
  // (billingCycle). Qualquer valor fora de "anual" cai no default mensal.
  intendedBillingCycle: string;
};

// Cadastro pronto para provisionar: o de cima mais os sinais da Receita.
// cnpjSituacao ausente = Receita não consultada na hora (indisponível ou
// CNPJ não encontrado) => sinal "revisar" no backoffice.
export type CadastroPronto = Omit<
  CadastroLido,
  "cnpjInformado" | "intendedBillingCycle"
> & {
  cnpjPorte?: string;
  cnpjCapitalSocial?: number;
  cnpjSituacao?: string;
  // Opcional porque pendentes antigos (antes da coluna) não têm o ciclo.
  intendedBillingCycle?: string;
};

export type Leitura =
  { ok: true; dados: CadastroLido } | { ok: false; error: string };

// Zod + normalização. O erro é a mensagem do primeiro issue (como antes).
export function lerCadastro(formData: FormData): Leitura {
  const parsed = signupSchema.safeParse({
    companyName: formData.get("companyName"),
    cnpj: formData.get("cnpj"),
    adminName: formData.get("adminName"),
    adminEmail: formData.get("adminEmail"),
    phone: formData.get("phone") ?? "",
    headcount: formData.get("headcount"),
    acceptTerms: formData.get("acceptTerms") === "on",
    legalRep: formData.get("legalRep") === "on",
  });
  if (!parsed.success) {
    return { ok: false, error: primeiroErro(parsed) };
  }
  const data = parsed.data;
  return {
    ok: true,
    dados: {
      companyName: data.companyName,
      cnpj: formatCnpj(data.cnpj),
      cnpjInformado: data.cnpj,
      adminName: data.adminName,
      adminEmail: data.adminEmail,
      phone: data.phone?.trim() || undefined,
      headcount: data.headcount,
      plan: planFromHeadcount(data.headcount),
      termsVersion: TERMS_VERSION,
      intendedBillingCycle:
        String(formData.get("ciclo") ?? "") === "anual" ? "ANUAL" : "MENSAL",
    },
  };
}

export type Enriquecimento =
  { ok: true; cadastro: CadastroPronto } | { ok: false; error: string };

// Confere na BrasilAPI que o CNPJ existe na Receita Federal. Best-effort
// nos DOIS sentidos: API indisponível (null) segue normalmente, e 404
// TAMBÉM segue — a BrasilAPI espelha a Receita com dumps mensais, então
// CNPJ recém-aberto (semanas) legitimamente "não existe" lá. O dígito
// verificador já foi validado no schema; o 404 vira cadastro com situação
// nula, que o backoffice lista como sinal "revisar" (mesmo tratamento da
// API fora do ar). Rejeitar aqui barraria empresa nova de verdade.
export async function enriquecerComReceita(
  dados: CadastroLido,
): Promise<Enriquecimento> {
  const lookup = await lookupCnpj(dados.cnpjInformado);
  // Situação cadastral não-ATIVA (BAIXADA, INAPTA, SUSPENSA, NULA): bloqueia
  // no SERVIDOR — o aviso do formulário era só cosmético e um cadastro
  // mal-intencionado podia ignorá-lo. Empresa nessa situação não contrata
  // canal self-service; casos legítimos raros vão para o contato humano.
  if (lookup?.found && lookup.situacao && lookup.situacao !== "ATIVA") {
    return {
      ok: false,
      error:
        `Este CNPJ consta como ${lookup.situacao} na Receita Federal e não ` +
        "pode concluir o cadastro self-service. Se houver engano, fale com a gente.",
    };
  }

  const { cnpjInformado: _cnpjInformado, ...resto } = dados;
  const cadastro: CadastroPronto = {
    ...resto,
    // Porte, capital e situação da Receita: guardados no cadastro como sinal
    // de auditoria (comparáveis depois com o headcount declarado).
    cnpjPorte: lookup?.found ? (lookup.porte ?? undefined) : undefined,
    cnpjCapitalSocial: lookup?.found
      ? (lookup.capitalSocial ?? undefined)
      : undefined,
    cnpjSituacao: lookup?.found ? (lookup.situacao ?? undefined) : undefined,
  };
  // Razão social é a OFICIAL da Receita sempre que a consulta funciona — o
  // campo do formulário é somente leitura e este é o reforço no servidor.
  // O valor digitado só vale no fallback de indisponibilidade da BrasilAPI.
  if (lookup?.found && lookup.razaoSocial) {
    cadastro.companyName = lookup.razaoSocial;
  }
  return { ok: true, cadastro };
}

// Sinais de atenção do cadastro (degrau antifraude, src/lib/signup/sinais.ts)
// para o e-mail de alerta ao dono.
export function sinaisDoCadastro(c: CadastroPronto): string[] {
  return sinaisDeCadastro({
    billingEmail: c.adminEmail,
    cnpj: c.cnpj,
    cnpjSituacao: c.cnpjSituacao ?? null,
    cnpjPorte: c.cnpjPorte ?? null,
    headcount: c.headcount,
  });
}
