# Levantamento — Código morto, consistência e ferramental (17/08/2026)

> Leitura somente-leitura feita por agente em 17/08/2026, base `e1c38db`. Insumo do plano em `../refatoracao-2026-08.md`.

I have enough. Here are the findings.

---

# Levantamento: código morto, consistência e ferramental — canal-denuncia

Base: 46 módulos em `src/lib`, 10 componentes, 37 server actions, 13 arquivos de teste. Codebase é **bem mais limpa que a média**: zero `any`, zero `@ts-ignore`, zero `catch {}` sem comentário, zero `console.log`, zero TODO/FIXME real. O grosso do valor está em ferramental ausente e em padronização.

## 1. Código morto

**Alto valor / risco zero — exports 100% sem uso (nem interno):**
| Onde | O quê |
|---|---|
| `src/lib/screening.ts:102` | `textMentionsMember` — dead code puro |
| `src/lib/screening.ts:125` | `screenMembers` — só chama `screenMembersDetailed`; ninguém usa |
| `src/lib/priority.ts:17` | `PRIORITY_VALUES` — nunca lido (ao contrário de `STATUS_VALUES`, que `validation.ts` usa) |
| `src/lib/relatorio-fiscalizacao/datas.ts:32,44` | `inicioDoDia`, `fimDoDia` — não usados nem em teste |
| `src/lib/relatorio-fiscalizacao/selecao.ts` | `FILTRO_TRANSICAO` |
| `src/lib/relatorio-fiscalizacao/pdf.ts` | `PDF_CREATOR` |
Ação: apagar. Risco: nenhum (exceto os do módulo relatório-fiscalização, onde `FILTRO_TRANSICAO`/`inicioDoDia` podem ser âncoras de auditoria — conferir `docs/relatorio-fiscalizacao-plano.md` antes).

**Médio valor — `export` desnecessário (usado só dentro do próprio arquivo).** Trocar `export` por local reduz superfície e faz o TS/ESLint pegar regressões: `plans.ts:13 PLANS` e `:20 Plan`; `image.ts:10 LogoMime`; `slug.ts:29 slugifyName`; `priority.ts:34,35,39 FIRST_RESPONSE_DAYS/RESOLUTION_DAYS/SlaFlag`; `infra.ts:38 dataDir`; `backoffice-metrics.ts:137 DIAS_SEMANA`; `signup-signals.ts:32 emailDeDominioGratuito`; `session.ts:100 PAINEL_BLOQUEADO_MSG`; `audit.ts:6 AuditDb`; `ai-triage.ts:95 refineScreeningForReport`; `screening-info.ts:47 parseScreeningInfo`; `components/PasswordStrength.tsx:5 passwordScore`; `content/termos/index.ts:10 TERMOS_HISTORICOS`. Risco: baixo — `PLANS` é citado no CLAUDE.md como fonte única de preços; manter exportado por contrato mesmo sem consumidor.

**Tipos exportados nunca importados** (~35 casos: `ProvisionInput/Result`, `NewReportInput/Result`, `RateLimitResult`, `Limit`, `PainelAccess`, `CompanyLink`, `BillingCompany`, `ChurnEmpresa/Resultado`, `JanelaCota`, `ResultadoCota`, `CargaInfo/MemoriaInfo/DiscoInfo/NivelAlerta`, `Secao`, `Cabecalho`, `TransicaoStatus`, `DiaISO/InstanteISO/CodigoAnonimizado`…). Ação: manter — são documentação de API e o custo de exportar tipo é zero. **Não gastar refatoração aqui.**

**Arquivos órfãos:** nenhum. Todos os 46 módulos de `src/lib` e os 10 componentes têm pelo menos um importador. Único barril não importado: `src/lib/relatorio-fiscalizacao/index.ts` — os consumidores importam `@/lib/relatorio-fiscalizacao` (resolve para o index) e os testes importam submódulos direto. **Não é morto.** `src/content/termos/index.ts` é importado por `@/content/termos`.

**Dependências:** todas as 8 de produção e as 7 de dev estão em uso. `pdf-lib` só em `relatorio-fiscalizacao/pdf.ts:11`; `argon2` só em `hash.ts:2`; `qrcode` em 3 pontos. Nada a remover.

**Scripts:** `scripts/apresentacao-outbound.py` e `scripts/programa-fundador.py` não têm nenhuma referência em código, docs ou compose — candidatos a arquivar. `audita-porte.js`, `bench-*.mjs`, `backup-farolseguro.sh`, `deploy-farolseguro.sh` estão referenciados (docs/CLAUDE.md/compose).

## 2. Inconsistências

