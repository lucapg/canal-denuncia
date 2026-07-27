"use client";

import Script from "next/script";

// Widget do Cloudflare Turnstile (renderização implícita): o script insere o
// desafio no div .cf-turnstile e adiciona o token como campo oculto
// "cf-turnstile-response" no formulário pai. Sem siteKey (feature desligada),
// não renderiza nada. O siteKey vem do servidor via prop — lido em runtime,
// sem depender de variável NEXT_PUBLIC embutida no build.
export function Turnstile({ siteKey }: { siteKey: string | null }) {
  if (!siteKey) return null;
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
