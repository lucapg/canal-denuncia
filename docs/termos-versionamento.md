# Versionamento do Termo de Adesão — como publicar uma versão nova

Fonte única das versões: `src/lib/termo/versoes.ts` (`TERMS_HISTORY` +
`CURRENT_TERMS_VERSION`). O texto vigente vive em `docs/termo-de-adesao.md`
(canônico) e `src/app/termos/page.tsx` (JSX estático); as versões anteriores
em `docs/termos-historico/vN.md` e `src/content/termos/vN.ts`. Regras da
cláusula 12 (v10): aviso com 30 dias, aceite expresso para mudança material,
uso continuado para as demais, rescisão sem ônus até a vigência. A própria
v10 vigorou desde a publicação (nota de transição no registro); o rito prévio
de 30 dias vale das revisões seguintes em diante — a v11 é a primeira.

## Passo a passo

1. **Texto.** Edite `docs/termo-de-adesao.md` e replique em
   `src/app/termos/page.tsx` (cabeçalho, `<strong>Versão vN — data</strong>`,
   rodapé). Não "melhore" redação jurídica sem revisão do advogado.
2. **Arquive a versão que sai.** Copie o texto anterior (do git:
   `git show <hash>:docs/termo-de-adesao.md`, corpo a partir de
   `# Termo de Adesão`) para `docs/termos-historico/vN-1.md` e
   `src/content/termos/vN-1.ts`; registre-a em `src/content/termos/index.ts`.
   Isso liga /termos/historico/vN-1 automaticamente (rota estática).
3. **Registre a versão nova em `TERMS_HISTORY`** (fim da lista, ordem
   crescente): `version`, `date` (AAAA-MM-DD, **vigência**), `publishedAt`
   (AAAA-MM-DD da publicação, quando ela antecede a vigência — o aviso prévio
   de 30 dias da cláusula 12.2), `summary` (1 frase, é o que aparece no
   banner, no e-mail e no histórico), `nota` (opcional: ressalva de registro
   sobre a própria versão, exibida em /termos/historico) e:
   - `material: true` se muda preço, obrigações essenciais, papéis no
     tratamento de dados, limitação de responsabilidade ou foro (cl. 12.4).
     Nesse caso `effectiveFrom = date + 30 dias` (cl. 12.2) — a partir daí o
     ADMIN é levado a /admin/termo até aceitar (interstitial); antes disso só
     o banner.
   - `material: false` para o resto (cl. 12.3): vale pelo uso continuado; o
     banner oferece o aceite opcional.
4. **Suba `CURRENT_TERMS_VERSION`.** O cadastro self-service, o backoffice, o
   painel, o DPA e a política de retenção leem daí — nada mais a trocar.
   `termoAutorizaRelatorio` (relatório à fiscalização, v9+) segue valendo.

   **Publicada ≠ em vigor.** Desde a v11 (parecer de 17/08/2026), a versão
   nova é publicada em `/termos` com 30 dias de antecedência e só passa a
   valer na `date`. Quem responde "qual é o texto publicado" é
   `CURRENT_TERMS_VERSION`; quem responde "qual versão vige hoje" é
   `termsInForce()` (e `termsAguardandoVigencia()` diz se ainda estamos no
   aviso prévio). `/termos`, `/termos/historico` e `/termos/historico/vN`
   mostram as duas coisas; o cabeçalho e o rodapé de `/termos` trazem
   "publicada em … , vigente a partir de …" e apontam a versão anterior.
5. **Rode** `npx tsc --noEmit -p .`, `npm test` (test/terms.test.ts confere a
   ordem/formatos do registro) e `npm run build`.
6. **Deploy** e, no backoffice, `/backoffice/empresas` → card "Termo de
   Adesão" → **Notificar administradores das empresas desatualizadas**: um
   e-mail por ADMIN das empresas ativas em versão anterior (assunto
   "FarolSeguro — nova versão do Termo de Adesão (vN)"), TERMO_NOTIFICADO na
   trilha; idempotente por versão (não reenvia). Faça isso com ≥ 30 dias de
   antecedência da vigência quando a mudança for material.

## O que o cliente vê

- **ADMIN** com versão anterior: faixa no topo do painel ("Nova versão do
  Termo de Adesão (vN, vigente em DD/MM/AAAA): resumo — Ler o que mudou ·
  Aceitar agora · Entendi"). "Entendi" some por 30 dias (cookie por versão).
  Se a versão for material e já estiver em vigor, qualquer rota do painel
  redireciona para /admin/termo até o aceite (ficam livres /admin/termo,
  /admin/senha e /admin/assinatura). O aceite exige a caixa "representante
  autorizado" e grava `Company.termsVersion`, `termsAcceptedAt` e
  TERMO_ACEITO na trilha; a página /admin/assinatura mostra "versão aceita,
  aceita em DD/MM/AAAA HH:MM" e a vigente. "Não aceito — quero cancelar" é um
  e-mail pré-preenchido ao contato (nada cancela sozinho).
- **GESTOR**: nunca é bloqueado; só vê aviso quando há material em vigor sem
  aceite ("o administrador precisa aceitar…").
- **Público**: /termos (vigente) e /termos/historico (tabela + texto de cada
  versão anterior).

## Trilha de auditoria

- `TERMO_ACEITO` — cadastro (provisioning) e painel (/admin/termo).
- `TERMO_NOTIFICADO` — aviso de nova versão enviado pelo backoffice
  (SYSTEM/Backoffice; detail começa com "Termo de Adesão vN —").
