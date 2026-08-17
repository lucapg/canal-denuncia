# Levantamento — Estrutura, tamanho e responsabilidades (17/08/2026)

> Leitura somente-leitura feita por agente em 17/08/2026, base `e1c38db`. Insumo do plano em `../refatoracao-2026-08.md`.

## Levantamento — estrutura, tamanho e responsabilidades

### Panorama
`src/lib/` é plano (42 arquivos soltos) com uma única exceção bem feita: `src/lib/relatorio-fiscalizacao/` (15 módulos, seleção/guarda/snapshot/pdf/csv separados, 4 arquivos de teste). **Esse diretório é o modelo a replicar.** Do outro lado, as páginas do App Router acumulam consulta Prisma + KPI + formatação + JSX + texto legal no mesmo arquivo. Só 13 testes existem e nenhum cobre KPI de painel/backoffice/billing — exatamente a lógica que hoje mora dentro de `page.tsx` e por isso é intestável.

---

### Ordenado por valor/risco

**1. `src/app/admin/relatorio/page.tsx` (571) — ALTO valor, risco BAIXO-MÉDIO**
Mistura: 5 consultas Prisma sequenciais, filtro de triagem, resolução de nomes de atores, 8 KPIs (tempo médio de 1ª resposta, tempo até conclusão via parsing de `detail` do audit log, por status/categoria/unidade, % anônimas), formatadores e ~250 linhas de JSX. O cálculo de "tempo até conclusão" depende de `detail.trim().endsWith(CONCLUIDA_LABEL)` — regra frágil, sem teste, e a página faz `recordAudit` como efeito colateral de um GET.
Divisão: `src/lib/relatorio/consulta.ts` (queries + filtro de triagem), `src/lib/relatorio/kpis.ts` (puro: `tempoMedioPrimeiraResposta`, `tempoMedioConclusao`, `porStatus/porCategoria/porUnidade`), `src/lib/relatorio/trilha.ts` (`ACTION_LABELS`, `resolveActor`, `AuditRow`). Ganho: os KPIs viram testáveis e param de divergir de `/admin/relatorio/csv/route.ts`, que hoje refaz a mesma consulta e o mesmo filtro. Só mover código, exceto o `recordAudit` (decidir se sai da renderização — aí é reescrever).

**2. `src/app/backoffice/page.tsx` (627) — ALTO valor, risco BAIXO**
Já delega parte para `src/lib/backoffice-metrics.ts` e `src/lib/infra.ts`, mas ainda calcula na página: MRR ativo/potencial, `mrrPorFaixa`, funil de double opt-in, `trialsDetalhe`, `renovacoes` (regra de negócio real: `subscriptionEndsAt ?? proximoAniversario(termsAcceptedAt ?? createdAt)`), `divergentes`, além de `weekStart`/`weeklyBuckets`.
Divisão: `src/lib/backoffice/consulta.ts` (o `Promise.all` de 6 queries → um `carregarPainel()`), mover `weekStart/weeklyBuckets`, `mrr()`, `funilOptIn()`, `renovacoesProximas()` para `backoffice-metrics.ts` (ou `src/lib/backoffice/metrics.ts`). Ganho: MRR e renovação — números que o dono usa para decidir — passam a ter teste. Só mover código.

**3. `src/app/comecar/actions.ts` (526) — ALTO valor, risco MÉDIO**
`submitSignup` faz oito coisas: rate limit, Turnstile, validação Zod, checagem de e-mail/CNPJ existente, lookup BrasilAPI, e **dois caminhos completos de provisionamento** (fluxo A sem BREVO em dev, fluxo B double opt-in). `confirmSignup` repete quase literalmente o bloco de `provisionCompany` + `sendSignupAlertEmail` + `sendWelcomeEmail` + montagem de URLs do fluxo A — divergência entre os dois é bug latente.
Fatiar: `src/lib/signup/guardas.ts` (rate limit + turnstile + emailJaExiste + cnpjJaExiste), `src/lib/signup/dados.ts` (Zod + normalização CNPJ/telefone + enriquecimento BrasilAPI), `src/lib/signup/ativar.ts` (`ativarCanal()` = provisionar + alerta + boas-vindas + URLs, chamado pelos dois fluxos), `src/lib/signup/pendente.ts` (criar/renovar `PendingSignup` + token). A action vira orquestração de ~60 linhas. Ganho enorme em testabilidade; risco médio porque toca cadastro pago — exige teste antes.

