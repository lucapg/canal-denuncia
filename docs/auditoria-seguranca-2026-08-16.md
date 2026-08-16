# Auditoria de segurança — FarolSeguro (16/08/2026)

Auditoria read-only do código (commit local `6421d5e`) e da VPS de produção
(`ssh vps`, container `farolseguro-app` no commit `896ad63`), contra o
"Checklist de segurança para seus aplicativos". Nada foi alterado no código
nem na VPS durante a auditoria. Cinco frentes: autenticação, autorização/IDOR,
segredos+banco+logs+privacidade, API/entrada/uploads, infraestrutura+backup.

## 0. Deploy — 16/08/2026

**Tudo em produção.** `main` → `origin/main` → VPS em `b2f8375` (os 4 altos, os
12 médios e o fix do compose). Container recriado, `healthy`, `RestartCount 0`,
schema aplicado no start ("in sync", 55 ms — coluna `asaasCheckoutIdempotencyKey`
e tabela `AsaasWebhookEvent` presentes no banco). Backup pré-deploy feito e
espelhado no B2 antes de subir.

Passo a passo executado: backup → descarte da árvore suja da VPS (idêntica ao
que já fora trazida ao repo, conferido por hash) → `pull --ff-only` → conferência
do diff do schema (aditivo) → `build` → `up -d` → healthcheck. Smoke em
`https://farolseguro.com.br`: `/ /comecar /demo /admin/login /admin/recuperar
/c/demo /c/demo/acompanhar /backoffice/login` = 200; POST > 2 MB fora de `/c/`
= 413; HSTS presente; `x-powered-by` removido; limites do container aplicados
(mem 2 GB, pids 512, 2 CPUs).

A3 operacional também concluído na VPS: backups movidos para
`/home/ubuntu/backups/farolseguro` (700; arquivos 600), fora do checkout do git;
`prod.db` em 600 (dono uid 1001 = o próprio container, escrita confirmada);
script novo instalado em `~/scripts`; cron aponta para o novo caminho de log;
B2 preservado (124 cópias, sync não apagou nada).

Observação: durante o smoke, o teste de 413 deixou 2 `ECONNRESET/uncaughtException`
no log (corpo abortado pelo 413) — o Next captura e segue, container nunca
reiniciou; um upload grande legítimo produziria o mesmo, sem consequência.

Continua pendente (infra/operacional, só o Lucas): trocar a senha da demo em
produção; cópia offline da `APP_ENCRYPTION_KEY`; allowlist/Tailscale ou TOTP no
`/backoffice`; `client_max_body_size`/`limit_req` no NPM; restringir 80/443 às
faixas do Cloudflare; revisão jurídica do termo.

## 1. Veredito do critério mínimo

| Pergunta | Resposta | Evidência |
|---|---|---|
| A autorização é verificada no servidor? | **Sim** | 130 queries Prisma revisadas; todas filtram por `companyId` da sessão ou fazem `findUnique` + checagem de empresa (`denuncias/[id]/actions.ts:37-44`, `anexos/[id]/route.ts:16-35`, `csv/route.ts:39-62`) |
| Um usuário está impedido de acessar dados de outro? | **Sim** | Nenhum IDOR entre empresas encontrado; triagem de conflito aplicada em página, actions, anexo, CSV, relatório e dashboard |
| Há chave privada no frontend? | **Não (zero)** | Nenhum `NEXT_PUBLIC_*`; grep no `.next/static` por chaves Asaas/Brevo/Turnstile/APP_ENCRYPTION_KEY = 0 ocorrências |
| O banco está protegido por regras testadas? | **Parcial** | Regras corretas no código, mas não há testes automatizados de autenticação/autorização (item 7 do checklist) |
| Existe backup restaurável? | **Parcial** | Cron 6/6h + espelho cifrado no B2 (121 objetos); restauração testada em 26/07 (nota TASK for Lucas) mas **sem runbook nem registro no repositório**; `APP_ENCRYPTION_KEY` sem cópia offline documentada |
| Desenvolvimento está separado de produção? | **Parcial** | Bancos separados (`prisma/dev.db` × `/app/data/prod.db`), mas a árvore git de produção na VPS está **suja com código não versionado** (ver A2) |
| Operações destrutivas exigem aprovação? | **Parcial** | Push/deploy só com pedido explícito (regra do projeto); porém `prisma db push --accept-data-loss` roda sozinho no start sem backup prévio ao deploy |
| Os logs não vazam dados sensíveis? | **Sim** | 500 linhas de log do container: nenhum e-mail, CPF/CNPJ, protocolo, senha ou token; só 5 `console.*` operacionais no código |
| Existe alguém responsável por aprovar o deploy? | **Sim** | Lucas |

