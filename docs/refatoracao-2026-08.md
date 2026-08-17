# Refatoração do FarolSeguro — plano (17/08/2026)

Base: `e1c38db` (26 mil linhas em 171 arquivos `src/`, `globals.css` com 5.457
linhas, 80 testes, sem lint funcional). Quatro levantamentos somente-leitura em
`refatoracao-2026-08/` (estrutura, duplicação, código morto/consistência, CSS).
Regra de ouro: **refatoração preserva comportamento** — cada bloco sai com
`tsc` limpo, testes passando (os 80 + os novos) e `next build` ok; o que muda
saída visível (ex.: fuso horário) é registrado aqui e testado antes.

## Diagnóstico em uma frase

Base limpa em `any`/TODOs/erros engolidos e com um bom modelo interno
(`src/lib/relatorio-fiscalizacao/`), mas: (1) lógica de negócio dentro de
`page.tsx` (KPIs, MRR, máquina de estados de billing) sem teste; (2) muita
duplicação pequena (formatação de datas em 14 lugares, `SubmitButton` em 12,
preâmbulo de action em 9…); (3) sem ESLint/Prettier/`noUnusedLocals`; (4) CSS
monolítico com ~210 linhas mortas e variáveis subusadas; (5) **bug real de fuso**:
várias telas formatam datas sem `timeZone` (dia errado antes das 21h BRT).

## Fase 1 — baixo risco (executada em 17/08/2026)

| Bloco | Conteúdo | Verificação |
|---|---|---|
| A. Ferramental | ESLint flat (`next/core-web-vitals` + `next/typescript`) com `ignoreDuringBuilds` no primeiro passo, Prettier, `noUnusedLocals`/`noUnusedParameters`; `npm run lint` funcional | lint limpo em `src/lib`, warnings do resto listados |
| B. Limpeza | exports mortos (`textMentionsMember`, `screenMembers`, `PRIORITY_VALUES`, `inicioDoDia`/`fimDoDia`, `FILTRO_TRANSICAO`, `PDF_CREATOR`), `OPEN_STATUSES` único em `constants.ts`, `console.warn` no catch de `ai-triage.ts`, `"use client"` de `PasswordStrength`, `!` em `c/[slug]/actions.ts`, `"Não autorizado."` único, `role: "ADMIN" \| "GESTOR"` em `SessionAdmin` | tsc + testes |
| C. Helpers | `src/lib/formato.ts` (datas/hora/BRL com TZ Brasília + teste — corrige o bug de fuso), `src/lib/action-guards.ts` (rate limit por origem, turnstile, primeiro erro do zod), `requireBackoffice` exportado de `backoffice.ts`, TTLs, `passwordWithConfirm`/`emailField`/CNPJ em `validation.ts`, `sendWelcomeEmail` via `sendBrevoEmail`, `ROLE_LABELS`, `StatusBadge`/`PriorityBadge`, `SubmitButton`/`FormError`/`Notice`, `auditarComoAdmin`/`auditarComoBackoffice`, `respostaArquivo` | tsc + testes + build; grep confirmando zero cópias restantes |
| D. Testes puros | `ai-triage-core`, `plans`, `billing`, `priority`, `validation`, `screening`, `formato` | novos testes passam |
| E. Extrações | KPIs do relatório → `src/lib/relatorio/`, métricas do backoffice → `src/lib/backoffice/`, `statusHero` → `src/lib/billing/hero.ts`, `nr1Status` → `src/lib/nr1.ts` — todos com teste | valores idênticos aos da página (teste de caracterização) |
| F. CSS | corrigir `--ink-500`, `.btn` duplicado, remover ~210 linhas órfãs, reduced-motion no `/diagnostico`, variáveis novas (`--on-ink`, `--warn*`, `--beacon-rgb`, `--ink-rgb`), `.beam` única, badges base, agrupar MQs; split em arquivos importados **no root layout na mesma ordem** (zero mudança de cascata) | build + conferência visual das rotas principais (desktop/390px) |

## Fase 2 — risco médio (decidir com o Lucas antes)

