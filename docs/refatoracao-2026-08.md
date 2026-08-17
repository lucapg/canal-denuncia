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

- **Fase 2 §4. DTO do caso em claro — `642d132`, `93f9bab`** (17/08/2026).
  `src/lib/caso/detalhe.ts` (**desvio de nome**: `caso/`, não `cases/` —
  domínio em pt-BR como `painel-relatorio/`): `carregarCasoParaPainel(reportId,
  admin)` autoriza, carrega (report com mensagens/notas/trilha/anexos + admins
  da empresa — 2 consultas em vez de 4: os nomes dos autores saem do mesmo
  `findMany` de membros, resultado idêntico), descriptografa UMA vez e devolve
  `CasoPainel` tipado em claro (`relato`, `identidade` {contato|texto},
  `mensagens`/`notas` com `autor` já resolvido — "Responsável"/"Denunciante" —,
  `anexos` só metadados, `trilha` com `ator`, `avaliadoresComAcesso`).
  `screeningInfoEnc` NÃO é aberto (sem UI; abrir seria decrypt a mais). O
  `REPORT_VIEWED` deduplicado (60 min) mora no loader, junto da
  descriptografia: nenhum consumidor obtém texto em claro sem deixar rastro
  (é o único efeito colateral de GET que fica, de propósito). Regra de acesso
  única em `src/lib/caso/acesso.ts` (`casoAcessivel`: empresa da sessão +
  `isBlockedForAdmin`), usada pelo `authorize` das actions (mensagens de erro
  iguais). Página: só render, sem `decrypt`; o último `decrypt(` de `src/app`
  (re-triagem ao criar avaliador, `/admin/usuarios/actions.ts`) virou
  `textosDoRelatoParaTriagem()` em `reports.ts` (mesma lista/ordem;
  `reports.ts` recebeu o Prettier por ter sido tocado). `grep -rn "decrypt("
  src/app` → 0. Teste `test/caso-detalhe.test.ts` (SQLite descartável, 5
  casos): bloqueado pela triagem / outra empresa / id inexistente → `null` sem
  gravar leitura; permitido → DTO em claro (nenhum ciphertext do banco no
  JSON do DTO); dedup do REPORT_VIEWED; identidade em texto livre. Dev server
  (admin@demo.com): HTML de 2 casos × 3 abas byte a byte igual ao anterior
  (sem `<script>` e sem `?v=`), exceto um separador `<!-- -->` a menos no
  `<time>` das mensagens (`{autor}{" "}· ` → `{autor} · ` pelo Prettier;
  texto idêntico); caso vedado continua 404.
- **Fase 2 §10a. RELATORIO_GERADO só ao exportar/imprimir — `1ca5114`**
  (17/08/2026). O `auditarComoAdmin` no render de `/admin/relatorio` saiu.
  CSV já registrava na rota de download ("exportado em CSV"); "Imprimir /
  salvar PDF" dispara a server action `registrarImpressaoRelatorio()`
  (`src/app/admin/relatorio/actions.ts`: `requirePainelAccess` +
  `auditarComoAdmin`, detail "impresso ou salvo em PDF") ANTES do
  `window.print()` — `PrintButton` ganhou a prop opcional `antesDeImprimir`
  (aguarda o registro; imprime de qualquer jeito no `finally`; o cartaz de
  divulgação continua sem registro). Mesmo action name para o histórico;
  rótulo da trilha (`ACTION_LABELS`) vira "Relatório de conformidade
  exportado/impresso". Verificado no dev server: 2 aberturas → contagem
  inalterada (30); CSV → 31; action com sessão → 32; sem sessão → nada.
- **Fase 2 §10b. Expurgo de anexos fora do caminho da requisição — `ab430ba`**
  (17/08/2026). `agendarExpurgoDeAnexos()` em `attachments.ts` usa `after()`
  de `next/server` (estável no 15.5.22) para rodar `purgeExpiredAttachments()`
  depois da resposta, com try/catch (`console.warn`); dashboard e
  `submitReport` chamam a variante assíncrona. Sem endpoint novo; continua
  oportunista; rotina agendada segue no backlog (`docs/politica-retencao.md`
  §B/§D atualizados). Verificado no dev server: anexo com `expiresAt` no
  passado é removido logo após o 200 do dashboard e após o `{ok:true}` de um
  relato de teste (removido em seguida do dev.db); dashboard com texto
  idêntico ao anterior.
