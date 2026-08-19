"use server";

import crypto from "crypto";
import { newToken, tokenKey } from "@/lib/auth/token";
import { revalidatePath } from "next/cache";
import { publicBaseUrl } from "@/lib/public-url";
import { INVITE_TTL_MS } from "@/lib/ttl";
import { prisma } from "@/lib/db";
import { NAO_AUTORIZADO_MSG, requirePainelAccess } from "@/lib/auth/session";
import { hashSecret } from "@/lib/auth/hash";
import { recordAudit, auditarComoAdmin } from "@/lib/audit";
import {
  criarVinculoRespeitandoReivindicacao,
  escopoDaRetriagem,
} from "@/lib/backoffice/reivindicacao";
import { userSchema } from "@/lib/validation";
import { sendUserInviteEmail, sendUserAccessGrantedEmail } from "@/lib/email";
import { textosDoRelatoParaTriagem } from "@/lib/caso/reports";
import { memberMatchedTerms, parseBlockedIds } from "@/lib/caso/screening";
import {
  refineScreeningInBackground,
  type AiTriageJob,
} from "@/lib/caso/ai-triage";
import { appendScreeningEvents } from "@/lib/caso/screening-info";
import { primeiroErro } from "@/lib/action-guards";
import { erro, sucesso, type ActionState } from "@/lib/action-state";

// `result.warn`: o usuário FOI criado, mas o e-mail (convite/aviso) não saiu —
// a UI mostra o aviso no lugar da confirmação normal.
export type UserActionState = ActionState<{ warn: string }>;

