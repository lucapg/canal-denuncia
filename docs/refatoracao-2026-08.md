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
