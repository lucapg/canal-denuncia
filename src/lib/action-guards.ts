import type { z } from "zod";
import { verifyTurnstile } from "./auth/turnstile";

// Guardas comuns do preâmbulo das server actions: anti-bot e primeiro erro do
// zod. Só o MECANISMO é compartilhado — as mensagens de rate limit ficam em
// cada action (variam de copy) e o limite por origem mora em client-key.ts.
//
// Este módulo é importado pelo canal do denunciante (src/app/c/**): NUNCA
// importar aqui client-key.ts nem nada que leia IP/headers (docs/anonimato.md).

export const ERRO_TURNSTILE = "Confirme que você é humano e tente de novo.";
export const ERRO_DADOS = "Dados inválidos.";

// Turnstile (quando configurado): lê o token do próprio FormData.
export async function checarHumano(formData: FormData): Promise<boolean> {
  return verifyTurnstile(formData.get("cf-turnstile-response"));
}

// Mensagem do primeiro issue de um safeParse que falhou.
export function primeiroErro(
  parsed: { error: z.ZodError },
  fallback: string = ERRO_DADOS,
): string {
  return parsed.error.issues[0]?.message ?? fallback;
}