**Conclusão:** o produto pode continuar recebendo dados reais — a base
(isolamento por empresa, criptografia, segredos, logs, container) está sólida.
Antes da campanha paga, corrigir os 4 achados ALTOS abaixo; os MÉDIOS em
seguida.

## 2. Achados

> **Status 16/08 (mesmo dia):** os 4 achados ALTOS foram corrigidos no
> repositório local, na ordem da seção 4 — commits `0fa745f` (A1), `49608f3`
> + `b592086` (A2), `98322d1` + fixup do GET de redefinir (A3), `2e7faab` (A4).
> `tsc`, `next build` e `npm test` (6 testes) passam; login/logout, pedido de
> redefinição, link cru × hash e redefinição completa testados em dev pelo
> portal. **Ainda não está em produção** — ver "O que falta na VPS" ao fim
> desta seção. Sessões abertas e links de reset/confirmação pendentes deixam
> de valer no deploy (novo login / novo link).


### ALTO

**A1. Envenenamento do link de redefinição/convite/confirmação via `X-Forwarded-Host` (tomada de conta)** — CONFIRMADO de ponta a ponta.
`src/app/admin/recuperar/actions.ts:60-63`, `src/app/admin/usuarios/actions.ts:175-178`, `src/app/comecar/actions.ts:70-75` (e `divulgacao/*`, `backoffice/empresas/nova/actions.ts:55`) montam a URL do e-mail a partir de `x-forwarded-host ?? host`. O `proxy.conf` do Nginx Proxy Manager na VPS define `Host`, `X-Forwarded-Proto/Scheme/For` e `X-Real-IP`, mas **não** `X-Forwarded-Host` — o header do cliente atravessa até o app; e o próprio Next aceita a action, pois a checagem CSRF compara `Origin` com `x-forwarded-host` (`next/dist/server/app-render/action-handler.js:405-416`).
Cenário: atacante chama `requestPasswordReset` com o e-mail de um admin real e `X-Forwarded-Host: farolseguro-suporte.com`; a vítima recebe e-mail legítimo (remetente e template corretos) com link para o domínio do atacante; ao clicar, o token (1h, uso único) vaza; a senha é unificada por e-mail (`redefinir/actions.ts:76-79`), logo cai a conta em todas as empresas.
Correção: única fonte da URL pública = `APP_PUBLIC_URL` (já existe e já é priorizada em `backoffice/empresas/nova/actions.ts:52`) via helper em `src/lib/infra.ts`, em TODOS os builders de link; nunca derivar de header. Defesa extra: NPM "Advanced" → `proxy_set_header X-Forwarded-Host $host;` e `experimental.serverActions.allowedOrigins` fixo.

**A2. Árvore de produção suja: código editado direto na VPS, fora do git e divergente do repositório**
`git status` em `/home/ubuntu/farolseguro-app`: `M package.json`, `M prisma/schema.prisma` (+ `asaasCheckoutIdempotencyKey`), `M src/lib/asaas.ts`, `M src/app/admin/assinatura/actions.ts`, `?? src/lib/checkout-lock.ts`, `?? test/`, `?? docs/revisao-juridica/`, `?? backups/`; `node_modules`/`.next` no host com mtime 13/08. Container e imagem são de 06/08 (`896ad63`) — as mudanças nem rodam nem estão versionadas; o repositório local não tem `asaasCheckoutIdempotencyKey`.
Risco: próximo `git pull` conflita; próximo `docker compose build` na VPS embarca código não revisado e aplica schema divergente com `--accept-data-loss`.
Correção: trazer as mudanças para o repositório (patch/commit no Mac), reconciliar, e tratar o checkout da VPS como somente-clone-para-build (sem `npm install`/`next build`/edição). Documentar em `docs/onboarding.md`.

**A3. `backups/` dentro do working tree do git, sem `.gitignore`, arquivos legíveis por todos**
`?? backups/` no `git status` da VPS; `.gitignore` não contém `backups`; `farolseguro_*.db.gz` são `-rw-r--r--`; `prod.db` também `0644`. O backup local está em claro no mesmo host da `APP_ENCRYPTION_KEY`, e o banco guarda em claro `Session.token`, `PasswordResetToken.token`, `PendingSignup.token` e PII de contratantes (`prisma/schema.prisma:187-199,258-282,286-296`).
Risco: `git add -A` acidental commita ~60 cópias do banco; leitura lateral dos backups dá tokens de sessão válidos (8h), links de reset/convite (1h/48h) e PII.
Correção: `backups/` no `.gitignore` e `.dockerignore`; `chmod 700 backups` + `chmod 600` nos arquivos (`umask 077` no script) e mover `DEST` para fora do repo; guardar `sha256(token)` no banco (cookie/e-mail continuam com o valor cru); opcionalmente cifrar o backup local (`age`).