**(a) pt-BR × inglês dentro do MESMO arquivo — o achado mais caro.** Não é ruído: obriga a lembrar o idioma de cada função.
- `src/lib/attachments.ts`: `avaliaCota:37`, `verificaCotaDiaria:81`, `discoAceitaAnexos:100`, `verificaEspacoParaAnexos:112` **vs** `sniffAttachmentMime:130`, `saveAttachments:155`, `readAttachment:177`, `purgeExpiredAttachments:192`.
- `src/lib/billing.ts`: `trialExpirado:53`, `assinaturaVencida:66`, `painelBloqueado:82`, `diasAte:98`, `resumoAssinatura:117`, `fimDaVigencia:150` **vs** `isSubscriptionCycle:29`, `cycleLabel:33`, `tierForHeadcount:165`, `annualPriceForTier:174`.
- `src/lib/plans.ts:143 porteConflitaComHeadcount` — pt-BR + inglês na mesma identificador.
- `src/lib/session.ts:115 requirePainelAccess` — idem.
- `src/lib/infra.ts`: tudo pt-BR, exceto `fmtGB:124`.
- Domínio de termos partido em dois idiomas por arquivo: `terms.ts` (`isTermsOutdated`, `pendingMaterialChange`, `termsValidityRange`) **vs** `terms-accept.ts` (`registrarAceiteTermo`, `estadoTermoDaEmpresa`).
- `report` × `denúncia`: rotas e actions do backoffice em pt-BR (`emitirRelatorioFiscalizacao`, `cadastrarEmpresa`, `suspenderConta`), actions do painel em inglês (`changeStatus:61`, `changePriority:92`, `restrictEvaluator:153`, `addNote:233`, `replyToReporter:273` em `src/app/admin/denuncias/[id]/actions.ts`) — na rota `/admin/denuncias`, sobre o model `Report`.
- Ação sugerida: **congelar a regra "camada Prisma/schema em inglês, camada de domínio/UI em pt-BR"** no CLAUDE.md e renomear por arquivo, não em massa. Risco: médio — renomear server action exportada é seguro (Next resolve por referência, não por nome), mas toque um arquivo por commit.

**(b) `ActionState` — 14 formatos diferentes para a mesma coisa.** `{error?}` (`admin/actions.ts:20`, `backoffice/actions.ts:13`), `{ok:boolean; error?}` (`recuperar:19`, `senha/confirmar:15`), `{error?; ok?}` (`personalizacao:11`), `{error?; ok?; warn?}` (`usuarios:21`), `{error?; ok?; suggest?}` (`denuncias/[id]:30`), `{ok; error?; invalidToken?}` (`redefinir:31`), `{ok; error?; maskedEmail?}` (`senha:38`), união discriminada em `assinatura:29`. Note que `ok` é ora **obrigatório**, ora opcional — `ok?: boolean` com `undefined` significando "ainda não submetido" é armadilha real. Ação: um `type ActionState<T = void> = { ok?: boolean; error?: string; result?: T }` em `src/lib/action-state.ts` e migrar; manter `CheckoutResult` (união) como está, que é o padrão mais correto. Risco: médio-alto — mexe em 14 formulários; migre um por vez com `npx tsc --noEmit` a cada passo.

**(c) Feedback pós-action: 3 padrões concorrentes.** `useActionState` em 16 componentes; `<form action={serverAction}>` direto em 20 lugares; e query-string em `backoffice/empresas/[id]/actions.ts:27` (`?msg=${flag}` via `backTo()`, que retorna `never`) e `admin/termo/actions.ts:28-29` (`?erro=papel`). Ação: aceitar os dois primeiros (action direta é legítima para logout/toggle sem feedback), mas eliminar `?msg=`/`?erro=` — estado em URL vaza no histórico e no Referer, o que é sensível neste produto. Risco: baixo.

**(d) Rate limit — duas APIs.** `rateLimit(key, n, ms)` com string montada à mão (`admin/actions.ts:46`, `senha/actions.ts:88`, `assinatura/actions.ts:57`, `c/[slug]/actions.ts:38`, `acompanhar/actions.ts:28,76`) e `rateLimitBySource(action, key, limit, ceiling)` (10 lugares). Os limites ficam como números mágicos espalhados (`3,60_000`; `10,60_000`; `20,10*60_000`; `5,10*60_000`). Ação: tabela `LIMITES` central em `ratelimit.ts` e chamada por nome. Risco: baixo — mas cada número é uma decisão de segurança; migre com teste (já existe `test/ratelimit.test.ts`).

