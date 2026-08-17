import { BRAND } from "@/lib/brand";
import { esc, layoutEmail, type EmailMontado } from "../layout";

// ATENÇÃO: o recuo das linhas de continuação dentro dos template literals faz
// parte do HTML entregue ao cliente — não realinhe com o código.

export type WelcomeInput = {
  to: string;
  companyName: string;
  channelUrl: string;
  adminUrl: string;
  adminEmail: string;
};

// Boas-vindas do cadastro self-service. A senha também aparece na tela de
// sucesso, então este e-mail pode falhar sem prejuízo — e nunca a logamos.
export function boasVindas(input: WelcomeInput): EmailMontado {
  return {
    subject: "Seu canal FarolSeguro está no ar",
    html: layoutEmail({
      saudacao: input.companyName,
      corpo: `<p>Seu canal de denúncias ${BRAND.name} está no ar. Use os acessos abaixo:</p>
    <ul>
      <li><strong>Link público do canal:</strong> <a href="${input.channelUrl}">${input.channelUrl}</a></li>
      <li><strong>Painel do responsável:</strong> <a href="${input.adminUrl}">${input.adminUrl}</a></li>
      <li><strong>E-mail de acesso:</strong> ${esc(input.adminEmail)}</li>
    </ul>
    <p>O acesso ao painel usa a senha que você definiu na ativação. Se
    esquecer, use "Esqueci minha senha" na tela de login.</p>
    <p>Divulgue o link público para que colaboradores, fornecedores e terceiros
    possam registrar denúncias — de forma anônima, se preferirem.</p>`,
    }),
  };
}

// Verificação de e-mail (double opt-in) do cadastro self-service. O link só é
// válido por 24h.
export type VerificationInput = {
  to: string;
  companyName: string;
  confirmUrl: string;
};

export function verificacaoDeEmail(input: VerificationInput): EmailMontado {
  return {
    subject: `Confirme seu cadastro no ${BRAND.name}`,
    html: layoutEmail({
      saudacao: input.companyName,
      corpo: `<p>Recebemos um pedido para ativar o seu canal de denúncias ${BRAND.name}.
    Para confirmar o cadastro e provisionar o canal, clique no link abaixo:</p>
    <p><a href="${input.confirmUrl}">Confirmar e ativar meu canal</a></p>
    <p>Este link vale por 24 horas. Se você não solicitou este cadastro, pode
    ignorar esta mensagem — nada será criado.</p>`,
    }),
  };
}

export type SignupAlertInput = {
  companyName: string;
  cnpj: string | null;
  adminName: string;
  adminEmail: string;
  headcountLabel: string;
  // Ciclo pretendido no cadastro ("mensal"/"anual"), quando conhecido.
  cicloPretendido?: string | null;
  origin: string; // ex.: "self-service (e-mail verificado)"
  sinais: string[];
  backofficeUrl: string;
};

// Alerta de CADASTRO NOVO no self-service para o contato da plataforma (degrau
// antifraude): avisa o dono na hora, com os sinais de atenção já calculados
// (src/lib/signup-signals.ts). Sem saudação e sem assinatura: é interno.
export function alertaDeCadastro(input: SignupAlertInput): EmailMontado {
  const sinaisHtml =
    input.sinais.length > 0
      ? `<p><strong>⚠ Sinais de atenção:</strong></p><ul>${input.sinais
          .map((s) => `<li>${esc(s)}</li>`)
          .join("")}</ul>`
      : "<p>Nenhum sinal de atenção automático.</p>";
  return {
    subject: `${input.sinais.length > 0 ? "⚠ " : ""}Cadastro novo: ${input.companyName}`,
    html: layoutEmail({
      rodape: null,
      corpo: `<p>Cadastro novo no ${BRAND.name} (${esc(input.origin)}):</p>
    <ul>
      <li><strong>Empresa:</strong> ${esc(input.companyName)}</li>
      <li><strong>CNPJ:</strong> ${esc(input.cnpj ?? "—")}</li>
      <li><strong>Responsável:</strong> ${esc(input.adminName)} &lt;${esc(input.adminEmail)}&gt;</li>
      <li><strong>Colaboradores:</strong> ${esc(input.headcountLabel)}</li>
      ${input.cicloPretendido ? `<li><strong>Ciclo pretendido:</strong> ${esc(input.cicloPretendido)}</li>` : ""}
    </ul>
    ${sinaisHtml}
    <p>Detalhes e ações (suspender, corrigir): <a href="${input.backofficeUrl}">${input.backofficeUrl}</a></p>`,
    }),
  };
}
