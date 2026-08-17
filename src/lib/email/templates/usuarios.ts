import { BRAND } from "@/lib/brand";
import { esc, layoutEmail, type EmailMontado } from "../layout";

// ATENÇÃO: o recuo das linhas de continuação dentro dos template literals faz
// parte do HTML entregue ao cliente — não realinhe com o código.

// Convite para um novo usuário do painel: quem cadastrou não conhece a senha —
// a própria pessoa define a sua pelo link (uso único, 48h).
export type UserInviteInput = {
  to: string;
  userName: string;
  inviterName: string;
  companyName: string;
  inviteUrl: string;
};

export function conviteDeUsuario(input: UserInviteInput): EmailMontado {
  return {
    subject: `Você foi convidado para o painel ${BRAND.name}`,
    html: layoutEmail({
      saudacao: input.userName,
      corpo: `<p>${esc(input.inviterName)} cadastrou você na equipe de
    <strong>${esc(input.companyName)}</strong> no painel ${BRAND.name}
    (canal de denúncias). Para ativar seu acesso, defina a sua senha pelo
    link abaixo:</p>
    <p><a href="${input.inviteUrl}">Definir minha senha</a></p>
    <p>Este link vale por 48 horas e só pode ser usado uma vez. Se ele expirar,
    use a opção "Esqueci minha senha" na tela de login para receber um novo.</p>`,
    }),
  };
}

// Aviso de NOVO VÍNCULO para quem já usa a plataforma (avaliador
// multi-empresas): a pessoa entra com a senha que já tem e escolhe a empresa
// no seletor — não há link de definição de senha aqui, de propósito.
export type AccessGrantedInput = {
  to: string;
  userName: string;
  inviterName: string;
  companyName: string;
};

export function novoVinculo(input: AccessGrantedInput): EmailMontado {
  return {
    subject: `Novo acesso no painel ${BRAND.name} — ${input.companyName}`,
    html: layoutEmail({
      saudacao: input.userName,
      corpo: `<p>${esc(input.inviterName)} cadastrou você na equipe de
    <strong>${esc(input.companyName)}</strong> no painel ${BRAND.name}
    (canal de denúncias).</p>
    <p>Como você já usa a plataforma, não precisa criar outra conta: entre com
    o seu e-mail e a senha de sempre e escolha a empresa na tela de seleção
    (ou no seletor no topo do painel).</p>
    <p>Se tiver esquecido a senha, use a opção "Esqueci minha senha" na tela
    de login.</p>`,
    }),
  };
}