**A4. Rate limit é contador GLOBAL (não por IP): DoS trivial dos fluxos de autenticação e cadastro; lockout dirigido por e-mail**
`src/lib/ratelimit.ts` chaveia por nome lógico: `pwreset-request` 5/min (`recuperar/actions.ts:26`), `pwreset-confirm` 10/min (`redefinir:35`), `pwchange` 5/min (`senha:36`), `signup` 5/min (`comecar:82`), `backoffice-login` 5/min (`backoffice/actions.ts:18`), `cnpj-lookup` 30/min. Um cliente com 5 req/min bloqueia recuperação de senha, cadastro e login do backoffice **para toda a plataforma**; `login:${email}` (`admin/actions.ts:32`) permite trancar um admin conhecido indefinidamente. Não há `limit_req` no NPM e a origem 80/443 é alcançável direto (bypass do Cloudflare). O `Map` nunca é expurgado (chaves controladas pelo atacante: `report:${slug}`, `login:${email}`).
Correção: chave composta ação + `sha256(sal_diário + IP)` (não guarda IP, preserva a política de privacidade) além da chave por conta; global só como teto alto; expurgo periódico/LRU; `limit_req` no NPM ou rate limiting do Cloudflare nos caminhos públicos.

**O que falta na VPS para os ALTOS valerem (exige deploy — pedido explícito):**
- A1: só o deploy. Opcional, defesa extra no NPM (host farolseguro, aba
  Advanced): `proxy_set_header X-Forwarded-Host $host;`.
- A2: no deploy, o `git pull` vai conflitar com a árvore suja — descartar as
  edições locais da VPS (já estão no repo): `git checkout -- . && git clean -fd
  -e backups/` (o `backups/` fica; será movido no passo A3) e só então
  `git pull` + `docker compose build`.
- A3: mover os backups para fora do checkout ANTES de trocar o script (senão
  o `rclone sync` apaga as cópias no B2): `mkdir -p ~/backups && chmod 700
  ~/backups && mv ~/farolseguro-app/backups ~/backups/farolseguro && chmod 700
  ~/backups/farolseguro && chmod 600 ~/backups/farolseguro/*`; copiar
  `scripts/backup-farolseguro.sh` para `~/scripts/`; `chmod 600
  ~/farolseguro-app/data/prod.db` (o container roda como uid 1001 — conferir
  que o dono do arquivo continua conseguindo escrever: o arquivo é criado pelo
  container, então o dono é 1001; use `chmod 600` sem `chown`).
- A4: nada além do deploy. Complemento de infra recomendado: `limit_req` no
  NPM ou rate limiting do Cloudflare nos caminhos `/admin/login`,
  `/admin/recuperar`, `/comecar`, `/backoffice` — e restringir 80/443 às
  faixas do Cloudflare (B11) para ninguém forjar `cf-connecting-ip` na origem.

### MÉDIO

> **Status 16/08 (mesmo dia):** os 12 MÉDIOS foram corrigidos no repositório
> local em 4 frentes mescladas em `main` (`ae097a3` M4/M5/M6/M12, `0df672b`
> M7/M11, `b967c83` M1/M2, `2b02d97` M3/M8/M9/M10). `tsc`, `next build` e
> `npm test` (33 testes) passam; testado em dev: 413 do middleware fora de
> `/c/`, HSTS e sem `x-powered-by`, `ADMIN_LOGIN_FALHA` e `REPORT_VIEWED`
> (com dedupe) na trilha, GESTOR em `/admin/assinatura` sem checkout,
> backoffice com HKDF/24 h, páginas com Turnstile novo renderizam.
> **Ainda não está em produção.** Efeitos do deploy: cookies antigos do
> backoffice deixam de valer; trocar `BACKOFFICE_PASSWORD` passa a derrubar
> a sessão do dono (desejado). Decisões: pagamento em empresa
> `SUSPENDED`/`CANCELED` (estados manuais) é registrado mas NÃO reativa;
> webhook recusa pagamento de empresa sem `asaasCustomerId` (hoje só a
> Digital Logic tem vínculo; Econew e demo são `ACTIVE` sem vencimento e não
> são afetadas). O que continua sendo infra (não código): allowlist/Tailscale
> ou TOTP no `/backoffice`, `client_max_body_size`/`limit_req` no NPM,
> allowlist de IPs do Asaas, senha da demo em produção, cofre offline da
> chave (runbook em `docs/runbook-restauracao.md`; deploy por
> `scripts/deploy-farolseguro.sh`).