- **Teste de anonimato ampliado — `aea8f9e`** (17/08/2026, ressalva 4 do
  check). `test/anonimato-fonte.test.ts` resolve os imports `@/…` e relativos
  até 3 níveis a partir de `src/app/c/**` (leitura de arquivos, sem bundler,
  comentários descartados) e falha se qualquer módulo alcançado for
  `client-key.ts`, ler `x-forwarded-for`/`cf-connecting-ip`/`x-real-ip`/
  `"user-agent"`/`req.ip`/`remoteAddress` ou importar `userAgent` de
  `next/server`; mensagem com a cadeia de imports; autoteste dos padrões.
  Verificado por mutação (import de client-key em `ratelimit.ts`;
  `headers().get("user-agent")` em `reports.ts`) — os dois derrubam o teste.
- Verificação do bloco: tsc, 204 testes (198 + 5 caso-detalhe + 1 anonimato),
  lint 0/0, `npx next build` em worktree temporário (sem `prisma generate`).
- **Fase 2 §3. `comecar/actions.ts` fatiado — `11ecd74`, `d1267e9`, `03de78f`,
  `5e57adf`, `5b096bd`, `81ec8f5`, `d59e05e`** (17/08/2026). Testes ANTES:
  `test/signup-comecar.test.ts` (13) e `test/signup-confirmar.test.ts` (10)
  chamam as server actions de verdade com `FormData`, num SQLite descartável e
  sem rede — BrasilAPI e Brevo são um mock de `fetch`, Turnstile desligado por
  env (ligado só no teste dele), `APP_PUBLIC_URL` fixa a base dos links, e o
  `headers()` do Next (só o rate limit por origem o usa) roda dentro de
  `workAsyncStorage`/`workUnitAsyncStorage` de `next/dist/server/app-render/
  *.external` com um store `{type:"request", headers}` (o Next só instancia
  o `AsyncLocalStorage` real se ele existir no global — o teste o expõe).
  Cobrem: rate limit 3/min por origem (4ª barrada antes da validação),
  Turnstile, faixa/CNPJ/termo/representante, e-mail e CNPJ existentes com as
  mensagens exatas e a ORDEM (e-mail antes do CNPJ, ambos antes da Receita —
  zero consultas à BrasilAPI), situação BAIXADA; fluxo A (razão social da
  Receita, `termsVersion` vigente + `termsAcceptedAt`, TRIAL +30 d, porte/
  capital/situação, ciclo pretendido ANUAL/MENSAL, telefone/e-mail de
  cobrança, canal "Principal", admin em minúsculas, EMPRESA_CRIADA +
  TERMO_ACEITO, `SignupResult` completo com senha de 14, os dois `console.info`
  do e-mail sem provedor, Receita fora do ar e 404 seguem, produção sem BREVO
  bloqueia); fluxo B (PendingSignup com SHA-256 do token, 24h, campos
  normalizados, e-mail de verificação com o token cru, renovação apaga o
  pendente anterior, Brevo fora do ar não quebra); confirmação (vazio/
  invalid/consumed/expired, 10/min por origem, e-mail/CNPJ que viraram conta
  consomem o pendente, ativação com senha — hash confere, sem senha no
  retorno, termo da ÉPOCA do pendente, alerta ao dono com sinal de domínio
  gratuito e "⚠" no assunto, boas-vindas, `emailSent=true` —, ativação legada
  sem senha, token reutilizado, `confirmSignupForm` valida a senha antes do
  token, e ida-e-volta submit → link do e-mail → confirm com os mesmos dados).
  Depois, um commit por módulo: `src/lib/signup/guardas.ts`
  (`bloqueioDoCadastro`, `bloqueioDaConfirmacao`, `emailJaExiste`,
  `cnpjJaExiste`, `isUniqueConstraintError`, constantes de copy do
  self-service; importa `client-key`, fora do alcance de `src/app/c/**` — o
  teste de anonimato continua passando), `dados.ts` (`lerCadastro` →
  `CadastroLido`, `enriquecerComReceita` → `CadastroPronto`,
  `sinaisDoCadastro`; `TERMS_VERSION` mora aqui agora — o rito de `/termos`
  continua em `src/lib/terms.ts`), `pendente.ts` (`criarPendente`,
  `resolverPendente`, `consumirPendente`, `cadastroDoPendente`) e `ativar.ts`
  (`ativarCanal(cadastro, {origem, origemDoAlerta, password?,
  aoProvisionar?})` — o gancho `aoProvisionar` preserva a ordem exata da
  confirmação: consumir o pendente logo após provisionar, ANTES dos e-mails;
  P2002 → mesma mensagem de CNPJ existente; `SignupResult` definido aqui e
  re-exportado como tipo pela action). `comecar/actions.ts`: 530 → 177 linhas
  (127 sem comentários/vazias; **desvio** do "~60–100" do plano — as duas
  actions + wrapper, os tipos `SignupState`/`ConfirmState` e os comentários
  de decisão ficaram), só orquestração; os 23 testes passam sem mudar uma
  linha. Backoffice `empresas/nova/actions.ts` usa `emailJaExiste`/
  `cnpjJaExiste`/`isUniqueConstraintError` (mensagens do operador intocadas).
  Verificado: tsc, 227 testes (204 + 23), lint 0/0, `npx next build` em
  worktree temporário (sem `prisma generate`), e cadastro real no dev server
  (`/comecar` por POST progressivo com os `$ACTION_*` do formulário; sem
  BREVO → fluxo A): empresa TRIAL até +30 d, termo v10 com `termsAcceptedAt`,
  porte/capital/situação da Receita, `intendedBillingCycle` ANUAL, canal
  "Principal", EMPRESA_CRIADA + TERMO_ACEITO, os dois `[email] BREVO_API_KEY
  ausente` no log do dev — empresa de teste apagada do `dev.db` em seguida.
  Não feito (de propósito): teste do backoffice `cadastrarEmpresa` (exige a
  sessão do backoffice por cookie; a mudança é só a troca das duas consultas
  pelas guardas) e o P2002 de corrida (sem como injetar concorrência no
  teste; caminho coberto por leitura). Nota para quem escrever testes de
  server action com `headers()`: o helper `comoRequisicao(ip, fn)` está
  duplicado nos dois arquivos de propósito — um `test/helpers/*.ts` seria
  executado pelo runner como "teste" (conta como passou), então preferiu-se a
  cópia a um arquivo fantasma na contagem.
