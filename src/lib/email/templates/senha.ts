import { BRAND } from "@/lib/brand";
import { layoutEmail, type EmailMontado } from "../layout";

// ATENÇÃO: o recuo das linhas de continuação dentro dos template literals faz
// parte do HTML entregue ao cliente — não realinhe com o código.

// Redefinição de senha do painel admin. O link vale por 1h e é de uso único.
export type PasswordResetInput = {
  to: string;
  adminName: string;
  resetUrl: string;
};

export function redefinicaoDeSenha(input: PasswordResetInput): EmailMontado {
  return {
    subject: `Redefinição de senha — ${BRAND.name}`,
    html: layoutEmail({
      saudacao: input.adminName,
      corpo: `<p>Recebemos um pedido para redefinir a senha do seu acesso ao painel
    ${BRAND.name}. Para escolher uma nova senha, clique no link abaixo:</p>
    <p><a href="${input.resetUrl}">Redefinir minha senha</a></p>
    <p>Este link vale por 1 hora e só pode ser usado uma vez. Se você não pediu a
    redefinição, ignore esta mensagem — sua senha atual continua valendo.</p>`,
    }),
  };
}

// Confirmação da TROCA de senha pedida pelo próprio usuário logado
// (/admin/senha): a senha nova só entra em vigor quando a pessoa abre o link
// (/admin/senha/confirmar) e clica em confirmar. Vale 1 hora, uso único.
export type PasswordChangeConfirmInput = {
  to: string;
  adminName: string;
  confirmUrl: string;
};

export function confirmacaoDeTrocaDeSenha(
  input: PasswordChangeConfirmInput,
): EmailMontado {
  return {
    subject: `${BRAND.name} — confirme a troca de senha`,
    html: layoutEmail({
      saudacao: input.adminName,
      corpo: `<p>Recebemos um pedido para trocar a senha do seu acesso ao painel
    ${BRAND.name}. Se foi você, confirme pelo link abaixo em até 1 hora.</p>
    <p><a href="${input.confirmUrl}">Confirmar a troca de senha</a></p>
    <p>Se não foi você, ignore este e-mail: a senha NÃO será alterada e
    recomendamos trocar sua senha atual.</p>`,
    }),
  };
}

// Aviso enviado DEPOIS que a troca de senha foi confirmada pelo link: se a
// pessoa não reconhece a alteração, o caminho é "Esqueci minha senha" (o link
// de recuperação vai para o mesmo e-mail) e avisar o responsável da empresa.
export type PasswordChangedNoticeInput = {
  to: string;
  adminName: string;
  loginUrl: string;
};

export function avisoDeSenhaAlterada(
  input: PasswordChangedNoticeInput,
): EmailMontado {
  return {
    subject: `${BRAND.name} — sua senha foi alterada`,
    html: layoutEmail({
      saudacao: input.adminName,
      corpo: `<p>A senha do seu acesso ao painel ${BRAND.name} foi alterada agora, depois
    da confirmação pelo link enviado a este e-mail. Por segurança, todas as
    sessões abertas foram encerradas — entre de novo com a nova senha:</p>
    <p><a href="${input.loginUrl}">Entrar no painel</a></p>
    <p>Não foi você? Use "Esqueci minha senha" na tela de login para definir
    outra senha imediatamente e avise o responsável pelo canal na sua empresa.</p>`,
    }),
  };
}
