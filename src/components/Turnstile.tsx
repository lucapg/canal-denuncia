"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

// Widget do Cloudflare Turnstile. O script é carregado uma vez (next/script
// deduplica pela URL) e o desafio é renderizado EXPLICITAMENTE no div — a
// renderização implícita (class="cf-turnstile") só varre o DOM quando o
// script carrega, e deixaria sem widget qualquer formulário montado depois
// (ex.: o chat do acompanhamento, que aparece após o login por protocolo).
// O widget adiciona o token como campo oculto "cf-turnstile-response" no
// formulário pai. Sem siteKey (feature desligada ou chave de teste bloqueada
// em produção por turnstileSiteKey()), não renderiza — em desenvolvimento
// mostra um aviso explícito para não parecer que há verificação. O siteKey
// vem do servidor via prop — lido em runtime, sem depender de variável
// NEXT_PUBLIC embutida no build.
//
// `resetKey`: o token é de uso único, então um formulário que continua na
// tela depois de responder (login com senha errada, chat que envia várias
// mensagens) precisa de um token novo a cada tentativa. Passe o estado da
// action (muda a cada resposta) e o widget é reiniciado.
//
// Privacidade: o widget não coleta dados pessoais do denunciante (mesma
// camada já usada no formulário de denúncia; a Cloudflare já é o proxy).

type TurnstileApi = {
  render: (
    el: HTMLElement,
    opts: { sitekey: string; language?: string },
  ) => string;
  reset: (id?: string) => void;
  remove: (id?: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js";

export function Turnstile({
  siteKey,
  resetKey,
}: {
  siteKey: string | null;
  resetKey?: unknown;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [ready, setReady] = useState(false);

  // Script já presente (navegação client-side entre páginas com o widget):
  // onReady do next/script também cobre este caso, mas não custa garantir.
  useEffect(() => {
    if (window.turnstile) setReady(true);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    const api = window.turnstile;
    if (!ready || !siteKey || !el || !api) return;
    const id = api.render(el, { sitekey: siteKey, language: "pt-BR" });
    widgetIdRef.current = id;
    return () => {
      widgetIdRef.current = null;
      try {
        api.remove(id);
      } catch {
        // widget já removido junto com o DOM
      }
    };
  }, [ready, siteKey]);

  useEffect(() => {
    const id = widgetIdRef.current;
    if (!id || !window.turnstile) return;
    try {
      window.turnstile.reset(id);
    } catch {
      // widget ainda não renderizado: nada a reiniciar
    }
  }, [resetKey]);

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
        src={SCRIPT_SRC}
        strategy="afterInteractive"
        onReady={() => setReady(true)}
      />
      <div ref={containerRef} style={{ marginTop: 14 }} />
    </>
  );
}
