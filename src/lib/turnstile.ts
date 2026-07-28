// Verificação do Cloudflare Turnstile ("confirme que é humano") no servidor.
// Feature opcional: sem NENHUMA das chaves (TURNSTILE_SITE_KEY e
// TURNSTILE_SECRET_KEY), o recurso fica desligado — o widget não aparece e a
// checagem é aprovada. Em produção, configuração parcial ou chaves de TESTE
// da Cloudflare falham FECHADO (o envio é rejeitado) para nunca aparentar uma
// verificação que não existe.
// O widget não coleta dados pessoais do denunciante (compatível com a
// promessa de anonimato; a Cloudflare já é a camada de proteção do site).

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

// Chaves de teste/dummy da Cloudflare começam com "1x", "2x" ou "3x" seguidos
// de zeros (ex.: sitekey 1x00000000000000000000AA, secret
// 1x0000000000000000000000000000000AA) e aprovam/reprovam sem desafio real —
// o widget aparece "sempre marcado". Chaves reais começam com "0x".
const TEST_KEY = /^[123]x0+/;

function isProd(): boolean {
  return process.env.NODE_ENV === "production";
}

export function turnstileSiteKey(): string | null {
  const key = process.env.TURNSTILE_SITE_KEY || null;
  if (!key) return null;
  if (TEST_KEY.test(key)) {
    if (isProd()) {
      console.error(
        "[turnstile] TURNSTILE_SITE_KEY é uma chave de TESTE da Cloudflare; " +
          "o widget não será exibido em produção. Configure a chave real do " +
          "widget (dash.cloudflare.com → Turnstile).",
      );
      return null;
    }
    console.warn(
      "[turnstile] Usando chave de TESTE da Cloudflare: o widget aprova " +
        "sozinho e não protege nada (ok apenas em desenvolvimento).",
    );
  }
  return key;
}

export async function verifyTurnstile(
  token: FormDataEntryValue | null,
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY || "";
  const siteKey = process.env.TURNSTILE_SITE_KEY || "";

  // Feature inteiramente desligada: sem chaves não há widget nem token.
  if (!secret && !siteKey) return true;

  if (isProd()) {
    // Fail closed: em produção, configuração parcial ou chave de teste
    // rejeita o envio em vez de fingir que a verificação aconteceu.
    if (!secret || !siteKey) {
      console.error(
        "[turnstile] Configuração incompleta em produção (defina " +
          "TURNSTILE_SITE_KEY e TURNSTILE_SECRET_KEY, ou nenhuma das duas). " +
          "Envio rejeitado.",
      );
      return false;
    }
    if (TEST_KEY.test(secret) || TEST_KEY.test(siteKey)) {
      console.error(
        "[turnstile] Chave de TESTE da Cloudflare detectada em produção. " +
          "Envio rejeitado — configure as chaves reais do widget.",
      );
      return false;
    }
  } else if (!secret) {
    console.warn(
      "[turnstile] TURNSTILE_SITE_KEY definida sem TURNSTILE_SECRET_KEY; " +
        "checagem aprovada apenas em desenvolvimento.",
    );
    return true;
  }

  if (typeof token !== "string" || !token) return false;

  try {
    const res = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }),
    });
    const data = (await res.json()) as { success?: boolean };
    // Secret inválido faz a Cloudflare responder success: false → rejeita.
    return Boolean(data.success);
  } catch (err) {
    // Indisponibilidade da Cloudflare (rede/timeout) não pode bloquear uma
    // denúncia — decisão de produto. Não se confunde com secret ausente ou
    // inválido, que falham fechado acima.
    console.error("[turnstile] siteverify indisponível; envio liberado.", err);
    return true;
  }
}
