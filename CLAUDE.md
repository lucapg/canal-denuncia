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
- **Idioma do código**: **camada Prisma/schema em inglês** — nomes de models,
  campos, enums e tudo que o Prisma Client gera (`Report.descriptionEnc`,
  `Company.subscriptionEndsAt`, `AuditLog.actorType`) continua como está.
  **Camada de domínio e UI em pt-BR** — funções, variáveis, tipos próprios,
  componentes, rotas e mensagens (`carregarCasoParaPainel`, `assinaturaVencida`,
  `avaliaCota`, `CasoPainel`, `/admin/denuncias`). Não misture os dois idiomas
  no mesmo arquivo nem no mesmo identificador. Ao tocar num arquivo que ainda
  mistura, renomeie o arquivo inteiro num commit só, atualizando os chamadores.
  Pendências conhecidas: as server actions de `src/app/admin/denuncias/[id]/actions.ts`
  (`changeStatus`, `changePriority`, `restrictEvaluator`, `addNote`,
  `replyToReporter`), `requirePainelAccess` em `src/lib/auth/session.ts`,
  `porteConflitaComHeadcount` em `src/lib/billing/plans.ts`, `fmtGB` em
  `src/lib/infra.ts` e o par `src/lib/termo/versoes.ts` × `aceite.ts`.
- **`src/lib` por domínio**: `auth/`, `caso/`, `billing/`, `signup/`, `termo/`,
  `backoffice/`, `painel-relatorio/`, `email/`, `relatorio-fiscalizacao/`. Na
  raiz ficam só os transversais (`db`, `formato`, `audit`, `validation`,
  `constants`, `brand`, `http`, `action-state`, `action-guards`, `ttl`,
  `infra`, `image`, `copy`, `nr1`, `protocol`, `public-url`, `mask-email`,
  `form-validation`). Módulo novo nasce dentro do domínio dele; nada de
  re-export criando dois caminhos para a mesma coisa.
  **Invariante de anonimato**: `src/lib/auth/` NÃO pode ganhar um `index.ts`
  (barril). É a ausência dele que impede o canal do denunciante (`src/app/c/**`)
  de arrastar `client-key.ts` — leitor de IP — por um import transitivo;
  `test/anonimato-fonte.test.ts` vigia o fecho de imports.
- **Schema**: o container aplica `prisma db push --accept-data-loss` no start —
  conferir o diff do schema antes de cada deploy.
- **Privacidade**: relatos e campos sensíveis são criptografados; relatórios só
  expõem metadados; nenhum dado vai a serviço externo (IA é local via Ollama na
  rede interna da VPS).
- **Relatório à fiscalização** (`src/lib/relatorio-fiscalizacao/`, docs em
  `docs/relatorio-fiscalizacao.md`): o módulo nunca importa `src/lib/caso/crypto.ts`,
  `caso/screening.ts` nem `caso/reports.ts`; toda leitura Prisma usa as seleções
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