1. Landing `src/app/page.tsx` em seções + `src/content/landing.ts`.
2. Páginas jurídicas com `PaginaLegal` (só a casca; texto de `/termos` intocado — rito de `TERMS_HISTORY`).
3. Fatiar `comecar/actions.ts` (guardas / dados / ativar / pendente) — caminho crítico de cadastro; exige testes antes.
4. DTO de caso descriptografado (`src/lib/cases/detalhe.ts`) — JSX sem `decrypt`.
5. `ActionState` único (14 formatos hoje) — incremental, um formulário por vez.
6. Tabela central de limites em `ratelimit.ts`; `?msg=`/`?erro=` → estado.
7. `DemoJourney` e `AdminTour` divididos; `email.ts` em transporte + templates.
8. CSS em layouts aninhados (`/admin`, `/backoffice`, `/demo`) — ganho de performance, exige conferência visual rota a rota.
9. Convenção de idioma (Prisma em inglês, domínio/UI em pt-BR) e renomeações por arquivo; `src/lib` por domínio com re-exports temporários.
10. Efeitos colaterais em GET (`recordAudit` no relatório, `purgeExpiredAttachments` no dashboard) — mover para actions/cron.

## Registro de execução

Preenchido por bloco conforme os commits entram (hash + o que mudou + o que foi verificado).

- **A. Ferramental — `d29c281`** (17/08/2026). ESLint 9 flat (`eslint.config.mjs`:
  `next/core-web-vitals` + `next/typescript` via FlatCompat, `eslint-config-next@15`
  pareado com o Next 15; unused-vars com prefixo `_`), Prettier (`.prettierrc` 80 col /
  2 espaços / aspas duplas / trailing comma, `.prettierignore`), scripts `lint`,
  `format`, `format:check`; `eslint.ignoreDuringBuilds` no `next.config.js` (lint em
  passo separado); `noUnusedLocals` + `noUnusedParameters` no tsconfig (tsc já saiu
  limpo). Primeiro `npm run lint`: só 3 achados (prefer-const num teste, `<a>`
  proposital do NovaEmpresaForm — disable comentado — e `_n` em plans.ts). Prettier
  aplicado só nos arquivos tocados. Verificado: tsc, 80 testes, `eslint .` = 0/0.
- **B. Limpeza — `0b16a2f`** (17/08/2026). Apagados `textMentionsMember`,
  `screenMembers`, `PRIORITY_VALUES`; `inicioDoDia`/`fimDoDia`, `FILTRO_TRANSICAO` e
  `PDF_CREATOR` **não eram mortos** (uso interno) — só perderam o `export`.
  `OPEN_STATUSES` único em `constants.ts`; `console.warn` nos dois catches do refino
  de IA; `PasswordStrength` sem `"use client"`; `!` trocados por guard em
  `diagnostico/Quiz.tsx` e `c/[slug]/actions.ts`; `NAO_AUTORIZADO_MSG` em
  `session.ts` nos 6 pontos; `SessionAdmin = Pick<Admin,…> & { role: AdminRole }`
  sem cascata. Verificado: tsc, 80 testes, lint 0/0.
- **D. Testes puros — `83406a5`** (17/08/2026). 67 testes novos (147 no total):
  `ai-triage-core` (21, com fetch falso e casos de injeção), `plans` (9), `billing`
  (9), `priority` (7), `validation` (12), `screening` (9). Comportamentos atuais
  anotados sem corrigir: resumo de assinatura com ciclo inválido ("— — válida até"),
  `monthlyPriceForHeadcount(2000+)` = maior faixa × `tierForHeadcount` = ENTERPRISE,
  delimitadores do prompt não escapados no relato. Verificado: tsc, 147 testes,
  `next build` ok, lint 0/0. (`formato.ts` fica para o bloco C.)
