"use server";

// Cadastro self-service (/comecar): esta action é só a ORQUESTRAÇÃO. A lógica
// vive em src/lib/signup/: guardas.ts (rate limit, anti-bot, e-mail/CNPJ já
// existentes), dados.ts (Zod + normalização + Receita), pendente.ts
// (double opt-in) e ativar.ts (provisionar + alerta + boas-vindas + URLs —
// o MESMO caminho para o fluxo A e para a confirmação do e-mail).

import { publicBaseUrl } from "@/lib/public-url";
import { passwordWithConfirm } from "@/lib/validation";
import { sendVerificationEmail } from "@/lib/email";
import { primeiroErro } from "@/lib/action-guards";
import type { ActionState } from "@/lib/action-state";
import {
  bloqueioDoCadastro,
  bloqueioDaConfirmacao,
  emailJaExiste,
  cnpjJaExiste,
  ERRO_EMAIL_EXISTE,
  ERRO_CNPJ_EXISTE,
} from "@/lib/signup/guardas";
import { lerCadastro, enriquecerComReceita } from "@/lib/signup/dados";
import { ativarCanal, type SignupResult } from "@/lib/signup/ativar";
import {
  criarPendente,
  resolverPendente,
  consumirPendente,
  cadastroDoPendente,
} from "@/lib/signup/pendente";

export type { SignupResult };

// ActionState<SignupResult> estendido: `pending`/`email` são o fluxo double
// opt-in — quando há e-mail configurado, o cadastro fica PENDENTE e enviamos
// um link de verificação (pending=true, sem `result`); pending=false quando
// provisionamos na hora (sem BREVO_API_KEY, ex.: dev — `result` preenchido).
export type SignupState = ActionState<SignupResult> & {
  pending?: boolean;
  email?: string;
};

const confirmPasswordSchema = passwordWithConfirm({});

export async function submitSignup(
  _prev: SignupState,
  formData: FormData,
): Promise<SignupState> {
  // Rate limit do cadastro (fluxo da contratante — não do denunciante) e
  // anti-bot (quando configurado).
  const bloqueio = await bloqueioDoCadastro(formData);
  if (bloqueio) return { ok: false, error: bloqueio };

  const lido = lerCadastro(formData);
  if (!lido.ok) return { ok: false, error: lido.error };
  const { dados } = lido;

  // E-mail do responsável e CNPJ não podem já ter conta: o self-service cria
  // empresa NOVA.
  if (await emailJaExiste(dados.adminEmail)) {
    return { ok: false, error: ERRO_EMAIL_EXISTE };
  }
  if (await cnpjJaExiste(dados.cnpj)) {
    return { ok: false, error: ERRO_CNPJ_EXISTE };
  }

  // Receita (BrasilAPI): situação não-ATIVA bloqueia; razão social oficial e
  // sinais de auditoria entram no cadastro.
  const pronto = await enriquecerComReceita(dados);
  if (!pronto.ok) return { ok: false, error: pronto.error };
  const { cadastro } = pronto;

  // FLUXO A — sem e-mail configurado: provisiona na hora. SÓ FORA DE
  // PRODUÇÃO (ex.: dev): a verificação de e-mail é degrau antifraude — em
  // produção, BREVO_API_KEY ausente não pode virar bypass silencioso do
  // double opt-in (senha na tela sem confirmar o e-mail).
  if (!process.env.BREVO_API_KEY) {
    if (process.env.NODE_ENV === "production") {
      console.error(
        "[signup] BREVO_API_KEY ausente em produção — cadastro self-service bloqueado (verificação de e-mail é obrigatória).",
      );
      return {
        ok: false,
        error:
          "O cadastro está temporariamente indisponível. Tente novamente mais tarde ou fale com a gente.",
      };
    }
    const ativacao = await ativarCanal(cadastro, {
      origem: "self-service/comecar",
      origemDoAlerta: "self-service SEM verificação de e-mail (dev)",
      // Não há PendingSignup neste fluxo (provisiona direto, sem double
      // opt-in) — nada a consumir depois de provisionar.
      aoProvisionar: async () => {},
    });
    if (!ativacao.ok) return { ok: false, error: ativacao.error };
    return { ok: true, pending: false, result: ativacao.result };
  }

  // FLUXO B — e-mail configurado: double opt-in. Cria (ou renova) um cadastro
  // pendente e envia o link de confirmação. O canal só nasce ao clicar no link.
  const { token } = await criarPendente(cadastro);
  await sendVerificationEmail({
    to: cadastro.adminEmail,
    companyName: cadastro.companyName,
    confirmUrl: `${await publicBaseUrl()}/comecar/confirmar?token=${token}`,
  });
  return { ok: true, pending: true, email: cadastro.adminEmail };
}

export type ConfirmState = ActionState<SignupResult>;

// Wrapper para useActionState: o botão "Ativar meu canal" envia o token num campo
// oculto do formulário. Isso mantém o provisionamento fora de GET/prefetch.
export async function confirmSignupForm(
  _prev: ConfirmState,
  formData: FormData,
): Promise<ConfirmState> {
  // Mesmo critério das outras telas de senha (mín. 8, máx. 200 + confirmação).
  const parsed = confirmPasswordSchema.safeParse({
    password: formData.get("password") ?? "",
    confirm: formData.get("confirm") ?? "",
  });
  if (!parsed.success) {
    return { ok: false, error: primeiroErro(parsed) };
  }
  return confirmSignup(
    String(formData.get("token") ?? ""),
    parsed.data.password,
  );
}

// Confirmação do cadastro pendente: chamada pela página /comecar/confirmar via
// botão "Ativar meu canal" (nunca em GET/prefetch, para não provisionar por
// acidente). Valida o token, provisiona a empresa e devolve as credenciais.
export async function confirmSignup(
  token: string,
  // Senha definida pela pessoa na ativação. Sem ela (ex.: chamadas legadas),
  // o provisionamento gera uma — mantida por compatibilidade.
  password?: string,
): Promise<ConfirmState> {
  if (!token || typeof token !== "string") {
    return { ok: false, error: "Link inválido." };
  }
  const bloqueio = await bloqueioDaConfirmacao();
  if (bloqueio) return { ok: false, error: bloqueio };

  const resolvido = await resolverPendente(token);
  if (!resolvido.ok) return { ok: false, error: resolvido.error };
  const { pending } = resolvido;

  // Reprocessa duplicidade: e-mail/CNPJ podem ter virado conta nesse meio
  // tempo. Nos dois casos o pendente é consumido para não deixar o token
  // ativo à toa.
  if (await emailJaExiste(pending.adminEmail)) {
    await consumirPendente(pending.id);
    return { ok: false, error: ERRO_EMAIL_EXISTE };
  }
  if (await cnpjJaExiste(pending.cnpj)) {
    await consumirPendente(pending.id);
    return { ok: false, error: ERRO_CNPJ_EXISTE };
  }

  const ativacao = await ativarCanal(cadastroDoPendente(pending), {
    origem: "self-service/comecar (verificado)",
    origemDoAlerta: "self-service (e-mail verificado)",
    password,
    // Single-use: consumido logo após provisionar, antes dos e-mails.
    aoProvisionar: () => consumirPendente(pending.id),
  });
  if (!ativacao.ok) {
    // CNPJ virou conta na corrida (P2002): mesmo tratamento da duplicidade.
    await consumirPendente(pending.id);
    return { ok: false, error: ativacao.error };
  }
  return { ok: true, result: ativacao.result };
}
