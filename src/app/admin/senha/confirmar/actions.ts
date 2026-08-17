"use server";

import { z } from "zod";
import { tokenKey } from "@/lib/token";
import { prisma } from "@/lib/db";
import { destroySession } from "@/lib/session";
import { publicBaseUrl } from "@/lib/public-url";
import { sendPasswordChangedNoticeEmail } from "@/lib/email";
import { recordAudit } from "@/lib/audit";
import { rateLimitBySource } from "@/lib/ratelimit";
import { clientKey } from "@/lib/client-key";

const confirmSchema = z.object({ token: z.string().min(1).max(200) });

export type ConfirmChangeState = { ok: boolean; error?: string };

const INVALID_MSG =
  "Link inválido ou expirado. Peça a troca de novo pelo painel.";

// Segunda etapa da troca de senha do próprio usuário (/admin/senha): aplica a
// senha guardada no PasswordChangeRequest cujo token veio pelo e-mail. Só
// roda no POST do botão — o GET da página não muda nada (scanners de e-mail
// abrem links). Página pública: quem confirma pode não estar mais logado.
export async function confirmPasswordChange(
  _prev: ConfirmChangeState,
  formData: FormData,
): Promise<ConfirmChangeState> {
  const rl = rateLimitBySource(
    "pwchange-confirm",
    await clientKey(),
    { limit: 10, windowMs: 60_000 },
    { limit: 300, windowMs: 60_000 },
  );
  if (!rl.ok) {
    return {
      ok: false,
      error: "Muitas tentativas. Aguarde um minuto e tente novamente.",
    };
  }

  const parsed = confirmSchema.safeParse({ token: formData.get("token") });
  if (!parsed.success) return { ok: false, error: INVALID_MSG };

  const request = await prisma.passwordChangeRequest.findUnique({
    where: { token: tokenKey(parsed.data.token) },
    include: { admin: true },
  });
  if (!request || request.usedAt || request.expiresAt <= new Date()) {
    return { ok: false, error: INVALID_MSG };
  }

  const email = request.admin.email;

  // Credencial unificada por e-mail (avaliador multi-empresas): a nova senha
  // vale para TODOS os vínculos da pessoa. Marca o pedido como usado e derruba
  // TODAS as sessões do e-mail — inclusive a que pediu a troca (força novo
  // login em qualquer dispositivo, em qualquer empresa).
  // Consumo ATÔMICO do token: só quem marcar usedAt (de null → agora) aplica a
  // senha. Duas confirmações concorrentes → uma vence, a outra vê "inválido"
  // (check de segurança 16/08, ressalva 2).
  const aplicado = await prisma.$transaction(async (tx) => {
    const consumido = await tx.passwordChangeRequest.updateMany({
      where: { id: request.id, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    if (consumido.count !== 1) return false;
    await tx.admin.updateMany({
      where: { email },
      data: { passwordHash: request.newPasswordHash },
    });
    await tx.session.deleteMany({ where: { admin: { email } } });
    return true;
  });
  if (!aplicado) return { ok: false, error: INVALID_MSG };
  // Se quem confirmou está no mesmo navegador que pediu, limpa o cookie
  // (a sessão já não existe no banco).
  await destroySession();

  await recordAudit({
    companyId: request.admin.companyId,
    actorType: "ADMIN",
    actorId: request.adminId,
    actorLabel: request.admin.name,
    action: "SENHA_ALTERADA",
    detail:
      "Senha alterada pelo próprio usuário, confirmada por link de e-mail; todas as sessões encerradas.",
  });

  // Aviso pós-troca (best-effort): quem não reconhece a alteração tem o
  // caminho do "Esqueci minha senha".
  await sendPasswordChangedNoticeEmail({
    to: email,
    adminName: request.admin.name,
    loginUrl: `${await publicBaseUrl()}/admin/login`,
  });

  return { ok: true };
}
