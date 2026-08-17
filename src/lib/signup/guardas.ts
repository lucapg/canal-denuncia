// Guardas do cadastro self-service (/comecar) e da confirmação do e-mail:
// rate limit por origem, anti-bot e as checagens de duplicidade (e-mail do
// responsável e CNPJ). As duas últimas são reusadas pelo cadastro manual do
// backoffice (/backoffice/empresas/nova) — as MENSAGENS de erro continuam em
// cada fluxo, porque a copy é diferente (self-service fala com a empresa;
// backoffice fala com o operador).
//
// Importa client-key.ts (lê IP): NUNCA importar este módulo de src/app/c/**
// (canal do denunciante — docs/anonimato.md).

import { prisma } from "@/lib/db";
import { limitarPorOrigem } from "@/lib/client-key";
import { checarHumano, ERRO_TURNSTILE } from "@/lib/action-guards";

// Mensagens do self-service (mesmas nos dois momentos: cadastro e confirmação).
export const ERRO_EMAIL_EXISTE =
  "Já existe uma conta com este e-mail. Use a área do responsável para entrar.";
export const ERRO_CNPJ_EXISTE =
  "Já existe uma conta para este CNPJ. Use a área do responsável para entrar ou fale conosco.";
export const ERRO_RATE_LIMIT_CADASTRO =
  "Muitas tentativas de cadastro. Tente novamente em instantes.";
export const ERRO_RATE_LIMIT_CONFIRMACAO =
  "Muitas tentativas. Tente novamente em instantes.";

// Preâmbulo do submit do /comecar: rate limit (por origem 3/min; teto global
// 30/min — cada cadastro envia e-mail) e anti-bot (quando configurado).
// Devolve a mensagem de bloqueio, ou null para seguir.
export async function bloqueioDoCadastro(
  formData: FormData,
): Promise<string | null> {
  const rl = await limitarPorOrigem(
    "signup",
    { limit: 3, windowMs: 60_000 },
    { limit: 30, windowMs: 60_000 },
  );
  if (!rl.ok) return ERRO_RATE_LIMIT_CADASTRO;
  if (!(await checarHumano(formData))) return ERRO_TURNSTILE;
  return null;
}

// Rate limit defensivo do endpoint de confirmação (10/min por origem; teto
// 200/min). Devolve a mensagem de bloqueio, ou null para seguir.
export async function bloqueioDaConfirmacao(): Promise<string | null> {
  const rl = await limitarPorOrigem(
    "signup-confirm",
    { limit: 10, windowMs: 60_000 },
    { limit: 200, windowMs: 60_000 },
  );
  return rl.ok ? null : ERRO_RATE_LIMIT_CONFIRMACAO;
}

// E-mail do responsável já tem conta (em QUALQUER empresa): o self-service e o
// cadastro manual criam empresa NOVA — quem já usa a plataforma abre outra
// empresa pelo suporte/onboarding ou pelo vínculo multi-empresas do painel.
export async function emailJaExiste(email: string): Promise<boolean> {
  const existing = await prisma.admin.findFirst({
    where: { email },
    select: { id: true },
  });
  return Boolean(existing);
}

// CNPJ único por empresa. Guardamos o CNPJ sempre formatado
// ("00.000.000/0000-00"), então a comparação é pelo valor formatado.
export async function cnpjJaExiste(cnpjFormatado: string): Promise<boolean> {
  const clash = await prisma.company.findFirst({
    where: { cnpj: cnpjFormatado },
    select: { id: true },
  });
  return Boolean(clash);
}

// Corrida rara: dois cadastros simultâneos do mesmo CNPJ passam pela checagem
// prévia, mas o índice único de Company.cnpj barra o segundo (P2002). Vira o
// mesmo erro amigável da checagem normal.
export function isUniqueConstraintError(e: unknown): boolean {
  return (
    typeof e === "object" &&
    e !== null &&
    (e as { code?: string }).code === "P2002"
  );
}