**M1. Webhook Asaas confia no payload; nenhuma verificação do pagamento na API** — `src/app/api/asaas/webhook/route.ts:72-88,147-156`. Com o token (estático; Asaas não assina payload), `PAYMENT_CONFIRMED` + `externalReference=<companyId>` (cuid que aparece em URLs do backoffice e no e-mail de alerta) ativa qualquer empresa por 12 meses sem checar `value`, `customer`, `subscription` nem a existência do `payment.id`; idempotência guarda só o último `paymentId` (sequência A,B,A reprocessa); reativa empresa `SUSPENDED` (`:150`); `request.json()` sem limite. Correção: `GET /payments/{id}` no Asaas e conferir `status ∈ {CONFIRMED,RECEIVED}`, `customer === asaasCustomerId`, `subscription`, valor ≥ preço da faixa; registrar payment ids processados; allowlist de IPs do Asaas no NPM.

**M2. GESTOR acessa `/admin/assinatura` e dispara checkout que apaga a assinatura Asaas ativa** — `assinatura/page.tsx:74` e `assinatura/actions.ts:39-40,93-95` só exigem `getSessionAdmin()`; o item é `adminOnly` só no menu (`SettingsShell.tsx`). Correção: `role !== "ADMIN"` → redirect na página e `{ok:false}` na action; rate limit por empresa em `iniciarCheckout`.

**M3. Bloqueio por cobrança/suspensão só vale para páginas** — actions e routes usam `getSessionAdmin`; só páginas usam `requireCompanyAccess`. Empresa `SUSPENDED` (fraude) ou trial vencido continua baixando anexos, exportando CSV, respondendo denunciante e criando usuários por POST direto. Correção: `requireCompanyAccessOrThrow()` (sem redirect) nas actions/routes.

**M4. Backoffice: sessão stateless sem revogação, sem MFA, exposto na internet** — `src/lib/backoffice.ts:29-46,63-67`: cookie `exp.HMAC(exp)` de 7 dias; trocar `BACKOFFICE_PASSWORD` não invalida sessões; HMAC derivado da mesma `APP_ENCRYPTION_KEY` dos relatos (chave `"|backoffice"` se a env faltar — fail-open). Papel mais privilegiado sem MFA nem allowlist. Correção: incluir `sha256(BACKOFFICE_PASSWORD)` no material do HMAC (revoga ao trocar), derivar subchave via HKDF; restringir `/backoffice*` a Tailscale/allowlist no NPM e/ou TOTP.

**M5. Credencial pública do seed ativa em produção** — VERIFICADO: `prod.db` tem `admin@demo.com` (ADMIN) e `maria@demo.com` (GESTOR) na empresa `demo`, com a senha `Demo@12345` que está no repositório (`prisma/seed.ts:39,51`, `README:33-34`). Qualquer pessoa entra no painel da demo, pode trocar a senha (derruba a demonstração), criar/convidar usuários com e-mails de terceiros, esgotar rate limits autenticados. `prisma/seed.ts:13-21` também apaga TODAS as tabelas sem guard de `NODE_ENV`. Correção: trocar a senha da demo em produção para uma não versionada (ou converter a demo em conta somente-leitura), `if (NODE_ENV === "production") throw` no seed.

**M6. Corpo de 30 MB em qualquer action + container sem limite de memória + NPM `client_max_body_size 2000m`** — `next.config.js:29-31` (bufferizado em memória antes da action; rate limit roda depois do parse); `docker inspect`: `Mem=0 NanoCpus=0 PidsLimit=<none>` (só o Ollama tem 10 GiB); único `client_max_body_size` do NPM é 2000m global. 100 POSTs de 29 MB ≈ 3 GB de RAM → OOM da VPS compartilhada (~17 containers). Correção: `client_max_body_size 32m` no host do NPM; `mem_limit: 1g`, `cpus: 1.0`, `pids_limit: 256` (e `read_only: true` + tmpfs, validar) no serviço `app`; a médio prazo upload em route handler com streaming e actions de volta a 1-2 MB.

**M7. Anexos sem teto agregado (DoS de disco no volume do `prod.db`)** — 5×5 MB por relato, 10 relatos/min por slug, sem cota por empresa/dia (`c/[slug]/actions.ts:34-36,74-98`, `attachments.ts:9-10`); Turnstile é fail-open se a Cloudflare cair (`turnstile.ts:88-104`). Correção: teto por relato (10 MB), cota diária de bytes por canal, checagem de espaço livre, alerta de ocupação; considerar volume separado para `anexos`.

**M8. Formulários públicos sem anti-bot** — Turnstile só em `ReportForm.tsx` e `SignupForm.tsx`. Sem: acompanhar (`acompanhar/actions.ts:20-33,58-64` — senha ≈30 bits com protocolo conhecido, só RL 15/min por slug), login admin, recuperar senha, login backoffice. Correção: Turnstile nesses três (não coleta PII do denunciante) + RL por IP no proxy.

