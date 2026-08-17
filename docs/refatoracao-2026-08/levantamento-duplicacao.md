# Levantamento — Duplicação e helpers compartilhados (17/08/2026)

> Leitura somente-leitura feita por agente em 17/08/2026, base `e1c38db`. Insumo do plano em `../refatoracao-2026-08.md`.

## Levantamento de duplicação — canal-denuncia (somente leitura)

Legenda: **[V/R]** = valor/risco. Testes: `test/` cobre `ratelimit`, `terms`, `terms-accept`, `hash`, `backoffice-session`, `asaas*`, `attachments-quota`, `middleware`, `relatorio-fiscalizacao-*`, `verificacao-codigo`. **Nada** cobre server actions, e-mail, formatação, CSV do painel ou JSX.

---

### 1. Preâmbulo de server action: rate limit + turnstile + zod + erro **[alto valor / risco baixo]**
- Bloco `rateLimitBySource(...) → if (!rl.ok) return {error:"Muitas tentativas..."}` (8–13 linhas cada), **9×**:
  `src/app/admin/actions.ts:40-49` · `src/app/admin/senha/actions.ts:54-65` · `src/app/admin/recuperar/actions.ts:29-40` · `src/app/admin/senha/confirmar/actions.ts:28-39` · `src/app/admin/redefinir/actions.ts:37-48` · `src/app/backoffice/actions.ts:23-31` · `src/app/comecar/actions.ts:83-94` e `:376-387` · `src/app/api/cnpj/route.ts:14-25`
- Variante `rateLimit(key, n, ms)` + retorno de erro, **4×**: `src/app/c/[slug]/actions.ts:38-41` · `src/app/c/[slug]/acompanhar/actions.ts:28-29` e `:76-77` · `src/app/admin/assinatura/actions.ts:57-59`
- Bloco `verifyTurnstile(...) → "Confirme que você é humano e tente de novo."` idêntico (4 linhas), **6×**: `admin/actions.ts:52-55` · `admin/recuperar/actions.ts:43-46` · `comecar/actions.ts:97-100` · `c/[slug]/actions.ts:49-52` · `c/[slug]/acompanhar/actions.ts:40-43` e `:84-87`
- `parsed.error.issues[0]?.message ?? "Dados inválidos."`, **12×**: `admin/actions.ts:31` · `admin/usuarios/actions.ts:42` · `admin/senha/actions.ts:78` · `admin/denuncias/[id]/actions.ts:163,241,281` · `admin/redefinir/actions.ts:58` · `backoffice/empresas/nova/actions.ts:72` · `comecar/actions.ts:116` · `c/[slug]/actions.ts:71` · `c/[slug]/acompanhar/actions.ts:50,95`
- **Proposta** — `src/lib/action-guards.ts`:
  - `limitarPorOrigem(acao: string, perSource: Limit, ceiling: Limit): Promise<RateLimitResult>` (embute `clientKey()`)
  - `ERRO_RATE_LIMIT` / `ERRO_TURNSTILE` / `ERRO_DADOS` como constantes de mensagem
  - `checarHumano(formData): Promise<boolean>`
  - `primeiroErro(parsed: SafeParseError, fallback = "Dados inválidos."): string`
- **Risco**: baixo (funções puras, sem mudança de semântica). Atenção: as mensagens variam de sufixo ("Aguarde um minuto." vs "…e tente novamente." vs "Tente novamente em instantes.") — normalizar exige decisão de copy, não é mecânico.

### 2. Formatação de data/hora/dinheiro espalhada **[alto valor / risco baixo-médio]**
- **14 helpers locais** `fmtData`/`fmtDataHora`/`fmtBRL` reimplantados por arquivo:
  `admin/termo/page.tsx:37-40` · `admin/relatorio/EmissoesPlataforma.tsx:21-27` · `admin/relatorio/page.tsx:26,30` · `admin/usuarios/page.tsx:10` · `admin/denuncias/[id]/page.tsx:26` · `admin/assinatura/page.tsx:39-52` · `backoffice/page.tsx:89,93` · `backoffice/empresas/page.tsx:25` · `backoffice/empresas/[id]/actions.ts:38-40` · `backoffice/empresas/[id]/page.tsx:87,91` · `backoffice/empresas/[id]/RelatorioFiscalizacaoCards.tsx:32-38` · `c/[slug]/acompanhar/TrackClient.tsx:12` · `blog/page.tsx:15` + `blog/[slug]/page.tsx:27` (idênticos) · `components/PricingSection.tsx:67`
