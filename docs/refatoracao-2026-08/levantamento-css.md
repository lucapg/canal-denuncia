# Levantamento — CSS (globals.css) (17/08/2026)

> Leitura somente-leitura feita por agente em 17/08/2026, base `e1c38db`. Insumo do plano em `../refatoracao-2026-08.md`.

# Levantamento CSS — `src/app/globals.css` (5.457 linhas, Next 15.5, 1 único `layout.tsx`)

Arquivo: `src/app/globals.css`. Importado só em `src/app/layout.tsx:4`. Não há layouts aninhados nem CSS Modules no projeto.

## 1. Estrutura atual (seções `/* === */`) e a quem pertencem

| Linhas | Tam. | Seção | Área |
|---|---|---|---|
| 1–601 | 601 | `:root`, reset, tipografia, containers, `.card`, formulários, `.btn*`, utilitários, `.notice*`, credenciais, `.badge*`, paginação | **base/global** |
| 602–707 | 106 | `/base-legal` (`.bl-*`) | público |
| 708–825 | 118 | `/diagnostico` (`.quiz-*`) | público |
| 826–907 | 82 | Dashboard KPIs (`.dash-*`) | painel |
| 908–979 | 72 | Blog (`.blog-*`) | público |
| 980–1357 | **378** | rotulada "Mockup do painel na landing", mas contém **4 áreas misturadas**: mock (983–1127), microinterações landing (1128–1178), painel mobile (1179–1269), `table`/`.topbar`/`.chat` globais (1270–1357) | **misto — pior bloco** |
| 1358–1380 | 23 | `.brand-mark` | base |
| 1381–1870 | 490 | Landing `.lp-*` (nav, hero, facho, preço, CTA) | landing |
| 1871–2019 | 149 | Ficha de caso no hero (`.case-mock-*`) | landing |
| 2020–2775 | **756** | Reveals + seções da landing (diferenciais, fotos, passos, preços `.tier-*`, FAQ, rodapé) | landing |
| 2776–2864 | 89 | `.channel-*` — páginas do denunciante `/c/[slug]` | público |
| 2865–2970 | 106 | "Responsivo" (MQs soltas da landing) | landing |
| 2971–2992 | 22 | `prefers-reduced-motion` global | a11y |
| 2993–3074 | 82 | Toggle mensal/anual (`.billing-*`) | landing |
| 3075–3178 | 104 | `/admin/relatorio` (`.report-*`) | painel |
| 3179–3313 | 135 | Cartaz A4 (`.poster-*`) | painel |
| 3314–3403 | 90 | `@media print` (relatório + cartaz) | print |
| 3404–3801 | 398 | `/demo` (`.demo-*`) | demo |
| 3802–4771 | **970** | Shell `/admin`: `.ash-*`, `.settings-*`, `.case-*`, `.rep-*`, `.auth-*`, `.sub-*` + 1 print + 1 reduced-motion | painel |
| 4772–4948 | 177 | Tour (`.tour-*`) | painel |
| 4949–5043 | 95 | Backoffice fiscalização (`.bo-*`) | backoffice |
| 5044–5457 | 414 | `/verificar` (`.vf-*`) | público |

Landing + reveals + mock + ficha ≈ **1.900 linhas (35%)** carregadas hoje em `/admin`, `/verificar`, `/c/[slug]` etc.

## 2. Classes definidas e nunca usadas (grep de token contra todo `src/**/*.{ts,tsx,md}`)

**Órfãs certas** (nenhuma ocorrência do token, nem em template string):
- `.topbar` / `.topbar-inner` / `.topbar a` / `.topbar .brand-mark` — 1301–1325, mais 1182–1189 (dentro do MQ 640px) e a referência em `.lp-hero .btn-secondary,…,.topbar .btn-secondary` (258–268) e no `@media print` (3327). Substituído por `.ash-*`. **~40 linhas mortas.**
- `.dash-charts` (854, e 903 dentro de MQ), `.dash-bars` (864), `.dash-bar-row` (868), `.dash-bar-label` (874), `.dash-bar-track` (881), `.dash-bar-fill` (885), `.dash-bar-value` (892) — o dashboard usa `.dash-grid`/`.dash-card`. **~48 linhas mortas.**
- `.lp-hero-card` (1789) + `.lp-hero-card-sub` (1824), `-note` (1829), `-cta` (1855/1866), `.price-hint` (1803/1814/1819), `ul`/`li`/`li::before` (1836–1854) — bloco inteiro **1788–1869 (~82 linhas)**, substituído por `.lp-price-tag`. Atenção: `.lp-hero-card` também aparece no reveal 2036–2040 (seletor a limpar junto).
- `.lp-trust` / `li` / `li::before` / `a` — 1574–1601 (~28 linhas). O próprio comentário 1603–1604 diz que foi substituído e "segue existindo para outras páginas que a usem" — nenhuma usa.
- `.lp-price-note` — 2418–2430 (13 linhas).