**M9. Trilha de auditoria não registra leitura de dado sensível nem falha de login** — `denuncias/[id]/page.tsx:46-58` (visualização do relato/identidade/mensagens) e `anexos/[id]/route.ts:38-47` (download decriptado) não chamam `recordAudit`; `admin/actions.ts:44-55` não registra tentativa errada (credential stuffing lento é invisível). Checklist §8 exige "quem acessou". Correção: `REPORT_VIEWED`/`ATTACHMENT_DOWNLOADED` (dedupe por sessão) e `ADMIN_LOGIN_FALHA` com alerta acima de N/hora.

**M10. Enumeração de e-mail por timing no login** — `admin/actions.ts:46` retorna antes do `argon2.verify` quando o e-mail não existe (ms vs ≥100 ms). Correção: `verifySecret(DUMMY_HASH, password)` no caminho de e-mail inexistente.

**M11. Restauração/chave/deploy: runbook ausente** — `docs/plano-resposta-incidentes.md:120` só diz "restaurar do backup mais recente"; restauração foi testada em 26/07 mas não há procedimento nem registro no repo; nada documenta cópia offline da `APP_ENCRYPTION_KEY` (sem ela os `.db.gz` do B2 são inúteis); `db push --accept-data-loss` no start sem backup pré-deploy (janela de até 6h de perda). Correção: runbook (baixar do `b2crypt` → `gunzip` → `PRAGMA integrity_check` → container de teste com a chave → decriptar um relato), executar trimestralmente e registrar no plano §10; chave em cofre offline separado do backup; `deploy.sh` que roda o backup, mostra o `git diff` do schema e só então sobe.

**M12. HSTS ausente e `x-powered-by: Next.js` exposto** — `curl -sI https://farolseguro.com.br/`: CSP/XFO/nosniff/Referrer/Permissions presentes, sem `Strict-Transport-Security` (NPM com HSTS desligado no host 14). Correção: ligar HSTS no NPM ou no Cloudflare; `poweredByHeader: false` no `next.config.js`.

### BAIXO

- **B1.** Retenção: `PendingSignup` consumidos/expirados (nome, e-mail, CNPJ, telefone), `PasswordResetToken` usados e `Session` expiradas nunca são expurgados (`comecar/actions.ts:294`, `session.ts:107,117,128`); não há script de encerramento de conta que a política (`privacidade/page.tsx:173-186`) promete. Purge oportunista como o de anexos (`attachments.ts:87`).
- **B2.** GESTOR restringe qualquer colega, inclusive todos os ADMINs, sem desfazer (`denuncias/[id]/actions.ts:138-216`); o restringido não vê o caso nem o evento. Exigir ADMIN para restringir ADMIN e/ou expor "casos com restrição manual" ao ADMIN sem conteúdo.
- **B3.** Enumeração de e-mail/CNPJ no cadastro (`comecar/actions.ts:120-145`) e squatting via convite: ADMIN de qualquer empresa vincula qualquer e-mail (`usuarios/actions.ts:22-84`), barrando o self-service da pessoa. Convite com aceite explícito (`PENDENTE`).
- **B4.** Mensagens do denunciante sem limite de quantidade (`reports.ts:172-175`; cada uma dispara triagem + job Ollama). Teto por relato + RL por protocolo.
- **B5.** Campos sem `max`: `changeOwnPassword.current` (`senha/actions.ts:13`, argon2 sobre string enorme), `resetPassword.token`, `confirmSignup(token)`, `switchCompany.targetAdminId`, `deleteUser.userId`. `.max(200)`.
- **B6.** Logo sem re-encode/limite de pixels (`src/lib/image.ts` só magic bytes; PNG bomb trava a página pública da própria empresa; EXIF mantido). `sharp` com `limitInputPixels` + re-encode.
- **B7.** `verifyTurnstile` sem timeout (`turnstile.ts:83-88`) → envio do relato pendura se a Cloudflare pendurar. `AbortSignal.timeout(5000)`.
- **B8.** CSP `script-src 'unsafe-inline'` (`next.config.js:8-11`): exigido pelos scripts de hidratação RSC, mas anula a CSP contra XSS. Nonce por request no middleware + `'strict-dynamic'`.
- **B9.** Motivo do modelo de IA entra em `detail` da trilha (`ai-triage.ts:154-161`) e aparece no relatório "só de metadados" (`relatorio/page.tsx:143-165,283-286`); pode parafrasear trecho do relato. Deixar só "liberado pelo refino por IA"; motivo fica em `screeningInfoEnc`.
- **B10.** Refino por IA aceita modelo `*:cloud` e `OLLAMA_URL` não-local (`ai-triage-core.ts:198-203`); hoje o sandbox de rede impede saída, e o bench com `glm-5:cloud` usou só casos sintéticos. Rejeitar em produção modelo com "cloud" e URL fora da rede interna.
- **B11.** Origem 80/443 aberta a qualquer IP apesar do Cloudflare (bypass do WAF/rate limit). Restringir às faixas do Cloudflare (ufw/DOCKER-USER) ou Authenticated Origin Pulls.
- **B12.** Sem rotação de logs json-file do Docker (`daemon.json` inexistente) — inócuo hoje. `max-size: 10m, max-file: 3`.
- **B13.** Sessões: sem poda de expiradas, sem prefixo `__Host-` (`session.ts:18-30`).
- **B14.** `.next/standalone/.env` local contém a chave e a senha do backoffice reais (o build standalone copia o `.env`); não é trackeado nem entra na imagem, mas vaza se alguém copiar `.next/`. Limpar após builds locais.
- **B15.** `confirmSignup` exportada de arquivo `"use server"` (`comecar/actions.ts:359`) é chamável direto sem a validação de senha do wrapper (só bypassa a regra de 8 chars; precisa do token). Tornar não exportada.