- **Duplicação literal exata** (10 linhas, 2×): `EmissoesPlataforma.tsx:21-27` ≡ `RelatorioFiscalizacaoCards.tsx:32-38` (`fmtDataHora` + `fmtData` com `timeZone: "America/Sao_Paulo"`).
- **Duplicação literal exata** (3 linhas, 2×): `fmtBRL` em `backoffice/page.tsx:89-91` ≡ `backoffice/empresas/[id]/page.tsx:91-93`.
- **3 variantes semanticamente diferentes e incompatíveis** — este é o risco real:
  - com TZ explícita: `EmissoesPlataforma`, `RelatorioFiscalizacaoCards`, `admin/termo/page.tsx:37`, `assinatura/page.tsx:50`
  - **sem** TZ (usa fuso do servidor = UTC na VPS): `relatorio/page.tsx:26,30`, `usuarios/page.tsx:10`, `denuncias/[id]/page.tsx:26`, `denuncias/page.tsx:102-103`, `admin/page.tsx:281`, `empresas/[id]/page.tsx:87,431`, `empresas/[id]/actions.ts:39`, `TrackClient.tsx:12` → **exibem o dia errado antes das 21h de Brasília**
  - aritmética própria: `admin/relatorio/csv/route.ts:19-26` (getDate/getHours locais), `lib/relatorio-fiscalizacao/datas.ts:13-28` (offset fixo -3h), `lib/terms.ts:127-133` (`Intl` en-CA), `lib/asaas.ts:117-120` (`Intl` en-CA), `lib/backoffice-metrics.ts:11,120-125`
- **Proposta** — `src/lib/formato.ts`: `fmtData(d: Date): string`, `fmtDataHora(d: Date): string`, `fmtBRL(v: number): string`, `fmtNumero(v, casas?)`; todas com `timeZone: "America/Sao_Paulo"` fixo. Não tocar em `relatorio-fiscalizacao/datas.ts` (isolamento exigido pelo CLAUDE.md) — só documentar a relação.
- **Risco**: médio — unificar corrige bugs de fuso, mas *muda a saída visível* em ~10 telas; vale um teste novo antes.

### 3. `src/lib/email.ts` — layout HTML e envio duplicados **[alto valor / risco baixo]**
- `sendWelcomeEmail:24-79` **duplica integralmente** `sendBrevoEmail:83-127` (checagem de `BREVO_API_KEY`, `AbortController` 8s, POST, headers, `sender`, tratamento de erro, `finally`) — **~45 linhas repetidas 2×**, e é a única função que retorna `void` em vez de `boolean`.
- Rodapé `<p>— Equipe ${BRAND.name}</p>`: **7×** (`:46,143,171,200,265,290,316,370`).
- Saudação `<p>Olá, ${esc(input.X)}!</p>`: **8×**.
- Corpo sem `<html>/<head>`, sem estilos, sem versão texto-plano — nenhum layout compartilhado existe.
- **Proposta**: (a) reescrever `sendWelcomeEmail` para delegar a `sendBrevoEmail` (ganho imediato, ~45 linhas, risco baixo — atenção ao contrato `Promise<void>` usado em `comecar/actions.ts:295,502`); (b) `layoutEmail({ saudacao?, corpo, rodape? }): string` no mesmo arquivo, gerando `<html>` + rodapé único.
- **Teste**: nenhum. Vale um teste de snapshot do HTML antes de mexer.

### 4. Guarda do backoffice repetida **[valor médio / risco baixo]**
- `async function requireBackoffice() { if (!(await isBackofficeSession())) redirect("/backoffice/login"); }` — **idêntica em 3 arquivos**: `backoffice/empresas/actions.ts:19-21` · `backoffice/empresas/[id]/actions.ts:21-23` · `backoffice/empresas/[id]/relatorios/actions.ts:26-28`. Mais 7 arquivos repetem o `if (!(await isBackofficeSession())) redirect(...)` inline (`backoffice/page.tsx`, `empresas/page.tsx`, `empresas/[id]/page.tsx`, `empresas/nova/page.tsx`, `login/page.tsx`) e 2 variantes que retornam 401 (`relatorios/[rid]/[formato]/route.ts:19-21`, `empresas/nova/actions.ts:58-60`).
- **Proposta**: exportar `requireBackoffice(): Promise<void>` de `src/lib/backoffice.ts` (já é o dono de `isBackofficeSession`). Risco baixo.
- Simétrico do lado admin: `requirePainelAccess()` já existe e é usado bem (11×) — **não** precisa mudar.