Total de morte confirmada: **≈ 210 linhas (3,9%)**.

**Incertas / montadas dinamicamente — NÃO remover sem checar:**
- `.badge-sla-warn` (542) e `.badge-sla-danger` (537): `` `badge badge-sla-${r.slaLevel}` `` em `src/app/admin/denuncias/ReportsTable.tsx:125` e `src/app/admin/denuncias/[id]/page.tsx:185`. **Vivas.**
- `.is-ok` / `.is-atencao` / `.is-critico` (4446/4449/4452): `` `sub-status is-${hero.nivel}` `` em `src/app/admin/assinatura/page.tsx:280`. **Vivas.**
- Outras fontes dinâmicas a respeitar em qualquer varredura futura: `statusBadgeClass()` (`src/lib/brand.ts:31`), `priorityBadgeClass()` (`src/lib/priority.ts:24`), `LEVEL_META[].cls` (`src/app/diagnostico/Quiz.tsx:126-130`), `is-active`/`is-dim`/`is-centered`/`is-*` em Demo/AdminShell/SettingsShell/AdminTour, `bo-emissao--revogada`, `vf-conferir-resultado--sim|nao`, `tier-ico-amber|navy`.

## 3. Duplicação

**Regras duplicadas de verdade (mesmo seletor, dois lugares, sem media query):**
- `.btn` — 195 (`transition: background…`) e **1140** (`transition: transform…` sobrescreve, 945 linhas depois); `.btn:hover` — 213 e **1144**. Bug latente de manutenção.
- `.tier-card` — declarado em 1131 (bloco "microinterações da landing") *antes* de existir, definição real em 2448.
- `.demo-card` — 3546 e 3584; `.demo-hero .eyebrow` duplicado; `.tier-price-anual` 2519/2523; `.tier-cta-anual` 2537/2541; `.bl-check-res span` 685/692; `.case-mock-access code` 1931/2007; `textarea` 157/179.

**Blocos quase idênticos (candidatos a classe base + modificador):**
- **Facho do farol** (`conic-gradient` + `transform-origin` + `animation: beam`): 3 cópias — `.lp-hero::before` 1499–1515, `.auth-brand::before` 4500–4516, `.vf-page::before` 5072–5087. Diferem só na opacidade (0.22/0.20/0.16) e no ângulo (8%/8%/6%). Vira 1 classe `.beam` + `--beam-op`.
- **Linha do horizonte âmbar** (`linear-gradient(90deg, transparent 4%, rgba(246,168,33,.65) 50%, transparent 96%)`): 1487, 4491, 5063 — idêntica salvo alfa.
- **Badges**: o trio `background:#fef6e6; color:#9a6206; border-color:#f4dca6` aparece 2× idêntico (`.badge-analise` 500, `.badge-prio-media` 528) + 1 variante (`.badge-sla-warn` 542). O trio `#eef1f4/#56636f/#dbe0e6` aparece 2× (`.badge-arquivada` 513, `.badge-prio-baixa` 532). São **2 pares idênticos** que pedem `.badge--amber` / `.badge--neutral`.
- **Botões**: `.btn-beacon`/`.btn-secondary`/`.btn-danger`/`.btn-compact`/`.btn-block` já são modificadores; o problema é a regra de contexto escuro replicando 4 seletores (258–276) — resolveria com `.on-dark` numa classe utilitária aplicada em `.lp-hero`, `.lp-band`, `.channel-hero`.
- **Cards**: `.card`, `.blog-card`, `.tier-card`, `.demo-card`, `.dash-card`, `.bo-emissao`, `.feat`, `.law` repetem `border:1px solid var(--line); border-radius; box-shadow: var(--shadow-sm); background: #fff|var(--surface)`.