- **Fase 2 §5 — `ActionState` único e tabela de limites** (`1871918`, `d2d6729`,
  `abd2b1b`, `dcc97f8`, `59a9512`). Os 14 formatos de estado das server actions
  viraram um só (`src/lib/action-state.ts`: `ok?`, `error?`, `result?`), migrados
  formulário a formulário — a união discriminada do checkout (`assinatura`) ficou
  como está, por ser o padrão mais correto. Os limites de rate limit, antes números
  mágicos no ponto de uso, viraram a tabela `LIMITES` em `src/lib/ratelimit.ts`
  (mesmos valores), chamada por nome; `test/ratelimit.test.ts` compara a tabela
  inteira, então mudar um limite exige mudar o teste de propósito. Verificado: tsc,
  229 testes, lint 0/0, build em worktree; e no dev server — login errado
  ("E-mail ou senha incorretos.") e certo, troca de senha com senha atual errada
  ("Senha atual incorreta."), ambos com `role="alert"`.
  Item 6 do plano (`?msg=`/`?erro=` na URL) fica pendente, como combinado.
- **Fase 2 §8 — CSS por área** (`6a5b618`). `globals.css` (root layout) ficou só
  com base, público, impressão e acessibilidade; `painel.css` e `backoffice.css`
  passaram a layouts aninhados de `/admin` e `/backoffice`, `demo.css` à página
  `/demo` e `landing.css` ao `SiteNav` — o componente que existe em toda página
  institucional, e por isso o lugar natural para ele. Como o CSS de área agora
  carrega DEPOIS de `print.css`/`a11y.css`, os guards de `@media print` e
  `prefers-reduced-motion` de cada área foram para o arquivo da própria área,
  preservando a cascata final. CSS servido por rota (build de produção):

  | Rota | Antes | Depois |
  |---|---|---|
  | `/` e `/comecar` | 76 KB | 49 KB |
  | `/c/[slug]` (canal do denunciante) | 76 KB | **27 KB** |
  | `/verificar` | 76 KB | 27 KB |
  | `/admin/*` | 76 KB | 47 KB |
  | `/backoffice` | 76 KB | 28 KB |
  | `/demo` | 76 KB | 55 KB |

  Verificação: 60 capturas (25 rotas × 1280/390 px, animações congeladas, painel e
  backoffice logados) — 56 idênticas ao pixel; as 4 restantes diferem só em
  conteúdo vivo (horário do "Gerado em" e leituras de CPU/disco/memória),
  confirmado por recorte das regiões. tsc, 229 testes, lint 0/0, build ok.