### INFO
- Paginação: `findMany` sem `take` em `denuncias/page.tsx:60`, `relatorio/page.tsx:109,143`, `csv/route.ts:41`, `usuarios/actions.ts:80` (`createUser` decripta todos os relatos), `backoffice/*` — sempre escopado à empresa; escala, não vazamento.
- CSV: sem escape de `= + - @`, mas nenhuma célula é controlada pelo usuário hoje; blindar `csvField` evita regressão.
- `anexos/[id]/route.ts:47`: `filename` percent-encoded (UX) → `filename*=UTF-8''…`; considerar `CSP: sandbox` na resposta.
- Janela de milissegundos entre `report.create` e `screeningBlockedIds` (`reports.ts:40-88`); calcular triagem antes do create.
- Canal aceita denúncia de empresa `CANCELED/SUSPENDED` (intencional, `session.ts:50-55`); definir retenção para esses relatos.
- Ollama roda como root, mas em rede `internal: true`, sem porta e com 10 GiB de limite — aceitável.
- Imagens de outros apps do host (`nginx:alpine` 7 meses, `node:20-alpine` 8 meses) — atualizar.
- Turnstile fail-open se a Cloudflare estiver fora (`turnstile.ts:88-94`) — decisão de produto documentada.

## 3. Checklist marcado

Legenda: ✅ atende · ⚠️ parcial (achado referenciado) · ❌ não atende · — não se aplica

**1. Autenticação**
- ✅ Hash forte: argon2id m=64 MiB, t=3, p=4 (`src/lib/hash.ts:4`); nenhuma senha em claro; senhas geradas por CSPRNG (`slug.ts:64-79`)
- ⚠️ Brute force/credential stuffing: por conta sim (`admin/actions.ts:32`); por IP não; global DoS-ável (A4); sem Turnstile no login (M8); sem auditoria de falha (M9)
- ✅ Cookies HttpOnly + Secure (prod) + SameSite=Lax (`session.ts:23-29`, `backoffice.ts:37-43`)
- ✅ Tokens com expiração e revogação: sessão 32 bytes CSPRNG, TTL 8h, checada no servidor a cada request (`session.ts:19-40`); ⚠️ armazenada em claro (A3)
- ✅ Logout do painel apaga a sessão no servidor (`session.ts:125-131`); ❌ backoffice só limpa cookie (M4)
- ✅ Recuperação não revela e-mail (`recuperar/actions.ts:19,72-73`); token 256 bits, 1h, uso único, derruba todas as sessões (`redefinir/actions.ts:61,80-86`); ⚠️ link com host da requisição (A1)
- ❌ MFA para administradores: inexistente (painel e backoffice)
- ✅ Tokens de verificação/reset/convite validados no servidor com expiração e uso único; ⚠️ limite de tentativas só global (A4)
- ✅ Nenhum endpoint privado confia no navegador: papel/plano/empresa sempre do banco (`session.ts`, `requireCompanyAccess`, `usuarios/actions.ts:28`)