export async function createUser(
  _prev: UserActionState,
  formData: FormData,
): Promise<UserActionState> {
  // Login + conta em dia (bloqueio por cobrança vale também para actions).
  const acesso = await requirePainelAccess();
  if (!acesso.ok) return erro(acesso.error);
  const admin = acesso.admin;
  if (admin.role !== "ADMIN") {
    return erro("Apenas administradores podem cadastrar usuários.");
  }

  const parsed = userSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    role: formData.get("role"),
    sector: formData.get("sector"),
  });
  if (!parsed.success) {
    return erro(primeiroErro(parsed));
  }

  const { name, email, role, sector } = parsed.data;

  // E-mail é único POR EMPRESA (avaliador multi-empresas): bloqueia duplicata
  // na própria empresa; em outra empresa, vira um NOVO VÍNCULO da mesma pessoa.
  const sameCompany = await prisma.admin.findFirst({
    where: { email, companyId: admin.companyId },
    select: { id: true },
  });
  if (sameCompany) {
    return erro("Já existe um usuário com esse e-mail nesta empresa.");
  }

  // Vínculo mais recente do e-mail em OUTRA empresa, se houver. A credencial é
  // unificada por e-mail: copiamos o hash atual, então a senha que a pessoa já
  // usa passa a valer aqui também — e quem cadastra continua sem conhecê-la.
  const existingLink = await prisma.admin.findFirst({
    where: { email },
    orderBy: { createdAt: "desc" },
    select: { id: true, passwordHash: true },
  });

  const company = await prisma.company.findUnique({
    where: { id: admin.companyId },
    select: { name: true },
  });
  if (!company) return erro(NAO_AUTORIZADO_MSG);

  // Pessoa nova na plataforma: ninguém conhece esta senha (nem quem cadastra) —
  // a conta só se torna utilizável quando o convidado define a própria senha
  // pelo link. Pessoa já existente: herda o hash atual dela (credencial única).
  const unusablePassword = crypto.randomBytes(32).toString("hex");
  // Criação e congelamento na MESMA transação (src/lib/backoffice/reivindicacao.ts):
  // numa conta reivindicada, o vínculo novo nasce já sem alcance ao que é
  // anterior à transferência — inclusive quando quem cria é o titular que
  // recebeu a conta, que era o caminho do bypass.
  const { adminId: novoAdminId, congelados: congeladosPelaReivindicacao } =
    await criarVinculoRespeitandoReivindicacao({
      companyId: admin.companyId,
      email,
      nome: name,
      role,
      sector,
      passwordHash: existingLink
        ? existingLink.passwordHash
        : await hashSecret(unusablePassword),
    });
  const user = { id: novoAdminId };

  // Conta reivindicada (cláusula 4.4): tudo o que existia antes da
  // transferência de titularidade fica fora do alcance de QUALQUER vínculo
  // criado depois — inclusive dos criados pelo próprio titular que recebeu a
  // conta, que é o caminho pelo qual o congelamento por identidade era
  // contornável (check de segurança de 18/08/2026). Roda antes da re-triagem
  // porque não depende do texto do relato: o critério é a data.
  if (congeladosPelaReivindicacao > 0) {
    await recordAudit({
      companyId: admin.companyId,
      actorType: "SYSTEM",
      actorLabel: "Reivindicação de conta",
      action: "CONTA_CONGELADA",
      detail: `Usuário novo (${email}) impedido de acessar ${congeladosPelaReivindicacao} relato(s) anterior(es) à transferência de titularidade (cláusula 4.4).`,
    });
  }

  // Re-triagem de conflito: o avaliador novo também não pode ver casos já
  // existentes que citem o nome ou o setor dele. (É esta mesma checagem que
  // libera casos em stand-by para avaliadores sem conflito.)
  // Conta reivindicada: a re-triagem NÃO varre o que é anterior ao marco. Dois
  // motivos: aqueles relatos já estão fora do alcance de qualquer vínculo novo
  // (o chokepoint congelou), e a varredura decifra descrição, local,
  // testemunhas, evidências e identidade — publicando o resultado na trilha
  // como "N caso(s) existente(s)". Quem chegou por reivindicação cadastrava um
  // usuário com o nome ou o setor que quisesse sondar e lia o N, sem limite de
  // tentativas: consulta de conteúdo sobre o corpo congelado, respondida em
  // números (check de 19/08/2026).
  const empresaDoVinculo = await prisma.company.findUnique({
    where: { id: admin.companyId },
    select: { claimedAt: true },
  });
  const openReports = await prisma.report.findMany({
    where: {
      companyId: admin.companyId,
      ...escopoDaRetriagem(empresaDoVinculo?.claimedAt),
    },
    select: {
      id: true,
      screeningBlockedIds: true,
      descriptionEnc: true,
      locationEnc: true,
      witnessesEnc: true,
      evidenceEnc: true,
      identityEnc: true,
    },
  });
  let rescreened = 0;
  const aiJobs: AiTriageJob[] = [];
  for (const r of openReports) {
    const texts = textosDoRelatoParaTriagem(r);
    const terms = memberMatchedTerms(texts, { id: user.id, name, sector });
    if (terms.length === 0) continue;
    const blocked = parseBlockedIds(r.screeningBlockedIds);
    if (blocked.includes(user.id)) continue;
    blocked.push(user.id);
    await prisma.report.update({
      where: { id: r.id },
      data: { screeningBlockedIds: JSON.stringify(blocked) },
    });
    // Explicabilidade (criptografada): quais termos bloquearam o novo usuário.
    await appendScreeningEvents(r.id, [
      {
        tipo: "bloqueio",
        adminId: user.id,
        origem: "novo-avaliador",
        termos: terms,
        em: new Date().toISOString(),
      },
    ]);
    rescreened++;
    aiJobs.push({
      reportId: r.id,
      companyId: admin.companyId,
      candidates: [{ id: user.id, terms }],
      reportText: texts.filter(Boolean).join("\n"),
    });
  }
  if (rescreened > 0) {
    await recordAudit({
      companyId: admin.companyId,
      actorType: "SYSTEM",
      actorLabel: "Triagem automática",
      action: "TRIAGEM_CONFLITO",
      detail: `Novo avaliador impedido de acessar ${rescreened} caso(s) existente(s) por possível conflito de interesse.`,
    });
  }
  // Refino por IA local (opcional, fire-and-forget): reavalia os bloqueios do
  // novo usuário em série — só remove com veredito "não" claro do modelo.
  refineScreeningInBackground(aiJobs);

  let sent: boolean;
  if (existingLink) {
    // Pessoa já tem conta em outra empresa: nada de link de definição de senha
    // (a senha atual dela já vale). Só avisa do novo acesso por e-mail.
    sent = await sendUserAccessGrantedEmail({
      to: email,
      userName: name,
      inviterName: admin.name,
      companyName: company.name,
    });
  } else {
    // O convite reaproveita o fluxo de redefinição de senha (/admin/redefinir),
    // que já valida o token, exige confirmação e marca o link como usado.
    const token = newToken();
    await prisma.passwordResetToken.create({
      data: {
        adminId: user.id,
        token: tokenKey(token),
        expiresAt: new Date(Date.now() + INVITE_TTL_MS),
      },
    });

    const inviteUrl = `${await publicBaseUrl()}/admin/redefinir?token=${token}`;

    sent = await sendUserInviteEmail({
      to: email,
      userName: name,
      inviterName: admin.name,
      companyName: company.name,
      inviteUrl,
    });
  }

  await auditarComoAdmin(
    admin,
    "USUARIO_CRIADO",
    existingLink
      ? `${email} (papel: ${role}); pessoa já usava a plataforma — novo vínculo com esta empresa; aviso ${sent ? "enviado por e-mail" : "NÃO enviado — falha no e-mail"}.`
      : `${email} (papel: ${role}); convite ${sent ? "enviado por e-mail" : "NÃO enviado — falha no e-mail"}.`,
  );

  revalidatePath("/admin/usuarios");
  if (!sent) {
    return sucesso({
      warn: existingLink
        ? "Usuário criado, mas o e-mail de aviso não pôde ser enviado. " +
          "A pessoa já usa a plataforma: basta entrar com a senha atual e escolher esta empresa."
        : "Usuário criado, mas o e-mail de convite não pôde ser enviado. " +
          'Peça para a pessoa usar "Esqueci minha senha" na tela de login para definir a senha.',
    });
  }
  return sucesso();
}

export async function deleteUser(
  _prev: UserActionState,
  formData: FormData,
): Promise<UserActionState> {
  // Login + conta em dia (bloqueio por cobrança vale também para actions).
  const acesso = await requirePainelAccess();
  if (!acesso.ok) return erro(acesso.error);
  const admin = acesso.admin;
  if (admin.role !== "ADMIN") {
    return erro("Apenas administradores podem excluir usuários.");
  }

  const userId = formData.get("userId");
  if (typeof userId !== "string" || !userId) return erro("Dados inválidos.");

  const target = await prisma.admin.findUnique({ where: { id: userId } });
  if (!target || target.companyId !== admin.companyId) {
    return erro("Usuário não encontrado.");
  }
  // Quem exclui não pode se excluir: garante que sempre reste ao menos um
  // administrador na empresa (o próprio autor da exclusão).
  if (target.id === admin.id) {
    return erro("Você não pode excluir a própria conta.");
  }

  // Sessões e tokens de senha caem em cascata. Mensagens, notas internas e a
  // trilha de auditoria são preservadas — o nome do autor já fica registrado.
  await prisma.admin.delete({ where: { id: target.id } });

  await auditarComoAdmin(
    admin,
    "USUARIO_EXCLUIDO",
    `${target.email} (papel: ${target.role}) excluído por ${admin.name}.`,
  );

  revalidatePath("/admin/usuarios");
  return sucesso();
}
