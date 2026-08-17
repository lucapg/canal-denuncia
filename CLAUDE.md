# CLAUDE.md — canal-denuncia (FarolSeguro)

Canal de denúncias SaaS (Next.js + Prisma + SQLite, tudo em pt-BR). Produção
numa VPS via Docker (`ssh vps`, app em `/home/ubuntu/farolseguro-app`).

## Regras do projeto

- **Frontend**: siga sempre `docs/diretrizes-frontend.md` (estética distinta,
  sem visual genérico de IA; restrições de privacidade e acessibilidade do
  produto prevalecem).
- **Preços e faixas**: fonte única em `src/lib/billing/plans.ts` — nunca hardcodar
  valores em outro lugar.
- **Termos**: qualquer mudança no texto de `src/app/termos/page.tsx` exige
  registrar a versão nova em `TERMS_HISTORY` e subir `CURRENT_TERMS_VERSION`
  em `src/lib/termo/versoes.ts` (fonte única — resumo, data, material/effectiveFrom),
  sincronizar `docs/termo-de-adesao.md` e arquivar a versão que sai em
  `docs/termos-historico/` + `src/content/termos/`. Passo a passo em
  `docs/termos-versionamento.md`.
- **Schema**: o container aplica `prisma db push --accept-data-loss` no start —
  conferir o diff do schema antes de cada deploy.
- **Privacidade**: relatos e campos sensíveis são criptografados; relatórios só
  expõem metadados; nenhum dado vai a serviço externo (IA é local via Ollama na
  rede interna da VPS).
- **Relatório à fiscalização** (`src/lib/relatorio-fiscalizacao/`, docs em
  `docs/relatorio-fiscalizacao.md`): o módulo nunca importa `src/lib/crypto.ts`,
  `screening.ts` nem `reports.ts`; toda leitura Prisma usa as seleções
  whitelist de `selecao.ts`; qualquer campo novo no snapshot passa pela guarda
  (`guarda.ts`) e pelo canário (T1). Antes de mexer, rodar
  `node --import tsx --test test/relatorio-fiscalizacao-*.test.ts` e
  `npx tsc --noEmit -p .`.
- **Publicação**: commit local livre; push e deploy só com pedido explícito do
  Lucas.
- **Checkout da VPS é só para build**: nunca editar arquivos, rodar
  `npm install`/`next build` nem criar arquivos em `/home/ubuntu/farolseguro-app`
  fora do `git pull` + `docker compose build`. Todo código nasce no repositório
  local e chega lá pelo git (em 13/08 código foi editado direto na VPS e ficou
  fora do versionamento — auditoria 16/08, achado A2). Antes de cada deploy:
  `git status` limpo na VPS, backup (`backup-farolseguro.sh`) e diff do schema.