- **Fase 2 §1. Landing em seções — `e133ad9`** (17/08/2026). `src/app/page.tsx`
  (845 linhas, um componente com 12 `<section>`) vira composição: `nr1Status()`
  uma vez e as 12 faixas em `src/app/_sections/` (Hero, Beneficios,
  Diferenciais, Anonimato, ComoFunciona, Painel, FaixaHumana, Conformidade,
  Precos, Comparativo, Faq, CtaFinal). **Desvio de lugar**: `src/app/_sections/`
  em vez de `src/components/landing/` — as seções só existem para a rota `/` e
  o prefixo `_` é a convenção do Next para diretório fora do roteamento;
  `src/components/` segue sendo o kit compartilhado. O conteúdo declarativo foi
  para `src/content/landing.ts` (dados puros, sem JSX): `COMECAR`/`DEMO`/
  `CONTACT`, `DIFERENCIAIS`, `BENEFICIOS`, `PASSOS`, `LEIS`, `FAQ` movidos sem
  tocar no texto, mais `ANONIMATO_NAO_COLETADO`, `ANONIMATO_REGISTRADO` e
  `COMPARATIVO`, que eram `<li>`/`<tr>` repetidos no JSX. Conferido no dev
  server: fora o payload RSC do `<script>`, a única diferença no documento
  inteiro são dois separadores `<!-- -->` a menos na célula de preço do
  comparativo (`R$ {STARTING_MONTHLY_PRICE}/mês` virou template string);
  `textContent` do corpo byte a byte igual.
- **Fase 2 §2. Páginas jurídicas com o texto em `src/content/legal/` —
  `79a97da`** (17/08/2026). `/termos`, `/dpa`, `/retencao` e `/privacidade`
  ficam só com a casca (metadata + `PaginaLegal` + o componente de texto);
  título, subtítulo, rodapé, corpo e a tabela de retenção moram em
  `src/content/legal/{termos,dpa,retencao,privacidade}.tsx`, ao lado das versões
  históricas em `src/content/termos/`. **Decisão**: o texto foi movido VERBATIM
  como JSX, não convertido para markdown/dados — os quatro documentos têm
  marcação inline densa e links internos dentro das cláusulas, e o
  `MarkdownMinimo` que serve o histórico não tem sintaxe de link; escrever um
  renderizador novo seria exatamente o risco que o rito do Termo proíbe. Linhas:
  termos 352→28, dpa 274→24, retencao 864→25, privacidade 362→24 (em `/retencao`
  vieram junto as 553 linhas de `ROWS`). `CURRENT_TERMS_VERSION` intocado (v10).
  Prova no dev server: `textContent` do `<main>` byte a byte igual nas 4 rotas;
  HTML cru idêntico em `/termos` e `/dpa`, e nas outras duas a única diferença
  é o deslocamento de dois separadores `<!-- -->` na linha de subtítulo, pelo
  `{" "}` que o Prettier reposicionou.
- **Fase 2 §6. `?msg=`/`?erro=` viram estado — `7ec9f4a`, `4e70c9e`, `03898af`**
  (17/08/2026). Estado em URL vazava no histórico e no Referer, e a mensagem
  reaparecia a cada recarga ou link compartilhado. (1) Backoffice da empresa: as
  ações comerciais e as do relatório à fiscalização revalidam a página e
  devolvem `ActionState`; `FormComAviso` (novo, compartilhado) deixa o `<form>`
  e o aviso no cliente e recebe os CAMPOS como children do componente de
  servidor — nenhum módulo de servidor vai para o bundle. Suspender/reativar/
  cancelar viraram UMA action escolhida pelo botão (`name="acao"`), senão o
  aviso da ação anterior ficaria na tela, agora falso; a emissão devolve código,
  link público e downloads em `result`; a tradução dos códigos do módulo de
  relatório virou um `Record` exaustivo (código novo quebra o build);
  `src/lib/redirect-msg.ts` (`voltarCom`) foi apagado. (2) Lista do backoffice:
  `notificarTermoDesatualizado` devolve `{versao, enviados, falhas, puladas,
  semChaveBrevo}` em vez de quatro parâmetros na URL. (3) Aceite do Termo: a
  recusa volta em `ActionState`; a confirmação, que aparece em OUTRA página
  (`/admin/assinatura`, para onde a action redireciona e onde `useActionState`
  não alcança), usa a **exceção combinada** — cookie de uso único
  `cd_termo_aceito` (não httpOnly, path `/admin`, 60 s), lido no render e
  apagado por `AvisoUsoUnico` no navegador (componente de servidor não escreve
  cookie no Next); o valor é só a versão aceita. Verificado a cada passo: tsc,
  241 testes, lint 0/0, build em worktree e roteiro manual no dev server, com o
  `dev.db` restaurado ao estado anterior.
