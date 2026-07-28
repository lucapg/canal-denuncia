"use client";

import Script from "next/script";

// Widget do Cloudflare Turnstile (renderização implícita): o script insere o
// desafio no div .cf-turnstile e adiciona o token como campo oculto
// "cf-turnstile-response" no formulário pai. Sem siteKey (feature desligada
// ou chave de teste bloqueada em produção por turnstileSiteKey()), não
// renderiza o widget — em desenvolvimento mostra um aviso explícito para não
// parecer que há verificação. O siteKey vem do servidor via prop — lido em
// runtime, sem depender de variável NEXT_PUBLIC embutida no build.
export function Turnstile({ siteKey }: { siteKey: string | null }) {
  if (!siteKey) {
    if (process.env.NODE_ENV !== "production") {
      return (
        <p style={{ marginTop: 14, fontSize: 13, color: "#8a8a8a" }}>
          Verificação anti-bot desativada (TURNSTILE_SITE_KEY ausente ou chave
          de teste). Aviso visível apenas em desenvolvimento.
        </p>
      );
    }
    return null;
  }
  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js"
        strategy="afterInteractive"
      />
      <div
        className="cf-turnstile"
        data-sitekey={siteKey}
        data-language="pt-BR"
        style={{ marginTop: 14 }}
      />
    </>
  );
}