### 5. `backTo(companyId, …)` + `?msg=` **[valor médio / risco baixo]**
- Duas implementações quase iguais: `backoffice/empresas/[id]/actions.ts:25-28` (recebe `flag`, monta `?msg=`) e `backoffice/empresas/[id]/relatorios/actions.ts:30-33` (recebe `query` completa). 8 chamadas somadas.
- Do lado da leitura, o dicionário `MSGS` (`empresas/[id]/page.tsx:43-56`) + `ERROS_RELATORIO` (`:59-79`) + o parsing de `sp.msg` (`:115-117`) é um padrão que reaparece solto em `empresas/page.tsx:128-140` (`?termo=notificado&enviados=…`), `admin/termo/page.tsx:30` (`ERROS`), `admin/assinatura/page.tsx:374` (`?termo=aceito`).
- **Proposta**: `src/lib/redirect-msg.ts` com `voltarCom(path: string, params: Record<string,string>): never` (faz `revalidatePath` + `redirect`) e `lerMsg<T>(sp, dicionario: Record<string,string>): string | undefined`. Componente `src/components/Notice.tsx` (`<Notice tipo="info"|"warn" role?>`) para os **13 blocos** `<div className="notice…" style={{marginBottom:16}}>` (`empresas/[id]/page.tsx:177,182` · `assinatura/page.tsx:310,322,332,374` · `RelatorioFiscalizacaoCards.tsx:62,113` · `usuarios/page.tsx:60` · `denuncias/[id]/page.tsx:279,386` · `CaseForms.tsx:139,240` · `empresas/page.tsx:128`).
- **Risco**: baixo. Nenhum teste cobre.

### 6. Páginas públicas — casca idêntica **[valor médio / risco baixo]**
- `/termos`, `/dpa`, `/retencao`, `/privacidade` repetem literalmente (**~12 linhas × 4**):
  `<div className="lp"><SiteNav /><main className="container-wide" style={{maxWidth:860}}><h1 style={{marginTop:32}}>…</h1><p className="muted">Versão … · BRAND.name · BRAND.domain</p>` … `</main><SiteFooter /></div>`
  → `termos/page.tsx:22-30` + `:355-362` · `dpa/page.tsx:19-31` + `:277-283` · `retencao/page.tsx` (cabeçalho equivalente) + `:878-882` · `privacidade/page.tsx:18-27` + `:368-372`
- Rodapé de versão dentro do card (`<p className="muted" style={{marginBottom:0}}>Versão … <Link href="/termos">Termo de Adesão {CURRENT_TERMS_VERSION}</Link>…`) repetido em `termos/page.tsx:346-352`, `dpa/page.tsx:270-276`, `retencao/page.tsx:872-877`.
- Bloco final `<p className="muted" style={{margin:"24px 0 48px"}}>Voltar para <Link href="/">a página inicial</Link>…` — **4×**, quase idêntico.
- **Proposta**: `src/components/PaginaLegal.tsx` — `<PaginaLegal titulo subtitulo children rodapeVersao voltar? />`; e `src/components/RodapeVersao.tsx` — `{ data: string; incluiDpa?: boolean; incluiPrivacidade?: boolean }`.
- **Risco**: baixo tecnicamente, **médio processualmente**: o CLAUDE.md exige que mudanças em `/termos` passem por `TERMS_HISTORY` + arquivamento. Refatorar só a casca (nav/main/footer), **nunca** o texto das cláusulas.

