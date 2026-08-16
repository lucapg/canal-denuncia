"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { loginSchema } from "@/lib/validation";
import { verifySecret, verifySecretDummy } from "@/lib/hash";
import {
  createSession,
  destroySession,
  getSessionAdmin,
  requirePainelAccess,
  switchSessionTo,
} from "@/lib/session";
import { recordAudit } from "@/lib/audit";
import { rateLimit, rateLimitBySource } from "@/lib/ratelimit";
import { clientKey } from "@/lib/client-key";
import { tokenKey } from "@/lib/token";
import { verifyTurnstile } from "@/lib/turnstile";

export type LoginState = { error?: string };

export async function login(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const { email, password } = parsed.data;

  // Por origem (hash efêmero, ver src/lib/client-key.ts) + teto global; e,
  // por conta, um limite mais folgado em janela maior — protege contra
  // credential stuffing distribuído sem que 5 erros de um estranho tranquem
  // o dono da conta por um minuto (o e-mail entra hasheado na chave).
  const rl = rateLimitBySource(
    "login",
    await clientKey(),
    { limit: 10, windowMs: 60_000 },
    { limit: 600, windowMs: 60_000 },
  );
  const rlAccount = rateLimit(`login:acct:${tokenKey(email)}`, 20, 10 * 60_000);
  if (!rl.ok || !rlAccount.ok) {
    return { error: "Muitas tentativas de login. Aguarde um minuto." };
  }

  // Anti-bot (quando configurado): mesma checagem do cadastro e da denúncia.
  const human = await verifyTurnstile(formData.get("cf-turnstile-response"));
  if (!human) {
    return { error: "Confirme que você é humano e tente de novo." };
  }

  // Avaliador multi-empresas: o mesmo e-mail pode ter um vínculo (Admin) por
  // empresa. A credencial é unificada por e-mail, mas verificamos contra cada
  // hash para cobrir qualquer divergência de legado.
  const admins = await prisma.admin.findMany({
    where: { email },
    orderBy: { createdAt: "asc" },
  });
  // Mensagem generica para nao revelar se o e-mail existe.
  const invalid = { error: "E-mail ou senha incorretos." };
  if (admins.length === 0) {
    // E-mail inexistente: gasta o mesmo tempo de uma verificação real para a
    // resposta não denunciar, pelo relógio, que a conta não existe. Nada vai
    // à trilha aqui — registrar tentativas de e-mails desconhecidos só
    // poluiria a auditoria com enumeração.
    await verifySecretDummy(password);
    return invalid;
  }

  let matched: (typeof admins)[number] | null = null;
  for (const a of admins) {
    if (await verifySecret(a.passwordHash, password)) {
      matched = a;
      break;
    }
  }
  if (!matched) {
    // Senha errada de conta existente: fica na trilha de cada empresa do
    // e-mail (sem senha, sem IP), para credential stuffing lento ficar
    // visível no relatório de conformidade.
    for (const a of admins) {
      await recordAudit({
        companyId: a.companyId,
        actorType: "ADMIN",
        actorId: a.id,
        actorLabel: a.name,
        action: "ADMIN_LOGIN_FALHA",
        detail: "Senha incorreta (tentativa não autenticada).",
      });
    }
    return invalid;
  }

  await createSession(matched.id);
  await recordAudit({
    companyId: matched.companyId,
    actorType: "ADMIN",
    actorId: matched.id,
    actorLabel: matched.name,
    action: "ADMIN_LOGIN",
  });

  // Com 2+ empresas atendidas, a pessoa escolhe qual painel abrir; com uma
  // só, o fluxo é idêntico ao de sempre.
  if (admins.length > 1) redirect("/admin/selecionar");
  redirect("/admin");
}

// Troca o painel para outra empresa atendida pela MESMA pessoa (mesmo e-mail).
// Segurança: o vínculo de destino precisa ter exatamente o e-mail da sessão
// autenticada — nunca se troca para conta de terceiro. A sessão é ROTACIONADA
// (token novo, escopado ao vínculo de destino), então nenhuma query do painel
// enxerga dados da empresa anterior.
export async function switchCompany(formData: FormData): Promise<void> {
  const admin = await getSessionAdmin();
  if (!admin) redirect("/admin/login");

  const targetAdminId = formData.get("targetAdminId");
  if (typeof targetAdminId !== "string" || !targetAdminId) redirect("/admin");
  if (targetAdminId === admin.id) redirect("/admin");

  const target = await prisma.admin.findUnique({
    where: { id: targetAdminId },
  });
  if (!target || target.email !== admin.email) redirect("/admin");

  await switchSessionTo(target.id);
  await recordAudit({
    companyId: target.companyId,
    actorType: "ADMIN",
    actorId: target.id,
    actorLabel: target.name,
    action: "ADMIN_TROCA_EMPRESA",
    detail:
      "Sessão trocada para esta empresa pelo seletor multi-empresas (token rotacionado).",
  });

  redirect("/admin");
}

// Marca o tour guiado do painel como visto PARA ESTE VÍNCULO (empresa atual).
// Chamada quando a pessoa CONCLUI ou PULA o tour — fechar com Esc não marca,
// de propósito: o tour volta no próximo acesso até uma decisão explícita.
export async function completeTour(): Promise<void> {
  const acesso = await requirePainelAccess();
  if (!acesso.ok) return;
  await prisma.admin.update({
    where: { id: acesso.admin.id },
    data: { tourCompletedAt: new Date() },
  });
}

export async function logout(): Promise<void> {
  const admin = await getSessionAdmin();
  if (admin) {
    await recordAudit({
      companyId: admin.companyId,
      actorType: "ADMIN",
      actorId: admin.id,
      actorLabel: admin.name,
      action: "ADMIN_LOGOUT",
    });
  }
  await destroySession();
  redirect("/admin/login");
}
