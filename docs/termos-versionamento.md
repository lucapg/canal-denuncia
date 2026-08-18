# Versionamento do Termo de Adesão — como publicar uma versão nova

Fonte única das versões: `src/lib/termo/versoes.ts` (`TERMS_HISTORY` +
`CURRENT_TERMS_VERSION`). O texto vigente vive em `docs/termo-de-adesao.md`
(canônico) e `src/content/legal/termos.tsx` (JSX estático). O site publica
**só a versão vigente**: não há histórico público de versões (cláusula 12.1) —
a versão anteriormente aceita fica registrada na conta da contratante e é
disponibilizada mediante solicitação ao contato da cláusula 11.1.

Regras da cláusula 12: aviso com 30 dias, aceite expresso para mudança
material, uso continuado para as demais, rescisão sem ônus até a vigência.

> **Primeira versão (18/08/2026).** O Termo publicado é a v1. Até então o
> produto não tinha contratante real — todas as empresas cadastradas eram de
> teste —, então as versões que circularam durante o desenvolvimento foram
> iteração e não vincularam ninguém; o registro foi consolidado numa entrada
> só. As regras de aviso e aceite valem das PRÓXIMAS versões em diante.
>
> **v2 (publicada em 18/08/2026, vigente em 17/09/2026).** Primeira versão a
> passar pelo rito da cláusula 12: acrescenta a 4.4 (procedimento de
> reivindicação de conta), redigida pelo advogado no parecer de 18/08. É
> **material** — mexe no que a contratante recebe numa transferência de
> titularidade —, então publicação e vigência estão separadas pelos 30 dias da
> 12.2. **`date` é a data em que a versão VALE**, não a da publicação: é ela
> que `termsAguardandoVigencia()` compara, e é por isso que a v2 aparece como
> "vigente a partir de" até 17/09.

## Passo a passo

1. **Texto.** Edite `docs/termo-de-adesao.md` e replique em
   `src/content/legal/termos.tsx` (subtítulo, `<strong>Versão vN — data</strong>`
   e o `RodapeVersao`). Não "melhore" redação jurídica sem revisão do advogado.
2. **Registre a versão nova em `TERMS_HISTORY`** (fim da lista, ordem
   crescente): `version`, `date` (AAAA-MM-DD, **vigência**), `summary`
   (1 frase, é o que aparece no banner do painel, no e-mail e em /admin/termo)
   e:
   - `material: true` se muda preço, obrigações essenciais, papéis no
     tratamento de dados, limitação de responsabilidade ou foro (cl. 12.4).
     Nesse caso **`date` = dia da publicação + 30 dias** (cl. 12.2), e
     `effectiveFrom` fica **ausente**: `date` é a data em que a versão VALE, e
     é ela que `termsAguardandoVigencia()` compara para trocar "vigente desde"
     por "vigente a partir de". Escrever `date` = publicação e
     `effectiveFrom` = +30 dias faz a versão constar como já vigente em toda
     página pública — foi o que quase aconteceu com a v2 em 18/08/2026.
     A partir da vigência o ADMIN é levado a /admin/termo até aceitar
     (interstitial); antes disso, só o banner e o aviso da 12.2.
   - `material: false` para o resto (cl. 12.3): vale pelo uso continuado; o
     banner oferece o aceite opcional.
3. **Suba `CURRENT_TERMS_VERSION`.** O cadastro self-service, o backoffice, o
   painel, o DPA e a política de retenção leem daí — nada mais a trocar.
   `termoAutorizaRelatorio` (relatório à fiscalização, cláusula 8) exige
   apenas que a empresa tenha uma versão registrada.

   **Publicada ≠ em vigor.** Quando a nova versão for publicada antes de
   valer (o aviso prévio da cl. 12.2), `termsAguardandoVigencia()` diz que a
   vigência ainda não chegou — é o que troca "vigente desde" por "vigente a
   partir de" em /admin/termo — e `materialChangeInForce()` só exige o aceite
   depois do `effectiveFrom`.
4. **Rode** `npx tsc --noEmit -p .`, `npm test` (test/terms.test.ts confere o
   registro e as regras de aceite) e `npm run build`.
5. **Deploy** e, no backoffice, `/backoffice/empresas` → card "Termo de
   Adesão" → **Notificar administradores das empresas desatualizadas**: um
   e-mail por ADMIN das empresas ativas em versão anterior (assunto
   "FarolSeguro — nova versão do Termo de Adesão (vN)"), TERMO_NOTIFICADO na
   trilha; idempotente por versão (não reenvia). Faça isso com ≥ 30 dias de
   antecedência da vigência quando a mudança for material.

## O que o cliente vê

- **ADMIN** com versão anterior: faixa no topo do painel ("Nova versão do
  Termo de Adesão (vN, vigente em DD/MM/AAAA): resumo — Ler o Termo ·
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
- **Público**: /termos, com a versão vigente e só ela.

## Trilha de auditoria

- `TERMO_ACEITO` — cadastro (provisioning) e painel (/admin/termo).
- `TERMO_NOTIFICADO` — aviso de nova versão enviado pelo backoffice
  (SYSTEM/Backoffice; detail começa com "Termo de Adesão vN —").
