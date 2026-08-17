// API pública dos e-mails transacionais: uma função `sendXEmail` por e-mail,
// com as MESMAS assinaturas de sempre (`@/lib/email` não mudou para quem
// chama). Cada uma só junta destinatário + rótulo de log ao par
// assunto/HTML montado pelo template.
//
// Todos os envios são best-effort: nada aqui lança. O transporte
// (`./brevo`) devolve false quando não há BREVO_API_KEY ou a API falhou —
// o fluxo que chamou segue igual.

import { BRAND } from "@/lib/brand";
import { sendBrevoEmail } from "./brevo";
import {
  alertaDeCadastro,
  boasVindas,
  verificacaoDeEmail,
  type SignupAlertInput,
  type VerificationInput,
  type WelcomeInput,
} from "./templates/cadastro";
import {
  conviteDeUsuario,
  novoVinculo,
  type AccessGrantedInput,
  type UserInviteInput,
} from "./templates/usuarios";
import {
  avisoDeSenhaAlterada,
  confirmacaoDeTrocaDeSenha,
  redefinicaoDeSenha,
  type PasswordChangeConfirmInput,
  type PasswordChangedNoticeInput,
  type PasswordResetInput,
} from "./templates/senha";
import { novaVersaoDoTermo, type TermsUpdateInput } from "./templates/termo";

// E-mail de boas-vindas do cadastro self-service. O resultado é ignorado de
// propósito: o cadastro segue igual (a senha também é exibida na tela de
// sucesso). Nunca logamos a senha.
export async function sendWelcomeEmail(input: WelcomeInput): Promise<void> {
  await sendBrevoEmail({
    to: input.to,
    ...boasVindas(input),
    label: "e-mail de boas-vindas",
  });
}

// Verificação de e-mail (double opt-in) do cadastro self-service. Se não
// enviar, o chamador decide o fallback.
export async function sendVerificationEmail(
  input: VerificationInput,
): Promise<boolean> {
  return sendBrevoEmail({
    to: input.to,
    ...verificacaoDeEmail(input),
    label: "verificação de e-mail",
  });
}

export async function sendUserInviteEmail(
  input: UserInviteInput,
): Promise<boolean> {
  return sendBrevoEmail({
    to: input.to,
    ...conviteDeUsuario(input),
    label: "convite de usuário",
  });
}

export async function sendUserAccessGrantedEmail(
  input: AccessGrantedInput,
): Promise<boolean> {
  return sendBrevoEmail({
    to: input.to,
    ...novoVinculo(input),
    label: "novo vínculo de usuário",
  });
}

// Vai para o contato da plataforma, não para a empresa.
export async function sendSignupAlertEmail(
  input: SignupAlertInput,
): Promise<boolean> {
  return sendBrevoEmail({
    to: BRAND.contactEmail,
    ...alertaDeCadastro(input),
    label: "alerta de cadastro novo",
  });
}

export async function sendPasswordResetEmail(
  input: PasswordResetInput,
): Promise<boolean> {
  return sendBrevoEmail({
    to: input.to,
    ...redefinicaoDeSenha(input),
    label: "redefinição de senha",
  });
}

export async function sendPasswordChangeConfirmEmail(
  input: PasswordChangeConfirmInput,
): Promise<boolean> {
  return sendBrevoEmail({
    to: input.to,
    ...confirmacaoDeTrocaDeSenha(input),
    label: "confirmação de troca de senha",
  });
}

export async function sendPasswordChangedNoticeEmail(
  input: PasswordChangedNoticeInput,
): Promise<boolean> {
  return sendBrevoEmail({
    to: input.to,
    ...avisoDeSenhaAlterada(input),
    label: "aviso de senha alterada",
  });
}

// O chamador registra TERMO_NOTIFICADO só quando algum envio deu certo.
export async function sendTermsUpdateEmail(
  input: TermsUpdateInput,
): Promise<boolean> {
  return sendBrevoEmail({
    to: input.to,
    ...novaVersaoDoTermo(input),
    label: "aviso de nova versão do Termo",
  });
}