**2. Autorização**
- ✅ Cada requisição privada valida sessão no servidor (varredura de todas as páginas, actions e routes)
- ✅ Cada objeto acessado pertence à empresa (130 queries; `findUnique` sempre seguido de checagem de `companyId`)
- ✅ Troca de ID não expõe dados de outra empresa (`denuncias/[id]/page.tsx:55`, `anexos/[id]/route.ts:26`, `usuarios/actions.ts:228`)
- ⚠️ Permissões no backend: ADMIN exigido em criar/excluir usuário (`usuarios/actions.ts:28,220`); mas `/admin/assinatura` só no menu (M2)
- ✅ Plano, assinatura, trial e preço determinados no servidor (`planFromHeadcount`, `TRIAL_TOTAL_DAYS`, `tierForHeadcount` do banco); ⚠️ webhook confia no payload (M1); ⚠️ bloqueio de billing só em páginas (M3)
- ✅ Operações administrativas do backoffice atrás de `requireBackoffice()` como 1ª linha; ⚠️ sem MFA/allowlist (M4)
- ❌ Testes automatizados tentando acessar dados de outro usuário: não existem (feito manualmente nesta auditoria)
- ✅ 401/403/404 (`notFound`, `redirect` para login, `{ok:false}`), não apenas botões escondidos

**3. Segredos e chaves**
- ✅ Nenhuma chave privada no JS do navegador (grep no bundle = 0)
- ✅ Nenhum segredo no git nem no histórico (`git log --all -p` só placeholders; `.env`/`.db` nunca adicionados)
- ✅ Chaves em variáveis de ambiente (`.env` 0600 na VPS, compose repassa)
- ✅ Chaves administrativas só no backend (`asaas.ts:30,40`, `email.ts`, `turnstile.ts:45`)
- ✅ Chave pública (Turnstile site key) por prop do servidor, escopo mínimo
- ✅ `.env`, tokens, bancos locais fora do repositório (`.gitignore`, `.dockerignore`)
- ✅ Frontend inspecionado (`.next/static`)
- — Não houve vazamento a rotacionar; ⚠️ `.next/standalone/.env` local com valores reais (B14)

**4. Banco de dados**
- ✅ SQLite não acessível pela internet (arquivo em volume; app sem porta publicada)
- ✅ Regras de acesso explícitas por empresa em todas as tabelas de painel (§2)
- ✅ Usuários só leem/alteram registros da própria empresa
- ✅ Consultas parametrizadas via Prisma; nenhum `$queryRaw/$executeRaw`
- ✅ Entradas validadas por zod antes do banco (`validation.ts`); ⚠️ alguns campos sem `max` (B5)
- ✅ Dados administrativos não saem por endpoints comuns
- ✅ IDs cuid + protocolo 60 bits + slug com sufixo aleatório; ⚠️ enumeração de e-mail/CNPJ no cadastro (B3)
- ⚠️ Backups automáticos 6/6h + B2 cifrado; restauração testada 26/07 mas sem runbook/registro (M11)
- ⚠️ Backup local em claro no mesmo host, dentro do repo, 0644 (A3)
- ✅ SQLite e anexos fora de diretório servido (`/app/data`; Next só serve `public/`)

**5. API e entrada de dados**
- ✅ Validação zod com `max` nos campos de conteúdo (relato 10 000, mensagens 5 000, nome 120…); ⚠️ B5
- ⚠️ Rate limit: existe, mas global/por chave lógica, sem IP (A4)
- ✅ SQLi (Prisma), XSS (sem `dangerouslySetInnerHTML`; `accentColor` não é lido; e-mails com `esc()`), SSRF (CNPJ reduzido a 14 dígitos com DV antes de URL fixa; sem redirect com parâmetro do usuário), path traversal (anexo por cuid `.bin`)
- ✅ Uploads: 5 × 5 MB, magic bytes JPEG/PNG/PDF, SVG/HTML rejeitados, nome sanitizado; logo 300 KB PNG/JPEG/WebP; ⚠️ sem teto agregado (M7), sem re-encode (B6)
- ✅ Arquivos não são executados: cifrados em disco, servidos com `attachment` + `nosniff` + `no-store`
- ✅ Nenhuma URL externa fornecida pelo usuário é buscada pelo servidor
- ✅ CORS: sem endpoints CORS; server actions com checagem de Origin do Next; middleware bloqueia `Origin: null`
- ✅ Erros ao usuário só mensagens do zod; nenhum stack/caminho
- ✅ Métodos: webhook só `POST` (405 no resto), JSON inválido → 400; ⚠️ corpo 30 MB em qualquer action (M6)
- ⚠️ Paginação: `findMany` sem `take`, sempre escopado (INFO)

**6. Infraestrutura**
- ✅ Container como `nodejs` uid 1001, `no-new-privileges`, `init`, sem CapAdd (Ollama root mas isolado)
- ✅ App sem porta publicada (`expose` 3000; só redes `npm_default` + `ia_interna` internal)
- ✅ Banco não exposto (arquivo em volume)
- ✅ Serviços administrativos protegidos: NPM admin `:81` só na IP Tailscale; Portainer só em docker0; SSH 2222 sem senha/root, fail2ban
- ✅ ufw ativo, default deny; só 80/443/2222; DOCKER-USER protege 5432/5678/8000; ⚠️ 80/443 abertos a qualquer origem (B11)
- ⚠️ Imagem do app recente (Node 22.23.2, unattended-upgrades ativo); imagens de outros apps antigas (INFO)
- ✅ Logs sem senhas/tokens/documentos/dados pessoais (500 linhas verificadas; schema não guarda IP/UA)
- ⚠️ Proxy: HTTPS + redirect 301 + Cloudflare; headers de segurança no Next; **sem HSTS** e `client_max_body_size 2000m` (M6, M12)
- ❌ Limites de CPU/memória/PIDs no serviço `app`: inexistentes (M6)
- ⚠️ Dev × prod: bancos separados; sem homologação; árvore de prod suja (A2)

