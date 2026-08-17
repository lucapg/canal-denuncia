import { BRAND } from "@/lib/brand";
import { esc, layoutEmail, type EmailMontado } from "../layout";

// ATENÇÃO: o recuo das linhas de continuação dentro dos template literals faz
// parte do HTML entregue ao cliente — não realinhe com o código.

export type TermsUpdateInput = {
  to: string;
  adminName: string;
  companyName: string;
  version: string; // "v10"
  effectiveFrom: string; // "DD/MM/AAAA"
  summary: string;
  material: boolean;
  termosUrl: string;
  historicoUrl: string;
  aceiteUrl: string; // /admin/termo
};

// Aviso de NOVA VERSÃO do Termo de Adesão aos administradores das empresas
// (cláusula 12.2), disparado pelo backoffice. Diz o que mudou, quando passa a
// valer e o que fazer: mudança material → aceitar no painel; não material →
// nada a fazer, o uso continuado vale (cláusula 12.3). Sempre com o direito
// de rescindir sem ônus até a vigência (cláusula 12.5).
export function novaVersaoDoTermo(input: TermsUpdateInput): EmailMontado {
  const acao = input.material
    ? `<p><strong>O que você precisa fazer:</strong> esta versão traz mudança
    material (cláusula 12.4) e depende do aceite expresso do administrador da
    conta no painel. A partir de ${esc(input.effectiveFrom)}, o painel do
    administrador pedirá o aceite ao entrar; até lá — e até o aceite — continua
    valendo a versão que a sua empresa aceitou. Para aceitar agora:
    <a href="${input.aceiteUrl}">${input.aceiteUrl}</a></p>`
    : `<p><strong>O que você precisa fazer:</strong> nada. Esta versão não
    agrava obrigações da sua empresa (cláusula 12.3) e passa a valer pelo uso
    continuado do serviço a partir de ${esc(input.effectiveFrom)}. Se preferir,
    registre o aceite expresso no painel:
    <a href="${input.aceiteUrl}">${input.aceiteUrl}</a></p>`;
  return {
    subject: `${BRAND.name} — nova versão do Termo de Adesão (${input.version})`,
    html: layoutEmail({
      saudacao: input.adminName,
      corpo: `<p>Publicamos a versão <strong>${esc(input.version)}</strong> do Termo de
    Adesão do ${BRAND.name}, que rege o uso do canal de denúncias de
    <strong>${esc(input.companyName)}</strong>. Ela passa a valer em
    <strong>${esc(input.effectiveFrom)}</strong>.</p>
    <p><strong>O que mudou:</strong> ${esc(input.summary)}</p>
    ${acao}
    <p>Texto integral: <a href="${input.termosUrl}">${input.termosUrl}</a><br>
    Histórico de versões, com o resumo do que mudou em cada uma:
    <a href="${input.historicoUrl}">${input.historicoUrl}</a></p>
    <p>Se não concordar com a nova versão, sua empresa pode rescindir o
    contrato sem qualquer ônus até ${esc(input.effectiveFrom)}, com efeito ao
    final do ciclo pago vigente (cláusula 12.5) — basta responder este e-mail.</p>`,
    }),
  };
}
