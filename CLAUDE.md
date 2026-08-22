# CLAUDE.md — canal-denuncia (FarolSeguro)

Canal de denúncias SaaS (Next.js + Prisma + SQLite, tudo em pt-BR). Produção
numa VPS via Docker (`ssh vps`, app em `/home/ubuntu/farolseguro-app`).

## Regras do projeto

- **Frontend**: siga sempre `docs/diretrizes-frontend.md` (estética distinta,
  sem visual genérico de IA; restrições de privacidade e acessibilidade do
  produto prevalecem).
- **Preços e faixas**: fonte única em `src/lib/billing/plans.ts` — nunca hardcodar
  valores em outro lugar.
- **Termos**: qualquer mudança no texto de `src/content/legal/termos.tsx`
  exige registrar a versão nova em `TERMS_HISTORY` e subir
  `CURRENT_TERMS_VERSION` em `src/lib/termo/versoes.ts` (fonte única — resumo,
  data, material/effectiveFrom) e sincronizar `docs/termo-de-adesao.md`. O site
  publica só a versão vigente: não há histórico público de versões. Passo a
  passo em `docs/termos-versionamento.md`.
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
  rede interna da VPS). Nos ignores, `.env*` com curinga: `.env` seco não cobre
  `.env.local`, que é o nome mais provável de um segredo real.
- **Histórico da triagem mora em DOIS formatos**: evento novo é linha de
  `ScreeningEvent` (INSERT, nunca reescrito); o anterior à tabela ficou imutável
  em `Report.screeningInfoEnc`, sem backfill. Ler só um lado devolve histórico
  incompleto — e na guarda do refino por IA isso libera quem um humano
  restringiu antes de a tabela existir. Tocar o histórico no banco é privilégio
  de `lerEventosDeTriagem` (`src/lib/caso/screening-info.ts`) e de
  `temRestricaoManual` (`caso/ai-triage.ts`), e cada uma consulta os dois lados.
  `test/screening-historico-fonte.test.ts` vigia: um leitor novo em `src/`, ou
  uma dessas duas perdendo um dos formatos, derruba o teste. Leitura nova
  (métrica, purga) nasce DENTRO de `screening-info.ts` — o arquivo já é leitor
  permitido, e não precisa de mais nada. Só declare em `LEITURAS_COMBINADAS` a
  função que precisa do histórico COMPLETO: declarar OBRIGA a consultar os dois
  formatos no próprio corpo, e uma métrica que legitimamente só toca a tabela
  não teria como cumprir isso (medido: declarar uma contagem por período faz o
  teste falhar). Arquivo novo na allowlist é a exceção, e custa declarar uma
  leitura combinada de verdade.
- **Relatório à fiscalização** (`src/lib/relatorio-fiscalizacao/`, docs em
  `docs/relatorio-fiscalizacao.md`): o módulo nunca importa `src/lib/caso/crypto.ts`,
  `caso/screening.ts` nem `caso/reports.ts`; toda leitura Prisma usa as seleções
  whitelist de `selecao.ts`; qualquer campo novo no snapshot passa pela guarda
  (`guarda.ts`) e pelo canário (T1). Antes de mexer, rodar
  `node --import tsx --test test/relatorio-fiscalizacao-*.test.ts` e
  `npx tsc --noEmit -p .`.
- **Nada de referência mutável na cadeia de build**: a base do Dockerfile é
  pinada por digest nas DUAS etapas e as actions do `ci.yml` por SHA de commit,
  com `# vX.Y.Z` ao lado — e a versão tem de ser a última coisa da linha, senão
  o Dependabot para de sincronizar aquele comentário e ele passa a mentir.
  `.github/dependabot.yml` propõe as trocas: `docker` com `ignore` de major
  (trocar a major da base é lote próprio, com teste), `github-actions` sem — a
  assimetria é deliberada, porque uma action EXECUTA no PR que a propõe e
  quebra visível antes do merge, enquanto a imagem não é construída por job
  nenhum. Ao revisar um PR desses, a pergunta é OUTRA em cada ecossistema: num
  PR de **docker**, o digest é índice multi-arch com `linux/arm64` (a VPS é
  aarch64) e qual `NODE_VERSION` vem dentro? Num PR de **action**, a TAG oficial
  aponta para aquele SHA (commit responder 200 não prova nada — o GitHub serve
  commit de fork pelo repositório pai) e o comentário bate? Num bump de major da
  base, trocar TAMBÉM `node-version` no `ci.yml`, que é constante à mão sem
  vínculo com o Dockerfile. **CI verde não diz que a imagem funciona**: nenhum
  job constrói o Dockerfile. E **nunca ligue auto-merge** nesses PRs: com ele a
  referência volta a mudar sem revisão, que é tudo o que o pin comprou.
- **Publicação**: commit local livre; push e deploy só com pedido explícito do
  Lucas.
- **Checkout da VPS é só para build**: nunca editar arquivos, rodar
  `npm install`/`next build` nem criar arquivos em `/home/ubuntu/farolseguro-app`
  fora do que `scripts/deploy-farolseguro.sh` faz — um `git pull` +
  `docker compose build` à mão pula backup, consulta ao CI, resguardo da imagem
  e a confirmação humana. Todo código nasce no repositório
  local e chega lá pelo git (em 13/08 código foi editado direto na VPS e ficou
  fora do versionamento — auditoria 16/08, achado A2).
- **Deploy é pelo script, e quem aperta o botão é o Lucas**:
  `scripts/deploy-farolseguro.sh` roda NA VPS e faz, nesta ordem — exige árvore
  limpa, mostra os commits e o diff do `prisma/schema.prisma`, consulta o CI do
  commit que vai entrar (sem estar verde, o "s" de sempre aborta e prosseguir
  exige digitar `deploy-sem-ci`, que fica no log), roda o backup completo,
  guarda a imagem no ar sob `<repo>:rollback`, faz `merge --ff-only` do SHA que
  consultou — não um pull novo, senão entregaria commit cujo CI ninguém viu —,
  reconstrói, sobe e espera o healthcheck. O `read` de confirmação é controle
  humano: quem lê o diff do schema decide. Agente não executa o script nem
  responde ao `read` por ninguém.
  Voltar atrás é `docker tag <repo>:rollback <repo>` + `up -d --no-build
  --force-recreate` (segundos), com `git reset --hard` ANTES, para o log não
  nomear um commit que não é o que roda.
