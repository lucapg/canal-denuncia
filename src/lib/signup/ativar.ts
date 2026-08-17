// Ativação do canal no cadastro self-service: provisiona a empresa (Company +
// canal "Principal" + primeiro admin + trilha), avisa o dono (alerta com os
// sinais antifraude) e dá as boas-vindas ao responsável, devolvendo as URLs
// para a tela de sucesso. É a MESMA sequência para os dois caminhos que
// existiam duplicados em comecar/actions.ts: fluxo A (sem BREVO_API_KEY, fora
// de produção — provisiona na hora) e a confirmação do e-mail (fluxo B).

import { publicBaseUrl } from "@/lib/public-url";
import { provisionCompany } from "@/lib/signup/provisioning";
import { headcountRangeLabel } from "@/lib/billing/plans";
import { TRIAL_DIAS_TOTAIS, rotuloDoCiclo } from "@/lib/billing/assinatura";
import { sendWelcomeEmail, sendSignupAlertEmail } from "@/lib/email";
import { ERRO_CNPJ_EXISTE, isUniqueConstraintError } from "./guardas";
import { sinaisDoCadastro, type CadastroPronto } from "./dados";

// Duração do trial gratuito, a partir do provisionamento (fonte única em
// src/lib/billing.ts — a página de assinatura usa o mesmo total na barra).
const TRIAL_DAYS = TRIAL_DIAS_TOTAIS;

export type SignupResult = {
  channelUrl: string;
  adminUrl: string;
  adminEmail: string;
  // Presente só quando a senha foi GERADA (fluxo dev sem verificação de
  // e-mail). No fluxo normal a pessoa define a própria senha na ativação.
  password?: string;
  companyName: string;
  emailSent: boolean;
};

export type OpcoesAtivacao = {
  // Rótulo da origem na trilha de auditoria (EMPRESA_CRIADA / TERMO_ACEITO).
  origem: string;
  // Rótulo da origem no e-mail de alerta ao dono.
  origemDoAlerta: string;
  // Senha definida pela pessoa na ativação. Sem ela o provisionamento gera
  // uma (fluxo dev; chamadas legadas) e ela volta no resultado.
  password?: string;
  // Chamado logo após o provisionamento, ANTES dos e-mails (a confirmação
  // marca o pendente como consumido nesse ponto — single-use).
  // Obrigatório (pode ser no-op): é o gancho que consome o PendingSignup logo
  // após provisionar. Opcional, um chamador futuro provisionaria sem invalidar
  // o token (check de segurança 17/08).
  aoProvisionar: (companyId: string) => Promise<void>;
};

export type Ativacao =
  | { ok: true; result: SignupResult }
  // Só um motivo de falha esperado: o CNPJ virou conta na corrida (P2002).
  | { ok: false; error: string };

export async function ativarCanal(
  cadastro: CadastroPronto,
  opcoes: OpcoesAtivacao,
): Promise<Ativacao> {
  const trialEndsAt = new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
  let result;
  try {
    result = await provisionCompany({
      name: cadastro.companyName,
      adminName: cadastro.adminName,
      adminEmail: cadastro.adminEmail,
      plan: cadastro.plan,
      status: "TRIAL",
      trialEndsAt,
      cnpj: cadastro.cnpj,
      billingEmail: cadastro.adminEmail,
      billingPhone: cadastro.phone,
      headcount: cadastro.headcount,
      cnpjPorte: cadastro.cnpjPorte,
      cnpjCapitalSocial: cadastro.cnpjCapitalSocial,
      cnpjSituacao: cadastro.cnpjSituacao,
      intendedBillingCycle: cadastro.intendedBillingCycle,
      termsVersion: cadastro.termsVersion,
      password: opcoes.password,
      origin: opcoes.origem,
    });
  } catch (e) {
    if (isUniqueConstraintError(e)) {
      return { ok: false, error: ERRO_CNPJ_EXISTE };
    }
    throw e;
  }

  await opcoes.aoProvisionar(result.company.id);

  const base = await publicBaseUrl();

  // Alerta de cadastro novo para o dono, com os sinais de atenção calculados
  // (best-effort — a falha do e-mail jamais quebra a ativação; sem provedor
  // em dev vira só um log).
  await sendSignupAlertEmail({
    companyName: cadastro.companyName,
    cnpj: cadastro.cnpj,
    adminName: cadastro.adminName,
    adminEmail: cadastro.adminEmail,
    headcountLabel: headcountRangeLabel(cadastro.headcount),
    cicloPretendido: rotuloDoCiclo(cadastro.intendedBillingCycle),
    origin: opcoes.origemDoAlerta,
    sinais: sinaisDoCadastro(cadastro),
    backofficeUrl: `${base}/backoffice/empresas/${result.company.id}`,
  });

  const channelUrl = `${base}${result.channelUrlPath}`;
  const adminUrl = `${base}/admin/login`;

  // Boas-vindas SEM senha (quem ativou definiu a dela; no fluxo dev ela vai
  // na tela): best-effort, jamais quebra a ativação.
  let emailSent = false;
  try {
    await sendWelcomeEmail({
      to: cadastro.adminEmail,
      companyName: cadastro.companyName,
      channelUrl,
      adminUrl,
      adminEmail: cadastro.adminEmail,
    });
    emailSent = Boolean(process.env.BREVO_API_KEY);
  } catch {
    emailSent = false;
  }

  return {
    ok: true,
    result: {
      channelUrl,
      adminUrl,
      adminEmail: cadastro.adminEmail,
      // Sem senha no retorno quando a pessoa definiu a própria.
      password: opcoes.password ? undefined : result.password,
      companyName: cadastro.companyName,
      emailSent,
    },
  };
}
