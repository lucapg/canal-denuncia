/** @type {import('next').NextConfig} */
// 'unsafe-eval' apenas em dev: o runtime de desenvolvimento do Next depende de
// eval (source maps/HMR); sem ele a hidratação falha e os formulários caem no
// modo sem JS. Em produção a CSP permanece estrita.
const scriptSrc =
  process.env.NODE_ENV === "development"
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
    : "script-src 'self' 'unsafe-inline'";

const securityHeaders = [
  {
    key: "Content-Security-Policy",
    // 'unsafe-inline' em style é necessário para o CSS inline do MVP.
    value: `default-src 'self'; ${scriptSrc}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`,
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "Permissions-Policy", value: "geolocation=(), microphone=(), camera=()" },
];

const nextConfig = {
  reactStrictMode: true,
  // Build enxuto para o Docker: .next/standalone traz server.js + só os
  // node_modules realmente usados (sem devDependencies).
  output: "standalone",
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

module.exports = nextConfig;
