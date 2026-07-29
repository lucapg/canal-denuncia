# CLAUDE.md — canal-denuncia (FarolSeguro)

Canal de denúncias SaaS (Next.js + Prisma + SQLite, tudo em pt-BR). Produção
numa VPS via Docker (`ssh vps`, app em `/home/ubuntu/farolseguro-app`).

## Regras do projeto

- **Frontend**: siga sempre `docs/diretrizes-frontend.md` (estética distinta,
  sem visual genérico de IA; restrições de privacidade e acessibilidade do
  produto prevalecem).
- **Preços e faixas**: fonte única em `src/lib/plans.ts` — nunca hardcodar
  valores em outro lugar.
- **Termos**: qualquer mudança no texto de `src/app/termos/page.tsx` exige
  subir `TERMS_VERSION` em `src/app/comecar/actions.ts` e sincronizar
  `docs/termo-de-adesao.md`.
- **Schema**: o container aplica `prisma db push --accept-data-loss` no start —
  conferir o diff do schema antes de cada deploy.
- **Privacidade**: relatos e campos sensíveis são criptografados; relatórios só
  expõem metadados; nenhum dado vai a serviço externo (IA é local via Ollama na
  rede interna da VPS).
- **Publicação**: commit local livre; push e deploy só com pedido explícito do
  Lucas.
