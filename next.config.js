/** @type {import('next').NextConfig} */
// 'unsafe-eval' apenas em dev: o runtime de desenvolvimento do Next depende de
// eval (source maps/HMR); sem ele a hidratação falha e os formulários caem no
// modo sem JS. Em produção a CSP permanece estrita.
// challenges.cloudflare.com: script e iframe do Turnstile (anti-bot dos
// formulários públicos) — exigência documentada do widget.
const scriptSrc =
  process.env.NODE_ENV === "development"
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com"
    : "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com";

const securityHeaders = [
  {
    key: "Content-Security-Policy",
    // 'unsafe-inline' em style é necessário para o CSS inline do MVP.
    value: `default-src 'self'; ${scriptSrc}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src https://challenges.cloudflare.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`,
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
  {
    key: "Permissions-Policy",
    value: "geolocation=(), microphone=(), camera=()",
  },
  // HSTS: só faz efeito quando servido via HTTPS (o navegador ignora o header
  // em HTTP puro, então em dev local não muda nada). 1 ano + subdomínios.
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  },
];

const nextConfig = {
  reactStrictMode: true,
  // Lint roda em passo separado (`npm run lint`), não no build: manter o
  // `next build` com o mesmo comportamento de antes do ESLint entrar no repo.
  eslint: { ignoreDuringBuilds: true },
  // Não anunciar o framework no header x-powered-by.
  poweredByHeader: false,
  // Anexos do relato (até 5 x 5 MB): o limite padrão de 1 MB das server
  // actions não comporta o upload.
  experimental: {
    serverActions: {
      bodySizeLimit: "30mb",
      // Origens extras das server actions para o caminho interno do
      // /backoffice (tailscale serve e túnel SSH) — sem isso o Next recusa o
      // POST de login quando Origin e Host divergem do domínio público.
      // Nome MagicDNS da tailnet; não é segredo (só resolve dentro dela).
      allowedOrigins: [
        "droops.tail33cab9.ts.net",
        "droops.tail33cab9.ts.net:8443",
        "localhost:3300",
        "127.0.0.1:3300",
      ],
    },
  },
  // Build enxuto para o Docker: .next/standalone traz server.js + só os
  // node_modules realmente usados (sem devDependencies).
  output: "standalone",
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // O histórico público de versões do Termo saiu do ar em 17/08/2026 (o
  // produto ainda não tinha cliente e as versões eram iteração de
  // desenvolvimento). O link circulou no rodapé do site e em e-mails já
  // enviados aos administradores: em vez de 404, leva ao Termo vigente.
  async redirects() {
    return [
      { source: "/termos/historico", destination: "/termos", permanent: true },
      {
        source: "/termos/historico/:path*",
        destination: "/termos",
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;