- **F. CSS — `3226618`, `e5199a8`, `1fe06fe`, `679926a`, `368f16d`, `c211dbc`**
  (17/08/2026). Um commit por passo: (1) `--ink-500` no `:root`, `.btn`/`.btn:hover`
  fundidos no bloco de botões (depois de `:active`, mesmo resultado), `.law`/
  `.tier-card` com hover junto da definição, `.demo-card` e `.demo-hero .eyebrow`
  fundidos; (2) ~210 linhas órfãs removidas (`.topbar*`, `.dash-charts`/`.dash-bar*`,
  `.lp-hero-card*`, `.lp-trust*`, `.lp-price-note` — grep refeito em `src/**/*.ts(x)`
  antes de cada uma; as "incertas" ficaram); (3) guard de `prefers-reduced-motion`
  para `.quiz-spinner`/`.quiz-verdict` e duas redundâncias do bloco de a11y; (4)
  `--on-ink`, `--on-ink-muted`, `--warn`, `--warn-tint`, `--warn-line`, `--beacon-rgb`,
  `--ink-rgb` — 139 trocas literal→`var()` por busca exata de valor idêntico
  (inclui `#1f7a4d`→`--ok`, `#6b7683`→`--ink-500`, `background: #fff`→`--surface`);
  (5) facho do farol em regra única (`.lp-hero::before, .auth-brand::before,
  .vf-page::before` com `--beam-op`/`--beam-op-edge`/`--beam-at`; animações e
  guards continuam por seção), `.badge-analise,.badge-prio-media` e
  `.badge-arquivada,.badge-prio-baixa` agrupadas, duas MQs 640 consecutivas da
  landing fundidas (as demais não: cascata ou distância do bloco); (6) `globals.css`
  vira 8 `@import` em `src/styles/` (base → landing → publico → painel → backoffice →
  demo → print → a11y), sem editar regra ao mover, com asserção de cobertura do
  arquivo. 5.457 → 5.290 linhas (8 arquivos + 14 do índice). Verificado: `next build`
  ok (CSS sai em 2 chunks na ordem certa); diff cascata-consciente do CSS gerado
  antes/depois (por seletor+contexto, última declaração vence): só as 35 regras
  órfãs removidas, os 2 guards novos do quiz, as trocas literal→var, as variáveis
  novas e a parametrização do facho — nenhuma outra diferença; 30 capturas
  (6 rotas × desktop 1280 e 390px × posições de rolagem, animações congeladas)
  antes/depois **pixel-idênticas**. Duas mudanças de cascata conhecidas e
  invisíveis na tela: com a11y por último, `.billing-opt { transition: none }` em
  movimento reduzido passa a valer (antes era sobrescrito pela definição do toggle);
  com print por último, `.demo-card` herda `margin: 0 0 14px` do `.card` de impressão
  (só ao imprimir /demo). Não feito: `#fff` como cor de texto (não é superfície),
  `.on-dark` e cards-base (exigiriam mudar .tsx), colapso de breakpoints,
  formatação Prettier do CSS (o original também não era; faria o diff explodir).
  Atenção: `prisma generate` rodado num worktree com `node_modules` linkado
  reaponta o client compartilhado para o `prisma/` do worktree — o dev server da
  raiz ficou sem tabela até ser reiniciado (regenerado na raiz em seguida; nos
  builds de verificação usar `npx next build`, não `npm run build`).