### 7. CSV / exportação **[valor baixo-médio / risco baixo]**
- `csvField` duplicada literalmente: `admin/relatorio/csv/route.ts:30-36` ≡ `lib/relatorio-fiscalizacao/csv.ts:8-12` (o próprio comentário `:1-2` admite a cópia). BOM + CRLF + `;` repetidos em `route.ts:106` e `csv.ts:42`.
- Download de arquivo (headers `Content-Type`/`Content-Disposition`/`Content-Length`/`Cache-Control: no-store` + validação `formato !== "pdf" && formato !== "csv"` + 404): **2× quase idêntico** — `admin/relatorio/emitidos/[rid]/[formato]/route.ts:32-60` e `backoffice/empresas/[id]/relatorios/[rid]/[formato]/route.ts:23-36` (~15 linhas).
- **Proposta**: `respostaArquivo(arq: ArquivoRelatorio): NextResponse` em `src/lib/relatorio-fiscalizacao/` (ou `src/lib/http.ts`). **Não** mover `csvField` para fora do módulo — o CLAUDE.md proíbe o módulo importar de fora; o certo é o route do painel importar `csvField` **de** `relatorio-fiscalizacao/csv.ts` (dependência na direção permitida) ou aceitar a cópia com comentário. Risco baixo; `relatorio-fiscalizacao-*` tem testes, o route do painel não.

### 8. Rótulos/enums fora de `src/lib/constants.ts` **[valor médio / risco baixo]**
- `ROLE_LABELS = { ADMIN: "Administrador", GESTOR: "Gestor" }` — **3× literal**: `admin/AdminShell.tsx:20-23` · `admin/selecionar/page.tsx:14-17` · `admin/usuarios/page.tsx:13-16`. → mover para `constants.ts` como `ROLES`/`roleLabel(v)`.
- `OPEN_STATUSES = new Set(["RECEBIDA","EM_ANALISE","EM_INVESTIGACAO"])` — **2× literal**: `lib/priority.ts:37` · `admin/page.tsx:29`. → `constants.ts: OPEN_STATUSES` / `isStatusAberto(v)`.
- Status "encerrado" com 3 grafias: `relatorio-fiscalizacao/guarda.ts:26` (`Set`), `transicoes.ts:33` (`||`), `selecao.ts:135` (tipo). Deixar como está (módulo isolado).
- `statusBadgeClass` mora em `lib/brand.ts:31-38` (marca) enquanto `statusLabel` mora em `constants.ts:28` e `priorityBadgeClass` em `priority.ts:24` — três casas para a mesma família. `<span className={`badge ${statusBadgeClass(x)}`}>{statusLabel(x)}</span>` aparece **6×** (`admin/page.tsx:277` · `relatorio/page.tsx:411,490` · `denuncias/[id]/page.tsx:176` · `TrackClient.tsx:86` · `DemoJourney.tsx:89-93`). → `src/components/StatusBadge.tsx` (já existe local em `DemoJourney.tsx:89`, promover) + `PriorityBadge`.
- `RELATION_LABELS` (`denuncias/[id]/page.tsx:129`) é o par do enum em `validation.ts:18` — sem fonte única.

### 9. Componentes de formulário — `SubmitButton` **[valor médio / risco baixo]**
- `function SubmitButton() { const {pending} = useFormStatus(); return <button type="submit" disabled={pending}>{pending ? "…" : "…"}</button> }` — **12×**, variando só o texto e a `className`:
  `admin/login/LoginForm.tsx:10-17` · `backoffice/login/LoginForm.tsx:7-14` · `admin/recuperar/RecuperarForm.tsx:10-17` · `admin/redefinir/RedefinirForm.tsx:11` · `admin/senha/SenhaForm.tsx:10` · `admin/senha/confirmar/ConfirmarForm.tsx:8-15` · `admin/usuarios/UserForm.tsx:9` · `admin/usuarios/DeleteUserButton.tsx:8` · `admin/personalizacao/BrandingForms.tsx:8` · `denuncias/[id]/CaseForms.tsx:19` · `comecar/SignupForm.tsx:15` · `comecar/confirmar/ConfirmPanel.tsx:13` · `backoffice/empresas/nova/NovaEmpresaForm.tsx:16`
- `{state.error && <p className="error">{state.error}</p>}` — **~11×** nos mesmos arquivos.
- **Proposta**: `src/components/SubmitButton.tsx` — `{ label: string; pendingLabel: string; className?: string }`; `src/components/FormError.tsx` — `{ error?: string }` (com `role="alert"`, que hoje falta em todos). Risco baixo; sem testes.
- Padrão "estado de sucesso substitui o form inteiro" (`<div className="card"><h2>…</h2><p className="muted">…</p><Link className="btn">…`) repetido em `RecuperarForm.tsx:32-47` e `ConfirmarForm.tsx:23-38` (~15 linhas quase iguais) — candidato a `<PainelSucesso titulo texto acao />`.