**4. `src/app/admin/assinatura/page.tsx` (572) — valor ALTO, risco BAIXO**
Linhas 149–268 são uma máquina de estados de billing pura (7 ramos: trial, trial expirado, suspenso, vencido em carência, ativo com vigência, ativo sem adesão, past due) produzindo `{label,num,unit,when,pct,nivel,note}` — texto de UI e regra de negócio no mesmo lugar. `src/lib/billing.ts` já tem `resumoAssinatura`, `diasAte`, `GRACE_DAYS`, `TRIAL_TOTAL_DAYS`: o `hero` deveria estar lá.
Divisão: `src/lib/billing/hero.ts` (função pura `statusHero(company, now): Hero`) + `src/app/admin/assinatura/StatusCard.tsx` (componente puro) + `paymentHref` → `src/lib/billing/contato.ts`. Só mover código; ganho: 7 ramos com teste em vez de zero.

**5. Formatadores duplicados — valor ALTO, risco NULO**
18 definições locais de `fmtData`/`fmtDataHora`/`fmtDateTime`/`fmt`/`fmtBRL`/`brl`/`fmtDuration` espalhadas por `admin/assinatura`, `admin/page`, `admin/relatorio/page`, `admin/relatorio/csv/route`, `admin/relatorio/EmissoesPlataforma`, `admin/denuncias/[id]/page`, `admin/usuarios/page`, `backoffice/page`, `backoffice/empresas/page`, `backoffice/empresas/[id]/{page,actions}`, `RelatorioFiscalizacaoCards`, `c/[slug]/acompanhar/TrackClient`, `components/PricingSection`. `fmtDuration` está duplicado entre `admin/page.tsx` e `admin/relatorio/page.tsx`.
Divisão: `src/lib/format.ts` (`dataCurta`, `dataHora`, `brl`, `duracao`, `plural`). Atenção: `src/lib/relatorio-fiscalizacao/datas.ts` deve permanecer isolado (regra do CLAUDE.md) — não unificar esse.

**6. `src/app/page.tsx` (870) — valor MÉDIO-ALTO, risco BAIXO**
Um único componente com ~12 `<section>`, 5 arrays de conteúdo (`DIFERENCIAIS`, `BENEFICIOS`, `PASSOS`, `LEIS`, `FAQ`) e `nr1Status()` — cálculo de dias desde a data de vigência da NR-1, que é regra de negócio de copy e não tem teste.
Divisão: `src/app/(marketing)/_sections/{Hero,Beneficios,Diferenciais,Anonimato,ComoFunciona,Painel,Conformidade,Precos,Faq}.tsx` + `src/content/landing.ts` (arrays) + `src/lib/nr1.ts` (`nr1Status`, testável). Ganho: leitura e possibilidade de reuso na `/base-legal` e `/diagnostico`, que repetem conteúdo. Só mover código.

**7. `src/app/retencao/page.tsx` (883) e as demais páginas jurídicas** — valor MÉDIO, risco BAIXO
`retencao` é 570 linhas de `ROWS: Row[]` em JSX + 280 de layout; `privacidade` (373), `termos` (363), `dpa` (284), `base-legal` (321) são um `export default` monolítico de texto. Não há lógica; o problema é que o conteúdo jurídico está dentro de componentes React, enquanto `src/content/termos/` já existe como convenção de conteúdo versionado.
Divisão: `src/content/retencao.tsx` (só o `ROWS`), `src/components/legal/{DocShell,DocSection,TabelaRetencao}.tsx`. Ganho: `page.tsx` de ~40 linhas e as 5 páginas jurídicas com o mesmo shell (hoje cada uma reimplementa `container-wide maxWidth 860` + cards). Cuidado: mudança em `/termos` obriga o ritual de `TERMS_HISTORY`/`CURRENT_TERMS_VERSION` — mover esse arquivo é o de maior risco processual do grupo, deixe por último.

**8. `SubmitButton` + banner de erro/sucesso inline — valor MÉDIO, risco BAIXO**
14 arquivos definem seu próprio `SubmitButton` com `useFormStatus` (`admin/login`, `admin/recuperar`, `admin/redefinir`, `admin/senha`, `admin/senha/confirmar`, `admin/usuarios/{UserForm,DeleteUserButton}`, `admin/personalizacao`, `admin/denuncias/[id]/CaseForms`, `backoffice/login`, `backoffice/empresas/nova`, `comecar/{SignupForm,confirmar/ConfirmPanel}`, `c/[slug]/{ReportForm,acompanhar/TrackClient}`). 16 arquivos repetem o mesmo bloco de aviso (`role="alert"`).
Divisão: `src/components/form/SubmitButton.tsx` (prop `label`/`pendingLabel`), `src/components/Notice.tsx` (`tipo: erro|aviso|ok`), `src/components/DataTable.tsx` para o `table-wrap` repetido em 13 arquivos. Ganho: acessibilidade (foco/`aria-live`/toque ≥44px das diretrizes) garantida num lugar só.

