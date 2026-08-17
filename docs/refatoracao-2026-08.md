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