### 10. Provisionamento self-service — dois caminhos gêmeos **[valor médio / risco médio-alto]**
- `comecar/actions.ts` FLUXO A (`:203-294`, provisionCompany + sendSignupAlertEmail + baseUrl + sendWelcomeEmail + retorno) e `confirmSignup` (`:438-526`) fazem **a mesma sequência de ~55 linhas** com fontes de dados diferentes (`data`/`formData` vs `pending`).
- Blocos `if (existing) return {error:"Já existe uma conta com este e-mail…"}` e `if (cnpjClash) return {error: CNPJ_EXISTS_ERROR}` repetidos **2× cada** dentro do mesmo arquivo (`:126-136`, `:141-151` vs `:403-434`) e mais 2× em `backoffice/empresas/nova/actions.ts:79-89,100-106`.
- **Proposta**: `finalizarProvisionamento(dados: DadosEmpresa, origem: string): Promise<SignupResult>` em `src/lib/provisioning.ts` (já é o dono do fluxo).
- **Risco médio-alto**: é o caminho crítico de cadastro + cobrança, sem nenhum teste. Fazer por último, ou não fazer.

### 11. Outras duplicações menores registradas
- `const baseUrl = publicBaseUrl;` — alias idêntico em `comecar/actions.ts:75` e `backoffice/empresas/nova/actions.ts:52`. Trivial, remover.
- `const INVITE_TTL_MS = 48*60*60*1000` em `admin/usuarios/actions.ts:19` e `backoffice/empresas/nova/actions.ts:30`; `RESET_TTL_MS`/`CHANGE_TTL_MS = 60*60*1000` em `admin/recuperar/actions.ts:13` e `admin/senha/actions.ts:16`. → `src/lib/ttl.ts`.
- Schema de senha com confirmação (`min(8)/max(200)/superRefine "As senhas não conferem."`, ~18 linhas) **2× literal**: `admin/redefinir/actions.ts:12-29` e `admin/senha/actions.ts:19-36`; **3ª cópia imperativa** em `comecar/actions.ts:648-659` (`confirmSignupForm`). → `passwordWithConfirm` em `src/lib/validation.ts`.
- E-mail: `z.string().trim().toLowerCase().email(...).max(200)` **4×** (`validation.ts:68,76,135-140,198-203`) + `admin/recuperar/actions.ts:15-17` define o seu próprio. → `emailField()` em `validation.ts`.
- CNPJ: `superRefine → isValidCnpj → "CNPJ inválido. Confira os números."` **2× literal** (`validation.ts:167-175` e `:218-226`). Normalização (`onlyDigits`) está bem centralizada em `lib/cnpj.ts` — sem duplicação.
- Slug/normalização de texto: **sem duplicação** — `lib/slug.ts` é fonte única.
- Bloco `recordAudit({companyId, actorType:"ADMIN", actorId: admin.id, actorLabel: admin.name, action, detail?})` — **~20×** com os 3 primeiros campos sempre derivados do mesmo `admin`. → `auditarComoAdmin(admin, action, detail?, reportId?)` em `src/lib/audit.ts`. Valor médio, risco baixo; `audit.ts` não tem teste.
- Variante backoffice `recordAudit({actorType:"SYSTEM", actorLabel:"Backoffice", …})` **6×** em `backoffice/empresas/[id]/actions.ts` e `empresas/actions.ts:91-102`. → `auditarComoBackoffice(companyId, action, detail)`.

---

### Ordem sugerida (valor ÷ risco)
1. §3a (`sendWelcomeEmail` → `sendBrevoEmail`) — 45 linhas, mecânico
2. §4 (`requireBackoffice`) e §11 (aliases, TTLs, schemas de senha/e-mail/CNPJ)
3. §1 (`action-guards.ts`)
4. §9 (`SubmitButton` / `FormError`) e §8 (`ROLE_LABELS`, `StatusBadge`)
5. §5 (`Notice` + `voltarCom`) e §7 (`respostaArquivo`)
6. §2 (`formato.ts`) — **escrever teste de fuso antes**; corrige bug real
7. §6 (`PaginaLegal`) — só a casca, respeitando o rito de versionamento do Termo
8. §3b (layout de e-mail) e §10 (provisionamento) — deixar por último