- **C. Helpers — `54c00c2`, `5ab03c3`, `4073e3f`, `1ca7595`, `43dfbfe`, `8722e89`,
  `00d3d54`** (17/08/2026). Um commit por passo da ordem sugerida do levantamento
  (85 arquivos, +3.120/−2.663 com o Prettier nos arquivos tocados). (1)
  `sendWelcomeEmail` delega a `sendBrevoEmail` (contrato `Promise<void>` mantido).
  (2) `requireBackoffice()` exportado de `backoffice.ts` (3 cópias + 4 guards inline;
  rotas 401 intocadas); `src/lib/ttl.ts` (`INVITE_TTL_MS`, `RESET_TTL_MS`,
  `CHANGE_TTL_MS`); `emailField()`, `passwordWithConfirm(extras, minMsg)` e
  `cnpjRefinement(opcional)` em `validation.ts` (2 esquemas de senha + o check
  imperativo de `/comecar/confirmar`, mesma ordem de mensagens; 4 e-mails; 2 CNPJs);
  `auditarComoAdmin(admin, action, detail?, reportId?)` e
  `auditarComoBackoffice(companyId, action, detail)` em `audit.ts` (20 + 5 blocos; o
  de "Triagem automática" fica); alias `baseUrl` removido. (3)
  `src/lib/action-guards.ts` com `checarHumano`, `primeiroErro`, `ERRO_TURNSTILE`/
  `ERRO_DADOS` (6 + 12 usos); **desvio**: `limitarPorOrigem(acao, perSource, ceiling)`
  ficou em `src/lib/client-key.ts` (10 usos), não em `action-guards.ts` — o canal do
  denunciante importa `action-guards`, e o único módulo que lê IP tem de continuar
  sendo `client-key` (a verificação `grep -rln client-key src/app/c` de
  `docs/anonimato.md` continuaria passando por tabela, mas mentiria); teste estático
  novo `test/anonimato-fonte.test.ts` vigia os dois lados. Mensagens de rate limit
  seguem em cada action (copy). (4) `SubmitButton` ({label, pendingLabel, className?,
  style?}, "use client"; 13 cópias — o `Pending` do `TrackClient` fica: não
  desabilita o botão), `FormError` (20 blocos; único acréscimo é `role="alert"`),
  `StatusBadge` (6) e `PriorityBadge` (1), `ROLE_LABELS`/`roleLabel` (3). (5)
  `Notice` ({tipo: info|warn, role?, style?} — só existem esses dois visuais no CSS,
  não os 4 do plano; 23 blocos, ficam 3 com classes extras), `voltarCom(path,
  params)` em `redirect-msg.ts` (11 chamadas, `?msg=` fica), `respostaArquivo(arq)`
  em `src/lib/http.ts` (2 routes, headers idênticos), route CSV do painel importa
  `csvField` de `relatorio-fiscalizacao/csv` (módulo isolado sem mudança). (6)
  `src/lib/formato.ts` (`fmtData`, `fmtDataCurta`, `fmtDataExtenso`, `fmtDataHora`,
  `fmtDataHoraMin`, `fmtNumero`, `fmtPreco`, `fmtBRL`, `fmtDuracao`; TZ Brasília +
  pt-BR) com `test/formato.test.ts` escrito antes (6 testes, passa com TZ=UTC,
  America/Sao_Paulo e Asia/Tokyo); 14 helpers locais + `fmtDuration` duplicado +
  chamadas `toLocale*` inline substituídos. **Telas cuja data/hora muda** (antes,
  fuso do servidor = UTC; agora Brasília — o dia seguinte deixa de aparecer entre
  21h e 0h): `/admin` (recebida em), `/admin/denuncias` (datas da lista),
  `/admin/denuncias/[id]` (recebida/atualização/mensagens/notas/anexos/expiração),
  `/admin/relatorio` (tela: gerado em, período, tabela), `/admin/usuarios` (criado
  em), `/admin/assinatura` (datas de vigência), `/backoffice` (todas as datas),
  `/backoffice/empresas` (+ `trialEndsAt` do resultado de nova empresa),
  `/backoffice/empresas/[id]` (datas e trilha) e `/c/[slug]/acompanhar` (agora
  também estável entre servidor e navegador). Sem mudança: as que já tinham TZ
  (termo, emissões, cards de relatório), blog e NR-1 (ancorados ao meio-dia/-03:00),
  preços (inteiros). Não tocados, de propósito: `relatorio-fiscalizacao/datas.ts`,
  `terms.ts`, `asaas.ts`, `backoffice-metrics.ts`, `billing.ts` ("válida até",
  datas ancoradas ao meio-dia), `admin/relatorio/csv/route.ts` (aritmética própria,
  ainda no fuso do servidor) e os rótulos dos gráficos do dashboard. (7)
  `PaginaLegal` ({titulo, subtitulo, rodape, children}) + `RodapeVersao` em
  `/termos`, `/dpa`, `/retencao`, `/privacidade`; texto intocado — conferido no dev
  server: sequência de tags e `textContent` do `<main>` byte a byte iguais nas 4
  rotas (`TERMS_VERSION` não sobe). Verificado: tsc, 155 testes (147 + 6 formato + 2
  anonimato), lint 0/0, `npx next build` em worktree temporário, greps de zero cópias
  por padrão, conferência visual (portal) de /admin, /admin/denuncias/[id],
  /admin/relatorio, /termos, /dpa, /comecar, /c/demo. Deixados para a Fase 2: §3b
  (layout de e-mail) e §10 (provisionamento).
