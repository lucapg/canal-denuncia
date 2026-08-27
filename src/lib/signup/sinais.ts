// Sinais de atenção de um cadastro self-service (degrau antifraude): funções
// puras usadas pelo backoffice ("Últimos cadastros" e visão da empresa) e
// pelo e-mail de alerta de cadastro novo. Nenhum sinal bloqueia nada — quem
// bloqueia é o submit do /comecar (CNPJ inexistente/situação não-ATIVA) e a
// verificação de e-mail; aqui é triagem humana: o dono olha e decide.

import { porteConflitaComHeadcount } from "../billing/plans";

// Domínios de e-mail gratuitos mais comuns no Brasil. Não é (nem precisa ser)
// exaustivo: o sinal é "responsável de empresa sem e-mail corporativo" — um
// funcionário mal-intencionado dificilmente tem acesso ao domínio oficial.
const FREE_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "hotmail.com",
  "outlook.com",
  "outlook.com.br",
  "yahoo.com",
  "yahoo.com.br",
  "live.com",
  "icloud.com",
  "bol.com.br",
  "uol.com.br",
  "terra.com.br",
  "protonmail.com",
  "proton.me",
  "zoho.com",
  "aol.com",
  "globo.com",
  "ig.com.br",
]);

export function emailDeDominioGratuito(
  email: string | null | undefined,
): boolean {
  if (!email) return false;
  const domain = email.split("@")[1]?.trim().toLowerCase();
  return Boolean(domain && FREE_EMAIL_DOMAINS.has(domain));
}

export type CadastroParaSinais = {
  billingEmail: string | null;
  cnpj: string | null;
  // Situação cadastral gravada no cadastro; NULL = Receita não consultada
  // (BrasilAPI fora do ar na hora) ou conta anterior ao campo.
  cnpjSituacao: string | null;
  cnpjPorte: string | null;
  headcount: number | null;
};

// Lista de sinais em pt-BR prontos para exibir/enviar. Vazia = nada a notar.
export function sinaisDeCadastro(c: CadastroParaSinais): string[] {
  const sinais: string[] = [];
  if (emailDeDominioGratuito(c.billingEmail)) {
    sinais.push("e-mail de domínio gratuito (sem domínio corporativo)");
  }
  if (c.cnpj && c.cnpjSituacao == null) {
    sinais.push(
      "Receita indisponível no cadastro — razão social não conferida",
    );
  }
  if (c.cnpjSituacao && c.cnpjSituacao !== "ATIVA") {
    sinais.push(`situação cadastral ${c.cnpjSituacao} na Receita`);
  }
  if (porteConflitaComHeadcount(c.cnpjPorte, c.headcount)) {
    sinais.push(
      "porte na Receita da matriz incompatível com os colaboradores declarados (a declaração soma matriz e filiais)",
    );
  }
  return sinais;
}