- **Fase 2 §7. `DemoJourney`, `AdminTour` e `email.ts` divididos — `fb310cf`,
  `ff34be5`, `3e0f7dc`** (17/08/2026). (1) `DemoJourney.tsx` (542 linhas) vira
  `_roteiro.ts` (dados de exemplo, os 5 STEPS, `TOTAL`, `statusForStep`),
  `_panels/{LeftForm,LeftReceipt,LeftTrack,RightEmpty,RightList,RightCase}.tsx`
  (puros, só props) e um `DemoJourney.tsx` de 133 linhas com o único estado. Os
  painéis continuam no bundle do cliente — o ganho é de organização, não de
  bundle, e isso ficou anotado no cabeçalho para ninguém "consertar" com RSC.
  Os 10 blocos saem byte a byte iguais (extração + diff) e o HTML de `/demo`
  bate com o de um worktree em HEAD servido em paralelo. (2) `AdminTour.tsx`
  (455 linhas) vira `_tour-steps.ts` (13 passos, `ZONE_PATHS`, `inZone`),
  `useTourState.ts` (quando abre e em que passo: filtro por papel, mount,
  evento "Rever tour"), `useSpotlight.ts` (medição do alvo, scroll/resize com
  rAF, posicionamento e foco) e 140 linhas de JSX + Esc. A ORDEM DOS EFEITOS foi
  preservada; no diff bloco a bloco só mudam o efeito de medição (recebe
  `target` por parâmetro e troca `[open, idx, role]` + eslint-disable por
  `[open, idx, target]`) e as deps do Esc. Testado à mão em 1380 px e 390 px,
  incluindo a persistência em `sessionStorage`/`tourCompletedAt`. (3)
  `src/lib/email.ts` (346 linhas) vira `src/lib/email/`: `brevo.ts`
  (transporte), `layout.ts` (`esc`, `layoutEmail`), `templates/{cadastro,
  usuarios,senha,termo}.ts` e `index.ts` com as MESMAS assinaturas — nenhum dos
  8 chamadores mudou uma linha. Como o corpo do e-mail é texto que chega ao
  cliente, `test/email-templates.test.ts` (12) guarda o HTML capturado do
  arquivo ANTIGO (fetch stubado, corpo do POST da Brevo gravado) e compara com
  o que a API pública monta hoje, incluindo os dois ramos do alerta de cadastro
  e os dois do aviso de Termo, com `&`, `<` e `>` para provar o escape;
  conferido por mutação (um caractere trocado no rodapé derruba 9 dos 11).