**Hardcode que já tem variável:**
- `#fff` / `#ffffff`: **75 ocorrências** contra apenas **5** de `var(--surface)`.
- `rgba(246, 168, 33, …)` (= `--beacon`): **50 ocorrências** — falta um `--beacon-rgb`.
- `rgba(255, 255, 255, …)`: 22; `rgba(10, 27, 44, …)` (= `--ink`): 7.
- `#1f7a4d` (= `--ok`) escrito literalmente **4×** além da definição — e `--ok` só é usado 1× via `var()`.
- 264 literais hex no total; 94 `rgb/rgba`.

## 4. Variáveis (`:root`, linhas 14–54)

24 custom properties. **Nenhuma está totalmente sem uso**, mas há subutilizadas: `--ok` (1 uso), `--shadow-beacon` (2), `--danger-tint` (3), `--ink-600` (4), `--surface` (5), `--paper` (7).

**Bug real:** `--ink-500` **não existe no `:root`** e é usada 2× com fallbacks diferentes — `var(--ink-500, #6b7683)` em 596 e `var(--ink-500, #5d7183)` em 2017. Duas cores distintas para o mesmo papel.

`--font-body` / `--font-display` vêm do `next/font` (`layout.tsx:16,22`) — corretas.

**Valores repetidos que mereciam variável:** `#fef6e6` (9×), `#c3d2de` (14×, texto sobre navy), `#eaf1f6` (9×), `#a9bccb` (9×), `#f4dca6` (8×), `#56636f` (7×), `#6b7683` (6×), `#9a6206` (6×), `#c4dfe5` (5×), `#a12a2a` (5×). Faltam claramente: `--on-ink`, `--on-ink-muted`, `--warn`, `--warn-tint`, `--warn-line`, `--beacon-rgb`, `--ink-rgb`, e um `--ink-500` de verdade. Também não há escala de espaçamento (paddings `12px/14px/16px/18px/20px/24px` soltos).

## 5. Media queries

**37 blocos** (`grep '@media'` dá 38; um é comentário na linha 3181).

- 25 `max-width`, em **9 breakpoints**: 480 (3), 560 (1), 640 (5), 760 (1), 860 (5), 900 (2), 960 (6), 1023 (1), 1160 (1).
- **Inconsistente**: 860/900/960 fazem o mesmo papel de "tablet"; 1023 e 1160 são one-offs; 560 e 640 idem. Dá para colapsar em 3–4 (ex.: 640 / 900 / 1120).
- **Agrupáveis sem risco**: os 6 blocos de 960px (695, 899, 974, 1113, 2176, 2306) e os 5 de 860px (2260, 2868, 3168, 3744, 4699) — 11 blocos viram 2. Os 5 de 640px (1180, 2888, 2915, 3755, 4713) viram 1. **Ganho: 21 blocos → 3.** (Cuidado: agrupar muda a ordem em cascata; só agrupe blocos que não redefinem o mesmo seletor.)

## 6. `@media print` e `prefers-reduced-motion`

**Print — 3 blocos**: 3317–3403 (o principal: `@page`, esconde `.topbar`/`.no-print`, `.print-hide`/`.print-only`, `.card`, tabelas, `.poster-sheet`), 4076–4080 (`.ash-terms`), 4736–4758 (esconde `.ash-sidebar`, `.ash-mobilebar`, `.ash-head`, `.settings-nav`, `.case-tabs`, `.dash-periods`).
- **Lacunas**: o bloco principal ainda esconde `.topbar` (classe morta) e não cobre nada de `/verificar` — a página `.vf-*` tem fundo escuro (`.vf-page`) e imprime o cais navy inteiro. Também não há regra print para `.lp-*` nem para `.bo-*` (backoffice). Nenhum `print-color-adjust`.