**(e) Mensagem de não-autorizado.** `"Não autorizado."` (com ponto) em `usuarios/actions.ts:70`, `senha/actions.ts:68,83`, `denuncias/[id]/actions.ts:53,56`, `session.ts:118` **vs** `"Não autorizado"` (sem ponto, HTTP) em `backoffice/empresas/[id]/relatorios/[rid]/[formato]/route.ts:20`. Ação: constante única em `src/lib/copy.ts` ou `session.ts` (já há `PAINEL_BLOQUEADO_MSG:100` fazendo isso certo). Risco: nulo.

**(f) Imports relativos × `@/`.** 21 imports `../` em `src/app` (ex.: `admin/divulgacao/cartaz/page.tsx:8-9` com `../../AdminShell` e `../../relatorio/PrintButton`). Aceitável para sibling do mesmo segmento de rota, ruim para `../../`. `src/lib` usa `./` internamente (consistente). Ação: proibir `../../` (regra ESLint `no-restricted-imports`). Risco: nulo.

**(g) `"use client"` desnecessário:** `src/components/PasswordStrength.tsx:1` — o componente é puro (só `props` → JSX, sem hook/handler/`window`); só está client porque os pais o são. Remover a diretiva o torna reutilizável em RSC. Os outros 28 arquivos com `"use client"` têm hook ou handler legítimo. Risco: nulo.

**(h) Não-nulos abusivos:** só 2. `src/app/diagnostico/Quiz.tsx:152` — `computeVerdict(employees!, channel!, publico!)` (3 `!` na mesma chamada; um guard antes resolveria). `src/app/c/[slug]/actions.ts:149` — `data.identityName!.trim()`, garantido pelo `superRefine` de `validation.ts:34`, mas o TS não sabe: refinar o schema para tipar a união em vez do `!`. Risco: baixo, mas o segundo está no caminho do relato — vale um `if`.

## 3. Ferramental

- **`"lint": "next lint"` (`package.json:9`) está quebrado na prática:** Next 15.5.22, `next lint` deprecado (removido no 16), **nenhum `eslint` em `node_modules`** e nenhum config no repo. O script hoje falha ou não faz nada. Ação: `npm i -D eslint @eslint/eslintrc eslint-config-next typescript-eslint prettier`, criar `eslint.config.mjs` (flat) com `FlatCompat` estendendo `next/core-web-vitals` + `next/typescript`, `ignores: [".next", "node_modules", "data", "src/generated"]`, e trocar o script para `eslint .`. Para **não quebrar o build**: `next.config.js` não tem `eslint.ignoreDuringBuilds`, mas a partir do Next 15 o `next build` só roda ESLint se houver config — ou seja, adicionar o config **passa a rodar lint no build**; comece com as regras novas em `warn` ou defina `eslint: { ignoreDuringBuilds: true }` no `next.config.js` e rode lint em passo separado. Prettier: `.prettierrc` + `"format:check": "prettier --check ."`; o estilo atual já é 2 espaços/aspas duplas/trailing comma, então o diff inicial é pequeno. Risco de "big bang": alto se ligar tudo de uma vez — sugiro `eslint --max-warnings=0` só em `src/lib` no primeiro commit.
- **`tsconfig.json`: `strict: true` ✅, mas faltam `noUnusedLocals`, `noUnusedParameters`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `exactOptionalPropertyTypes`.** `noUnusedLocals` é o de melhor retorno aqui (pega justamente o item 1). `noUncheckedIndexedAccess` provavelmente gera dezenas de erros (ex.: `LEVELS[score]` em `PasswordStrength.tsx:26`) — avaliar depois. Também: `"exclude": ["prisma/seed.ts"]` tira o seed do type-check, e `skipLibCheck: true` é ok.
- **Testes (`node --test` + tsx): 13 arquivos.** Cobertura real (por import) alcança 21 dos 46 módulos. **Zero teste** em: `ai-triage-core.ts` (317 linhas, prompt-injection e sanitização — **o buraco mais grave**), `ai-triage.ts`, `screening.ts` (só citado, não importado por teste), `screening-info.ts`, `priority.ts` (SLA), `billing.ts` (só citado), `plans.ts` (preços — fonte única!), `session.ts`, `validation.ts`, `reports.ts`, `provisioning.ts`, `signup-signals.ts`, `backoffice-metrics.ts`, `constants.ts`, `cnpj.ts` (só citado), `mask-email.ts`, `turnstile.ts`, `client-key.ts`, `public-url.ts`, `brand.ts`, `form-validation.ts`, `infra.ts`, `image.ts`, `copy.ts`. Prioridade por risco: `ai-triage-core` (sanitizeModelText/extractSnippetsForTerms), `plans`/`billing` (dinheiro), `priority` (SLA), `validation` (schemas), `screening`. São todos módulos puros — teste barato, sem banco.