- **Fase 2 §9. `src/lib` por domínio e convenção de idioma — `48d3e3a`,
  `b1185f4`, `c7de110`, `7fbe737`, `4eba278`, `2a9c6ec`, `5562a9e`, `8033e9e`,
  `8e701ff`** (17/08/2026). Um commit por grupo movido, **com `git mv` e imports
  reescritos de verdade — sem re-export temporário** (o plano previa re-exports;
  o desvio é proposital: dois caminhos para o mesmo módulo é o estado que a
  arrumação queria acabar, e a reescrita foi mecânica). 46 arquivos soltos na
  raiz de `src/lib` viraram 18 transversais + 9 diretórios de domínio; 237
  especificadores de import reescritos em `src/`, `test/` e `prisma/`.
  - `auth/` — session, token, hash, ratelimit, client-key, turnstile e o antigo
    `backoffice.ts` (que também desfaz a ambiguidade com o diretório
    `backoffice/`, onde o arquivo vencia na resolução).
  - `caso/` — reports, priority, screening, screening-info, ai-triage,
    ai-triage-core, anexos e crypto, junto de `acesso.ts`/`detalhe.ts`. `crypto`
    passa a morar ao lado do que descriptografa.
  - `billing/` — plans, asaas, checkout-lock e `assinatura.ts` (o antigo
    `billing.ts`), junto de `hero.ts`/`contato.ts`.
  - `signup/` — provisioning, brasilapi, cnpj, slug e `sinais.ts` (o antigo
    `signup-signals.ts`), junto de guardas/dados/pendente/ativar.
  - `termo/` — `versoes.ts` (antigo `terms.ts`) e `aceite.ts` (antigo
    `terms-accept.ts`). **Desvio do mapa do levantamento**, que separava os dois
    em `auth/` e `content/`: são o mesmo rito, e separá-los era justamente a
    queixa do §2(a).
  - **Não criei `content/`**: `src/content/` já é conteúdo de página e
    `src/lib/copy.ts` não é "copy" de texto, é a área de transferência
    (`copyText`). `brand`, `copy` e `constants` ficaram na raiz, como
    transversais. `protocol.ts` também ficou na raiz (o levantamento o punha em
    `cases/`): é primitiva compartilhada e `relatorio-fiscalizacao/codigo.ts`
    depende dela — o módulo isolado importando de `caso/` mentiria sobre o
    isolamento. Raiz final: `action-guards`, `action-state`, `audit`, `brand`,
    `constants`, `copy`, `db`, `form-validation`, `formato`, `http`, `image`,
    `infra`, `mask-email`, `nr1`, `protocol`, `public-url`, `ttl`, `validation`.
  - Os dois testes estáticos foram reapontados **sem perder força** e conferidos
    por mutação: `relatorio-fiscalizacao-fonte` passou a proibir `@/lib/caso/*`
    (ganhou ai-triage-core, detalhe e acesso) e trocou o casamento exato de
    `"@/lib/crypto"` pelo sufixo `"/crypto"`, que continua liberando o `crypto`
    do Node; `anonimato-fonte` procura `reports.ts` no caminho novo e continua
    vigiando `client-key` pelo nome do arquivo. As duas mutações (importar
    `caso/crypto` em `relatorio-fiscalizacao/codigo.ts`; importar
    `auth/client-key` em `caso/reports.ts`) derrubam os testes.
  - **Convenção de idioma no CLAUDE.md**: camada Prisma/schema em inglês (models,
    campos, enums — o que o client gera), camada de domínio e UI em pt-BR
    (funções, variáveis, tipos próprios, componentes, mensagens), sem misturar
    no mesmo arquivo; junto, o mapa de `src/lib` e a regra de que módulo novo
    nasce dentro do domínio.
  - **Renomeações aplicadas** (os dois piores arquivos do §2(a)):
    `attachments.ts` → `caso/anexos.ts` (`MAX_FILES`→`MAX_ANEXOS`,
    `MAX_FILE_BYTES`→`MAX_BYTES_POR_ANEXO`, `MAX_TOTAL_BYTES`→
    `MAX_BYTES_POR_RELATO`, `RETENTION_DAYS`→`RETENCAO_DIAS`,
    `DAILY_QUOTA_*`→`COTA_DIARIA_*`, `MIN_DISK_FREE_BYTES`→
    `MIN_DISCO_LIVRE_BYTES`, `sniffAttachmentMime`→`detectaMimeDoAnexo`,
    `saveAttachments`→`gravaAnexos`, `readAttachment`→`leAnexo`,
    `purgeExpiredAttachments`→`expurgaAnexosVencidos`, mais os privados) e
    `billing.ts` → `billing/assinatura.ts` (`SUBSCRIPTION_CYCLES`→
    `CICLOS_DE_COBRANCA`, `SubscriptionCycle`→`CicloDeCobranca`,
    `isSubscriptionCycle`→`ehCicloDeCobranca`, `cycleLabel`→`rotuloDoCiclo`,
    `tierForHeadcount`→`faixaPorColaboradores`, `annualPriceForTier`→
    `precoAnualDaFaixa`, `BillingCompany`→`EmpresaParaCobranca`,
    `AssinaturaResumoInput`→`AssinaturaParaResumo`, `BillingCycle`→
    `CicloDaOferta`, `GRACE_DAYS`→`CARENCIA_DIAS`, `TRIAL_TOTAL_DAYS`→
    `TRIAL_DIAS_TOTAIS`, e os parâmetros company/now/cycle/tier). Acesso a campo
    do Prisma continua em inglês.
  - **Pendências de idioma anotadas** (fora do escopo desta rodada, para o diff
    não explodir): as server actions de `src/app/admin/denuncias/[id]/actions.ts`
    (`changeStatus`, `changePriority`, `restrictEvaluator`, `addNote`,
    `replyToReporter`) e o resto de `src/app/**`; `requirePainelAccess`
    (`auth/session.ts`); `PRICE_TIERS`/`PriceTier`/`porteConflitaComHeadcount`
    (`billing/plans.ts`); `fmtGB` (`infra.ts`); `backoffice/metrics.ts`; e os
    identificadores ingleses de `termo/versoes.ts` × `aceite.ts`. Estão listadas
    no CLAUDE.md.
  - Docs: varredura dos caminhos citados nos documentos vivos (um commit à
    parte, `2a9c6ec`). Ficaram como estavam, de propósito,
    `docs/auditoria-seguranca-2026-08-16.md`,
    `docs/revisao-juridica/parecer-2026-08-16.md`, este arquivo e os
    levantamentos de `docs/refatoracao-2026-08/` — são registro datado, e
    reescrever o caminho mudaria o que foi observado naquela data. Em
    `prisma/schema.prisma` mudou **só um comentário** que apontava para
    `src/lib/attachments.ts`; nenhum model, campo ou índice foi tocado.
  - Verificado: `npx tsc --noEmit -p .` a cada passo, 241 testes, `npm run lint`
    0/0, `npx next build` em worktree temporário (sem `prisma generate`) e smoke
    no dev server — `/`, `/comecar`, `/c/demo`, `/admin/login` (200) e, logado
    como admin@demo.com, `/admin`, `/admin/denuncias`, `/admin/denuncias/[id]`,
    `/admin/assinatura`, `/admin/relatorio` e `/admin/usuarios` (200, sem erro
    no log do dev).