**`prefers-reduced-motion: reduce` — 6 blocos** (1163, 1730, 2974, 3794, 4760, 4943) + **3 `no-preference`** (1976, 2036, 5088).
- Cobertura das 9 `@keyframes`: `beam` ✓ (3 contextos), `pulse` ✓ (2979), `case-caret` ✓ (gated por 1976), `lp-rise` ✓ (gated por 2036), `tour-pulse` ✓ (4945), `vf-subir`/`vf-carimbar` ✓ (gated por 5088).
- **Não cobertas**: `quiz-spin` (759) e `quiz-reveal` (768) em `/diagnostico` — nenhum guard de movimento reduzido em toda a seção 708–825. Viola a diretriz de `docs/diretrizes-frontend.md` ("`prefers-reduced-motion` respeitado em toda animação").
- Redundância: `.lp-hero::before { animation: none }` aparece em 1174 **e** 2978; `.feat { transition: none }` em 1168 **e** 2986.

## 7. Proposta de organização — o que o Next 15 realmente permite

**Fato técnico (App Router, Next 15):** CSS global **pode** ser importado em qualquer `layout.tsx`, `page.tsx` ou componente — a restrição "só em `pages/_app`" é do Pages Router. O que muda no bundle: cada CSS vira um chunk associado à rota que o importa, então `/` deixa de baixar o CSS do painel. **Ressalvas:** (a) a ordem da cascata entre arquivos passa a depender da ordem de import e da árvore de rotas — regras com mesma especificidade em arquivos diferentes podem inverter; (b) uma vez carregado, o chunk **não é removido** na navegação client-side, então estilos de área diferente podem coexistir; (c) o projeto hoje tem só o root layout — criar `src/app/admin/layout.tsx` e `src/app/backoffice/layout.tsx` é pré-requisito. CSS Modules eliminam (a) e (b), mas exigem trocar todos os `className` string (inclusive os montados por template) — risco alto.

Ordenado por **valor / risco**:

1. **Risco zero, valor alto — remover morto e consertar bugs** (sem mover nada de arquivo):
   `--ink-500` indefinido (596, 2017); `.btn`/`.btn:hover` duplicados (195/1140, 213/1144); as ~210 linhas órfãs (`.topbar*`, `.dash-bar*`/`.dash-charts`, `.lp-hero-card*`, `.lp-trust`, `.lp-price-note`); guard de reduced-motion para `/diagnostico`.
2. **Risco baixo — variáveis**: adicionar `--on-ink`, `--warn*`, `--beacon-rgb`, `--ink-rgb`, `--ink-500`; substituir os 4 `#1f7a4d`, os `#fff` de superfície e os 50 `rgba(246,168,33,…)`. Feito por busca/substituição literal, verificável 1 a 1.
3. **Risco baixo-médio — consolidar**: `.beam` única com `--beam-op` (3 cópias), `.badge--amber`/`--neutral` (2 pares idênticos), regra `.on-dark` no lugar dos 4 seletores de contexto escuro, agrupar as 21 MQs redundantes.
4. **Risco médio — split de arquivos (recomendação prática):** fazer o split **mantendo tudo importado no root layout**, na mesma ordem de hoje. Isto é, `globals.css` vira só uma lista de `@import` (ou o `layout.tsx` importa os arquivos na ordem): `base.css` (1–601 + 1270–1357 + 1358–1380), `landing.css` (980–1269, 1381–2775, 2865–2970, 2993–3074), `publico.css` (602–825, 908–979, 2776–2864, 5044–5457), `painel.css` (826–907, 1179–1269, 3075–3313, 3802–4948), `backoffice.css` (4949–5043), `demo.css` (3404–3801), `print.css` (os 3 blocos print), `a11y.css` (os 6 reduced-motion consolidados). **Zero mudança de bundle, zero mudança de cascata** — é puro ganho de navegabilidade e prepara o passo 5.
5. **Risco maior, ganho de performance — mover imports para layouts aninhados**: criar `src/app/admin/layout.tsx` importando `painel.css` e `src/app/backoffice/layout.tsx` importando `backoffice.css`, e `demo.css` em `src/app/demo/page.tsx`. Tira ~1.400 linhas do CSS crítico da landing. Só fazer **depois** do passo 4 e com verificação visual rota a rota, porque a ordem de cascata muda. Não recomendo CSS Modules aqui: 451 classes, muitas montadas por template string (`badge-sla-${…}`, `is-${nivel}`), a migração seria refatoração de 85 `.tsx`.