- **E. Extrações — `0800929`, `4ae7440`, `1553816`, `ea9f475`** (17/08/2026).
  Um commit por item, testes de caracterização escritos ANTES de mover (chamando
  a lógica no lugar novo) e páginas comparadas no dev server antes/depois
  (texto extraído do HTML, diff). (1) `/admin/relatorio` →
  `src/lib/painel-relatorio/` (**desvio de nome**: não `src/lib/relatorio/`,
  para não confundir com `relatorio-fiscalizacao/`): `consulta.ts`
  (`listarDenunciasVisiveis` com a triagem de conflito — a rota CSV passa a
  chamar a MESMA função —, `listarUnidades`, `listarTrilhaVisivel` com o filtro
  por papel, `mapaNomesDosAdmins`), `kpis.ts` (puro: `contarPorStatus/
  Categoria/Unidade`, `percentual`, `tempoMedioPrimeiraResposta`,
  `tempoMedioConclusao` pelo `detail` de STATUS_CHANGED, `resumoExecutivo`) e
  `trilha.ts` (`ACTION_LABELS`, `actionLabel`, `resolveActor`,
  `montarLinhasDaTrilha`, tipo `AuditRow` — `AuditTrail.tsx` importa e
  reexporta). `recordAudit` no GET fica (Fase 2, §10). `test/relatorio-kpis.test.ts`
  (14). Diff da página: só "Gerado em" e a contagem de RELATORIO_GERADO na
  trilha (novas gerações); KPIs (34 · 85%/15% · 13 h 49 min · 16 d 12 h · por
  status/categoria/unidade), tabela e CSV byte a byte iguais. (2) `/backoffice`
  → `src/lib/backoffice/metrics.ts` (o antigo `backoffice-metrics.ts` movido —
  único importador era a página, sem re-export — mais `weekStart`,
  `weeklyBuckets(dates, now)`, `mrr`, `mrrPorFaixa`, `contarPorPlano`,
  `funilOptIn`, `trialsExpirandoEm`, `trialsDetalhe`, `renovacoesProximas`
  (regra `subscriptionEndsAt ?? proximoAniversario(subscriptionStartedAt ??
  termsAcceptedAt ?? createdAt)`, `RENOVACAO_DIAS`), `divergentesDePorte`) e
  `consulta.ts` (`carregarPainel(now)`). `test/backoffice-metrics.test.ts`
  (15). Diff da página: só leituras de infra (CPU/memória) e os eventos novos
  da trilha nos histogramas. (3) `/admin/assinatura` →
  `src/lib/billing/hero.ts` (`statusHero(company, now, { podeOperar })`, 7 ramos
  + fallback + nota do GESTOR), `src/lib/billing/contato.ts` (`paymentHref`) e
  `StatusCard.tsx` puro (`src/lib/billing.ts` e `src/lib/billing/` convivem:
  arquivo vence o diretório na resolução). `test/billing-hero.test.ts` (10, datas
  fixas). Diff da página: texto e mailtos iguais; só a largura da barra (ms).
  (4) `nr1Status(now)` → `src/lib/nr1.ts` + `test/nr1.test.ts` (4); landing
  idêntica. Não feitos (Fase 2): seções da landing (§1), DTO descriptografado
  (§4), templates de e-mail (§7). Verificado: tsc, 198 testes (155 + 43), lint
  0/0, `npx next build` em worktree temporário (sem `prisma generate`).
- **Check de segurança da Fase 1 — LIBERADO** (17/08/2026). Ressalvas atendidas antes do
  push: (1) CI mínimo em `.github/workflows/ci.yml` — tsc, lint, testes e Gitleaks em todo
  push/PR (o build do Next não roda lint); (2) `statusHero` com `podeOperar` obrigatório;
  (3) `listarUnidades(admin)` com a mesma assinatura das irmãs; (5) `billing.ts` usa
  `fmtData` (último `toLocaleDateString` sem fuso). Registradas sem mudança: (4) o teste
  `anonimato-fonte` é raso (checa strings literais; ampliar na Fase 2); (6) pré-existentes —
  siteverify do Turnstile em fail-open por rede, rate limit em memória por processo,
  filename sem escape em `http.ts` (nome gerado no servidor).