## 4. Tipos

- **`SessionAdmin` (`src/lib/session.ts:11`) × `Admin` do Prisma (`schema.prisma:116`):** duplicação **correta e desejada** — a sessão expõe 5 campos e exclui `passwordHash`. Não unificar. O que vale: derivar com `Pick<Admin, "id"|"name"|"email"|"companyId"|"role">` para o campo novo no schema não passar despercebido; e `role: string` deveria ser `"ADMIN" | "GESTOR"` (o `userSchema` em `validation.ts:77` já usa `z.enum(["ADMIN","GESTOR"])`, e há `admin.role !== "ADMIN"` espalhado — hoje um typo compila).
- **`Prisma.*` vazando para componentes: zero.** Só 5 imports de `@prisma/client` no `src` inteiro, todos em server/lib (`db.ts:1`, `audit.ts:1`, `selecao.ts:11`, `webhook/route.ts:24`, `denuncias/[id]/actions.ts:4`). Ponto forte da base — registrar como invariante no CLAUDE.md.
- **Enums como string solta.** `src/lib/constants.ts` é a fonte, mas há literais duplicados: `OPEN_STATUSES` definido **duas vezes** com o mesmo conteúdo em `src/app/admin/page.tsx:29` e `src/lib/priority.ts:37` — mover para `constants.ts` como `OPEN_STATUS_VALUES`. Também literais em `admin/page.tsx:113,115`, `lib/reports.ts:47`, `relatorio/page.tsx:87`, `demo/DemoJourney.tsx:83-85`. O módulo relatório-fiscalização (`selecao.ts:135`, `guarda.ts:26`, `transicoes.ts:33`) usa literais **de propósito** (não pode importar de fora) — deixar. Risco: baixo, mas a duplicação de `OPEN_STATUSES` é bug latente (mudar status novo em um lugar e não no outro).
- `CATEGORY_VALUES as [string, ...string[]]` (`validation.ts:9,88`) perde o literal type — `z.enum(CATEGORY_VALUES)` com `CATEGORIES` já `as const` daria enum tipado.

## 5. Tratamento de erro

- **`src/lib/ai-triage.ts:177` — `catch {}` totalmente silencioso** (comentário explica o fail-conservative, mas **não loga nada**). Está num job de background sobre triagem de conflito de interesse: uma falha de banco/auditoria some sem rastro em produção. Ação: `console.warn("[ai-triage] refino falhou:", …)`, mantendo o comportamento. **Maior valor/menor risco desta seção.**
- `src/lib/ai-triage.ts:192` — `.catch(() => {})` no fire-and-forget: aceitável (é o cinto-e-suspensório), mas idem, um `console.warn` custa nada.
- Os demais ~20 catches são silenciosos **por desenho e documentados** (`asaas.ts:59`, `attachments.ts:184,204`, `brasilapi.ts:85`, `copy.ts:10,37`, `infra.ts:65`, `AdminTour.tsx:194,243,272`, `CaseForms.tsx:108,131`) — não mexer.
- **Promessas sem await: nenhuma encontrada.** Os dois fire-and-forget (`AdminTour.tsx:389`, `ai-triage.ts:188`) usam `void` + `.catch` explicitamente. `email.ts` retorna `false` em falha em vez de lançar (best-effort documentado) — correto.

## Ordem sugerida (valor ÷ risco)

1. `console.warn` no `catch` de `ai-triage.ts:177` — 1 linha, elimina ponto cego.
2. Deduplicar `OPEN_STATUSES` (`admin/page.tsx:29` + `priority.ts:37`) para `constants.ts`.
3. Apagar os 6 exports realmente mortos + `"use client"` de `PasswordStrength.tsx`.
4. Ligar `noUnusedLocals`/`noUnusedParameters` no tsconfig e rodar `npx tsc --noEmit`.
5. ESLint flat + Prettier, com `eslint.ignoreDuringBuilds: true` no primeiro commit para o build não parar.
6. Constante única para `"Não autorizado."`; remover `?msg=`/`?erro=`.
7. Testes de `ai-triage-core`, `plans`, `billing`, `priority`, `validation` (módulos puros, sem banco).
8. `role: "ADMIN" | "GESTOR"` em `SessionAdmin` + derivar de `Pick<Admin, …>`.
9. Tabela central de limites em `ratelimit.ts`.
10. Padronizar `ActionState` (14 formatos) — maior valor de longo prazo, maior risco; por último e incremental.
11. Convenção de idioma no CLAUDE.md + renomeações por arquivo (`attachments.ts` e `billing.ts` primeiro).

Nada foi alterado.