**9. `src/app/demo/DemoJourney.tsx` (544) — valor MÉDIO, risco BAIXO**
Único `'use client'` com 20 constantes de roteiro, `STEPS`, e 8 subcomponentes (`LeftForm`, `LeftReceipt`, `LeftTrack`, `RightEmpty`, `RightList`, `RightCase`…). Só o `useState(step)` precisa ser client.
Divisão: `src/app/demo/_roteiro.ts` (dados) + `src/app/demo/_panels/*.tsx`. Puro mover.

**10. `src/app/admin/AdminTour.tsx` (455) — valor MÉDIO, risco MÉDIO**
Mistura conteúdo (`STEPS`, `ZONE_PATHS`), persistência (`localStorage` com 3 chaves + `CustomEvent`) e posicionamento (medição de `TargetRect`, 5 `useEffect`).
Divisão: `_tour-steps.ts`, `useTourState.ts` (hook de persistência/eventos), `useSpotlight.ts` (rect/scroll/resize). Risco médio: os `useEffect` interagem com layout — reescrever, não mover.

**11. `src/app/admin/page.tsx` (299) e `src/app/admin/denuncias/[id]/page.tsx` (463)**
`admin/page.tsx` recalcula `firstResponses` e `fmtDuration` idênticos ao relatório (item 1) e chama `purgeExpiredAttachments()` durante a renderização — efeito colateral escondido num GET. `denuncias/[id]/page.tsx` faz 4 queries, `recordAuditDedup`, 5 `decrypt` no topo e mais `decrypt` inline no meio do JSX (linhas 362 e 387). Divisão: `src/lib/cases/detalhe.ts` — uma função que carrega e **descriptografa uma vez**, devolvendo um DTO já em claro; o JSX não deveria chamar `decrypt`. Valor alto pela privacidade (facilita auditar onde se descriptografa); risco médio.

**12. `src/lib/email.ts` (378) — valor MÉDIO, risco BAIXO**
10 funções `sendXEmail`, cada uma com HTML inline; `sendWelcomeEmail` foi escrita antes do helper `sendBrevoEmail` e duplica todo o bloco de `fetch`/timeout/log. Divisão: `src/lib/email/brevo.ts` (transporte), `src/lib/email/templates/*.ts` (HTML + assunto), `src/lib/email/index.ts`. Primeiro passo (baixíssimo risco): fazer `sendWelcomeEmail` usar `sendBrevoEmail`.

**13. `src/app/api/asaas/webhook/route.ts` (356)** — o `POST` valida token, resolve empresa, deduplica evento e roda 3 transações distintas de billing. Extrair `src/lib/billing/webhook.ts` com `aplicarEventoAsaas(evento)` puro-ish; já há `test/asaas-webhook.test.ts` cobrindo, o que reduz o risco.

---

### (c) Organização de `src/lib`
Agrupar por domínio, espelhando `relatorio-fiscalizacao/`:
`billing/` (billing, asaas, plans, checkout-lock, webhook, hero) · `auth/` (session, token, hash, ratelimit, client-key, turnstile, terms-accept) · `cases/` (reports, priority, screening, screening-info, ai-triage, ai-triage-core, attachments, protocol, crypto) · `signup/` (provisioning, signup-signals, brasilapi, cnpj, slug, validation) · `backoffice/` (backoffice, backoffice-metrics, infra) · `email/` · `content/` (brand, copy, terms, constants, plans-labels) · `format.ts`. Fazer com re-export temporário no caminho antigo para não virar um diff de 200 arquivos.

### Sequência sugerida
`format.ts` → `Notice`/`SubmitButton`/`DataTable` → KPIs do relatório + backoffice (com testes) → `billing/hero` → fatiar `comecar/actions.ts` → seções da landing → páginas jurídicas → AdminTour. Os cinco primeiros são "só mover código"; `comecar/actions.ts`, `AdminTour` e o DTO de caso descriptografado são reescrita e pedem teste antes.
