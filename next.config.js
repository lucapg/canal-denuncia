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
  { key: "Permissions-Policy", value: "geolocation=(), microphone=(), camera=()" },
];

const nextConfig = {
  reactStrictMode: true,
  // Anexos do relato (até 5 x 5 MB): o limite padrão de 1 MB das server
  // actions não comporta o upload.
  experimental: {
    serverActions: { bodySizeLimit: "30mb" },
  },
  // Build enxuto para o Docker: .next/standalone traz server.js + só os
  // node_modules realmente usados (sem devDependencies).
  output: "standalone",
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

module.exports = nextConfig;