## Fase 2 — o que ficou de fora (para uma próxima rodada)

Os dez itens do plano da Fase 2 estão feitos. Ficam para uma próxima rodada,
todas registradas acima:

- as **pendências de idioma** do §9 (server actions de `/admin/denuncias/[id]`
  e o resto de `src/app/**`, `requirePainelAccess`, `billing/plans.ts`,
  `fmtGB`, `backoffice/metrics.ts`, os identificadores de `termo/`);
- o **teste do `cadastrarEmpresa`** do backoffice (§3) e o P2002 de corrida;
- a **rotina agendada** de expurgo de anexos (§10b continua oportunista,
  backlog em `docs/politica-retencao.md` §D);
- os itens de CSS que exigiriam mexer em `.tsx` (§F: `.on-dark`, cards-base,
  colapso de breakpoints, Prettier no CSS).

## Check de segurança da Fase 2 (17/08/2026) — LIBERADO

Ressalvas atendidas antes do push: a action de impressão do relatório ganhou
limite por conta e deduplicação de 2 min; `rateLimit` passou a falhar fechado
(erro) se receber nome desconhecido ou de limite duplo, em vez de liberar em
silêncio; o teste de anonimato varre agora o fecho transitivo inteiro, sem teto
de profundidade; `carregarCasoParaPainel` recebe um tipo derivado de
`SessionAdmin` (não mais um objeto estrutural qualquer); `aoProvisionar` virou
obrigatório em `ativarCanal`, para nenhum chamador futuro provisionar sem
consumir o `PendingSignup`; e o CLAUDE.md registra o invariante de que
`src/lib/auth/` não pode ganhar um barril `index.ts` (é o que impede o canal do
denunciante de alcançar o leitor de IP por import transitivo).

Registradas sem mudança: (a) o expurgo de anexos vencidos agora falha em
`console.warn` dentro do `after()` em vez de propagar — desvio consciente do
item 10, a monitorar em produção; (b) quem imprime com Ctrl+P nativo (sem o
botão) não deixa mais rastro na trilha, redução de granularidade decidida no
item 10 — a exportação em CSV continua auditada; (c) cookie `cd_termo_aceito`
(60 s, sem dado sensível) entra no inventário de cookies; (d) pré-existentes:
`siteverify` do Turnstile libera em falha de rede, rate limit em memória por
processo. O CI (tsc, lint, testes, Gitleaks) existe desde a Fase 1 em
`.github/workflows/ci.yml`.