**7. Agentes de IA e vibe coding**
- ✅ Agente não executa comandos destrutivos em produção sem aprovação (regra do projeto: push/deploy só com pedido explícito; auditoria foi read-only)
- ✅ Agente trabalha em ambiente local isolado (Mac, `prisma/dev.db`)
- ✅ Bancos diferentes em dev e prod
- ⚠️ Backup antes de migrações: cron 6/6h, mas nenhum backup automático imediatamente antes do `db push` do deploy (M11)
- ✅ Agente com credenciais mínimas (ssh como `ubuntu`, sem segredos no contexto; envs redigidas na auditoria)
- ✅ Escrita/cobrança/exclusão/deploy com revisão humana (Lucas aprova deploy)
- ✅ Prompts não são controle de acesso (o refino por IA só REMOVE bloqueios com "não" claro; fail-conservative; sandbox de rede)
- ⚠️ Código gerado revisado antes de produção — mas há código não revisado na VPS (A2)
- ❌ Testes automatizados de autenticação/autorização: não existem
- ✅ Agente não recebe segredos desnecessários

**8. Privacidade e dados pessoais**
- ✅ Coleta mínima: identidade do denunciante opcional; sem IP/UA no schema (`schema.prisma:2`)
- ✅ Finalidade documentada (`/privacidade`, `docs/anonimato.md`)
- ✅ Em trânsito (TLS) e em repouso: AES-256-GCM, IV 12 bytes por mensagem, tag 16, fail-closed (`crypto.ts:16-57`); relatos, mensagens, notas, identidade, motivo de triagem e anexos cifrados
- ⚠️ Retenção/exclusão: anexos 1 ano com purge (`attachments.ts:87-104`); pendings/tokens/sessões e encerramento de conta sem rotina (B1)
- ✅ Exportação/exclusão exigem autenticação (CSV e relatório só metadados, auditados, filtrados pela triagem)
- ⚠️ Logs limpos; backups com PII de contratantes em claro no host (A3); dev.db só dados de seed
- ✅ Nenhum dado vai a serviço externo de IA (Ollama em rede `internal`; só snippets ±200 chars); ⚠️ guarda contra modelo `cloud` ausente (B10)
- ⚠️ Registro de quem alterou: sim (trilha); de quem **acessou**: não (M9)

**9. Testes manuais antes do deploy** — cobertos por análise de código nesta auditoria: IDs alterados (✅), remoção de cookies (✅ redirect/notFound), plano no navegador (✅ nunca lido do cliente), segredos no bundle (✅ zero), entradas grandes/HTML/SQL/URLs internas (✅ zod/Prisma/sem fetch de URL do usuário; ⚠️ 30 MB), upload perigoso (✅ magic bytes, SVG barrado), restauração de backup (⚠️ testada 26/07, sem registro). Recomenda-se transformar em testes automatizados (item 7).

## 4. Ordem de correção sugerida

1. **A1** — `APP_PUBLIC_URL` como única base dos links de e-mail (+ `X-Forwarded-Host` fixo no NPM). Pequeno, elimina a tomada de conta.
2. **A2** — reconciliar a árvore da VPS com o git antes de qualquer deploy.
3. **A3** — `backups/` no `.gitignore`, permissões 600/700, mover para fora do repo; hash dos tokens no banco.
4. **M5** — trocar a senha da demo em produção; guard de `NODE_ENV` no seed.
5. **A4 + M8 + M6** — rate limit por IP hasheado + Turnstile em acompanhar/recuperar/login + `client_max_body_size 32m` no NPM + `mem_limit`/`pids_limit` no app.
6. **M1** — validar pagamento no Asaas antes de ativar; ids processados.
7. **M2 + M3** — role em `/admin/assinatura`; guard de billing em actions/routes.
8. **M4** — revogação e allowlist/Tailscale (ou TOTP) no backoffice.
9. **M9 + M10 + M11 + M12** — auditoria de leitura/falha de login, dummy verify, runbook de restore + cofre da chave + backup pré-deploy, HSTS + `poweredByHeader:false`.
10. BAIXOS conforme conveniência.
