# Briefing técnico de destravamento — mídia paga (FarolSeguro)

Documento para o time de desenvolvimento. Lista, em ordem de prioridade, tudo
que precisa ser mexido no código/infra antes de (e depois de) ligar tráfego
pago para farolseguro.com.br. Não é um plano de campanha — isso está em
`docs/trafego/google-ads-search.md` e `docs/trafego/meta-ads-criativos.md`.
Este documento resolve a pergunta "o site aguenta receber esse tráfego e
medir o retorno?" — hoje a resposta é não, em vários pontos.

Cada item traz: o que é, por que trava a campanha, arquivos a alterar,
especificação para quem vai codar, critério de pronto e esforço estimado.
Onde a decisão é jurídica ou comercial, isso está dito explicitamente — não é
o autor deste documento quem decide.

**Estado confirmado ao ler o código (01/08/2026):** zero instrumentação de
analytics, zero captura de atribuição, CSP global bloqueando qualquer tag,
double opt-in por e-mail que quebra a atribuição por dispositivo, placeholders
jurídicos visíveis em produção, sem sitemap/robots/Open Graph, gateway de
pagamento sempre retorna `null`. Nenhum item abaixo foi "quase feito" — todos
partem do zero.

---

## P0 — bloqueia ligar qualquer campanha

### a) Placeholders jurídicos em `/termos` e `/privacidade`

**Prioridade:** P0
**Esforço:** baixo (código) — mas **bloqueado por uma decisão jurídica/de negócio**, não é tarefa de engenharia pura.

**Por que trava a campanha:** `src/lib/brand.ts` linhas 21–22 define:

```ts
legalName: "[RAZÃO SOCIAL]",
legalCnpj: "[CNPJ]",
```

Esses valores são interpolados literalmente em produção:
- `src/app/termos/page.tsx` linhas 32–33: "...prestado por {BRAND.legalName}, CNPJ {BRAND.legalCnpj}..."
- `src/app/termos/page.tsx` linha 128: `[LINK]` no lugar do link do DPA (Anexo de Tratamento de Dados).
- `src/app/termos/page.tsx` linha 164: `"Versão v6 — [DATA]"` — data de vigência também é placeholder.
- `src/app/privacidade/page.tsx` linhas 64–65: mesma interpolação de `legalName`/`legalCnpj`.
- `docs/termo-de-adesao.md` linhas 6–8: mesmo texto-fonte, já marcado no topo como "MODELO — revisar com advogado antes de publicar".

Google Ads e Meta Ads **revisam manualmente e por sistema a landing page**
antes de aprovar (e recorrentemente durante a veiculação) de campanhas na
categoria "serviços B2B com coleta de dados pessoais / compliance". Uma
política de privacidade que não identifica o controlador dos dados (razão
social e CNPJ reais) é motivo documentado de reprovação de anúncio e, em
casos reincidentes, de suspensão da conta de anúncios inteira — o que pode
travar não só esta campanha, mas qualquer campanha futura na mesma conta.
Além disso, o comprador é uma empresa (B2B) contratando um produto que promete
"privacidade e conformidade legal" — um visitante que abre `/termos` e vê
`[RAZÃO SOCIAL]` e `[CNPJ]` tem motivo concreto para desconfiar do produto
inteiro, exatamente no documento que deveria transmitir mais confiança.

**O que fazer:** o CNPJ da operadora ainda está em processo de constituição
(comentário em `brand.ts` linha 18–20 confirma isso). Isso é uma decisão de
negócio/jurídica, não de engenharia — mas aqui vão alternativas honestas para
o Lucas avaliar com o jurídico, para não travar a campanha esperando o CNPJ
sair:

1. **Identificar a pessoa física responsável** enquanto a PJ não existe —
   nome completo e CPF do responsável (ex.: Lucas), com nota explícita de que
   a operação está em processo de constituição de pessoa jurídica e o termo
   será atualizado quando o CNPJ existir. Isso já resolve "quem é o
   controlador" para efeito de revisão de anúncio e de LGPD (a lei não exige
   PJ, exige controlador identificável).
2. **Tarjar como "em constituição"** de forma explícita e datada — algo como
   "operado por [Nome], CPF [CPF], em nome da pessoa jurídica em constituição
   sob a marca FarolSeguro" — mais transparente que apagar o placeholder sem
   dizer nada, mas ainda expõe uma limitação ao visitante.
3. Aguardar o CNPJ e não ligar campanha antes disso — a alternativa mais
   segura, mas que atrasa o início da operação de mídia paga.

**Nenhuma dessas três é uma decisão de engenharia.** A redação final de
`/termos` e `/privacidade` precisa de validação jurídica antes de publicar —
o time de dev só troca o texto que o jurídico aprovar.

**Lembrete de processo (regra do projeto):** qualquer mudança no texto de
`src/app/termos/page.tsx` exige subir `TERMS_VERSION` em
`src/app/comecar/actions.ts` (linha 24, hoje `"v6"`) e sincronizar
`docs/termo-de-adesao.md` com o mesmo texto. Isso já é convenção do projeto —
não pular esse passo mesmo numa troca "só de placeholder".

**Critério de pronto:** `/termos` e `/privacidade` em produção não exibem
nenhum dos placeholders (`[RAZÃO SOCIAL]`, `[CNPJ]`, `[DATA]`, `[LINK]`);
texto final aprovado por jurídico; `TERMS_VERSION` incrementado;
`docs/termo-de-adesao.md` sincronizado.

---

### b) E-mail de contato real e caixa `lgpd@` criada

> **RESOLVIDO em 22–23/08/2026.** O Lucas confirmou que `contato@` e `lgpd@`
> existem e são lidas; os comentários "placeholder" e "PENDÊNCIA OPERACIONAL"
> saíram de `src/lib/brand.ts` e de `src/content/legal/privacidade.tsx`
> (commits `9f7f426`, `8282995` e `f0ffbf7`). O texto abaixo é o pedido
> original, mantido como registro; os números de linha e o caminho
> `src/app/privacidade/page.tsx` são de antes da migração para
> `src/content/legal/`.

**Prioridade:** ~~P0~~ resolvido
**Esforço:** baixo (mas é tarefa operacional de infraestrutura de e-mail, não só código).

**Por que trava a campanha:** `src/lib/brand.ts`:
- Linha 11: `contactEmail: "contato@farolseguro.com.br"` — comentário na
  linha 10 confirma: "placeholder — troque pelo real".
- Linha 17: `privacyEmail: "lgpd@farolseguro.com.br"` — comentário nas linhas
  13–16 confirma que essa caixa **ainda não existe** na hospedagem de e-mail
  ("PENDÊNCIA OPERACIONAL").

Esses dois endereços aparecem publicamente em `/privacidade` (linhas 255,
322 e 326 de `src/app/privacidade/page.tsx`) e em CTAs de "fale conosco" no
funil (ex.: `SignupForm.tsx` linha 293, botão "Fale conosco" para empresas
com 2000+ colaboradores). Um `mailto:` que bate numa caixa inexistente é
outro ponto de reprovação/desconfiança na revisão de anúncio e, pior, é lead
pago se perdendo de verdade: alguém clicou no anúncio, chegou até o ponto de
mandar e-mail, e a mensagem não chega a lugar nenhum.

**O que fazer:**
1. Criar a caixa `lgpd@farolseguro.com.br` na hospedagem de e-mail (fora do
   código — é configuração do provedor de e-mail/domínio).
2. Confirmar que `contato@farolseguro.com.br` é uma caixa real e monitorada
   (ou trocar `BRAND.contactEmail` para o endereço que efetivamente for
   monitorado, se for diferente).
3. Depois de confirmado, remover os comentários de "placeholder"/"pendência
   operacional" em `src/lib/brand.ts` linhas 10 e 13–16 (ou atualizá-los para
   refletir que a caixa existe).

**Critério de pronto:** e-mail enviado para `contato@` e `lgpd@` chega a uma
caixa monitorada por alguém do time; comentários de placeholder removidos do
código.

---

## P1 — sem isso a campanha roda cega

### c) CSP por rota + Google tag/GA4 e Meta Pixel só nas rotas permitidas

**Prioridade:** P1
**Esforço:** médio.

**Por que trava a campanha:** `next.config.js` define a CSP de forma
**global**, para `"/:path*"` (linha ~30 do `headers()`):

```
default-src 'self'; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com;
style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self';
connect-src 'self'; frame-src https://challenges.cloudflare.com;
frame-ancestors 'none'; base-uri 'self'; form-action 'self'
```

`script-src` e `connect-src` só liberam `'self'` e o Turnstile da
Cloudflare. Qualquer tag do Google (`googletagmanager.com`,
`google-analytics.com`) ou da Meta (`connect.facebook.net`,
`facebook.com/tr`) é bloqueada pelo navegador em **todas** as páginas —
sem isso não existe pixel, não existe GA4, não existe conversão reportada
para nenhuma plataforma.

**Restrição que rege a solução (já decidida pelo Lucas, ver
`docs/diretrizes-frontend.md` linhas 32–40):** tracking é permitido
**somente** nas páginas institucionais/de aquisição — `/`, `/comecar`
(inclui `/comecar/confirmar`), `/diagnostico`, `/demo`, `/blog`,
`/base-legal` — e **proibido** em `/c/[slug]`, acompanhamento por protocolo,
chat do caso, `/admin` e `/backoffice`. A CSP deve liberar os domínios de tag
**por rota, nunca globalmente**. (Nota: a mesma diretriz também cita
`/precos` como rota permitida, mas não existe uma rota `/precos` separada —
preços é uma seção âncora da home, `/#precos`, conforme
`src/components/PricingSection.tsx` linha 520 de `src/app/page.tsx` e
`src/components/SiteNav.tsx` linha 10. Como é âncora da mesma página `/`,
já está coberta pela liberação de `/`.)

**Onde implementar — duas opções, escolher UMA (não misturar):**

1. **`next.config.js`, múltiplas entradas em `headers()`** com `source`
   diferentes por rota (ex.: um objeto para `/comecar/:path*`, outro para
   `/diagnostico/:path*`, etc., cada um com seu próprio valor de
   `Content-Security-Policy`, mais permissivo; e a entrada atual
   `"/:path*"` continua como o piso estrito para todo o resto). **Atenção:**
   a documentação do Next não é explícita sobre a ordem de precedência
   quando duas entradas de `headers()` batem no mesmo path com a mesma
   chave de header — **validar com `curl -I` em cada rota depois de
   implementar**, não assumir que a mais específica sempre vence.
2. **`src/middleware.ts`** (já existe no projeto, hoje só trata POST com
   `Origin: null` — linhas 5–15) — estender para calcular a CSP a partir de
   `req.nextUrl.pathname` contra uma lista de rotas permitidas e escrever o
   header `Content-Security-Policy` na resposta. Essa opção é mais confiável
   porque há um único ponto de decisão (sem ambiguidade de merge entre duas
   fontes) e já está no caminho de toda requisição.

**Recomendação:** usar a opção 2 (middleware), e por consequência **remover
a chave `Content-Security-Policy` do array `securityHeaders` em
`next.config.js`** (mantendo lá só os headers que não variam por rota:
`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`,
`Permissions-Policy`) para não correr risco de duas fontes escrevendo o
mesmo header. Se a opção 1 for escolhida por algum motivo, testar
explicitamente a precedência antes de confiar nela.

**Domínios a liberar nas rotas permitidas** (ponto de partida — conferir
contra a documentação oficial do Google/Meta no momento da implementação,
pois esses domínios mudam):

- **Google tag / GA4** (carregado via `googletagmanager.com/gtag/js`):
  - `script-src`: adicionar `https://www.googletagmanager.com`
  - `connect-src`: adicionar `https://www.google-analytics.com`,
    `https://analytics.google.com`, `https://*.google-analytics.com`
    (endpoints regionais)
- **Google Ads (conversão)**, se usado via o mesmo `gtag.js` com um
  `AW-...` além do `G-...` do GA4:
  - `connect-src`: adicionar `https://googleads.g.doubleclick.net`,
    `https://www.googleadservices.com`
- **Meta Pixel** (carregado via `connect.facebook.net/.../fbevents.js`):
  - `script-src`: adicionar `https://connect.facebook.net`
  - `connect-src`: adicionar `https://www.facebook.com`,
    `https://connect.facebook.net`
  - `img-src`: adicionar `https://www.facebook.com` (pixel de fallback via
    `<img>` no `<noscript>`)

`script-src` em produção já inclui `'unsafe-inline'` (`next.config.js`,
variável `scriptSrc`) — o snippet inline do `gtag`/`fbq` **não** precisa de
nonce adicional, só dos domínios acima.

**Critério de pronto:** GA4, Google tag e Meta Pixel carregam e disparam
`page_view` em `/`, `/comecar`, `/diagnostico`, `/demo`, `/blog`,
`/base-legal` (verificar no DevTools/Tag Assistant/Meta Pixel Helper); a CSP
em `/c/[slug]`, `/admin`, `/backoffice` e páginas de acompanhamento continua
sem nenhum domínio de tag liberado (verificar com `curl -I` que o header
volta estrito nessas rotas).

---

### d) Captura e persistência de atribuição (UTMs, gclid, fbclid)

**Prioridade:** P1
**Esforço:** médio.

**Por que trava a campanha:** confirmado no código — nenhum campo de origem
existe em nenhum modelo do `prisma/schema.prisma`, não existe tabela de
leads, e o único parâmetro de query tratado hoje em `/comecar` é `?faixa=` e
`?ciclo=` (`src/app/comecar/page.tsx` linhas 24–34). Sem capturar
`utm_source`, `utm_campaign`, `gclid`, `fbclid` etc., é impossível saber
depois qual campanha/anúncio/palavra-chave gerou qual cadastro — a otimização
de campanha fica cega, e não dá para calcular ROAS por campanha, só um
número agregado sem causa.

**Onde capturar:** na primeira visita a qualquer rota de aquisição, via o
mesmo `src/middleware.ts` que trata a CSP por rota (item c). Ler
`req.nextUrl.searchParams` por `utm_source`, `utm_medium`, `utm_campaign`,
`utm_term`, `utm_content`, `gclid`, `fbclid`; se algum estiver presente **e**
ainda não existir um cookie de atribuição, gravar um cookie novo. Fazer isso
no middleware (em vez de só client-side) captura a origem mesmo com JS
desabilitado/bloqueado e evita depender de o pixel carregar a tempo.

**Como persistir:** cookie first-party (ex. `fs_attr`), JSON com os campos
acima + `landingPath` (a rota de entrada) + `firstSeenAt`, `Max-Age=7776000`
(90 dias), `SameSite=Lax`, `Secure` em produção. **Primeiro toque, não
último:** só grava se o cookie ainda não existir — não sobrescrever a
atribuição original a cada nova visita.

**Como levar até o servidor:** no server action `submitSignup`
(`src/app/comecar/actions.ts`, linha 77 em diante), ler o cookie via
`cookies()` de `next/headers` no início da função e incluir os campos
capturados tanto no fluxo A (provisionamento direto, linhas 199–290) quanto
no fluxo B (criação do `PendingSignup`, linhas 292–329).

**Onde gravar no Prisma:** seguir o mesmo padrão já usado no schema para
dados de sinal capturados no cadastro e carregados até a empresa —
`cnpjPorte`/`cnpjCapitalSocial`/`cnpjSituacao` (campos `String?`/`Float?`
soltos em `PendingSignup` e em `Company`, não um modelo à parte). Recomendo
seguir essa mesma convenção em vez de criar um modelo `Attribution` separado
(evita join extra e é consistente com o resto do schema):

- Em `PendingSignup` (`prisma/schema.prisma`): adicionar `utmSource String?`,
  `utmMedium String?`, `utmCampaign String?`, `utmTerm String?`,
  `utmContent String?`, `gclid String?`, `fbclid String?`,
  `landingPath String?`.
- Os mesmos campos em `Company`.
- `src/lib/signup/provisioning.ts`: adicionar os mesmos campos opcionais a
  `ProvisionInput` (perto de `cnpjPorte`/`cnpjCapitalSocial`/`cnpjSituacao`,
  linhas 27–30) e passá-los para `prisma.company.create` dentro de
  `provisionCompany`.

**Lembrete de deploy:** o container aplica `prisma db push
--accept-data-loss` no start (regra do projeto). Campos novos `String?`
nullable são aditivos e seguros, mas **conferir o diff do schema antes do
deploy** de qualquer forma — é a regra do projeto, não uma opção.

**Critério de pronto:** um cadastro feito com `?utm_source=teste&gclid=abc`
na URL de entrada grava esses valores no `PendingSignup` (fluxo B) e, na
confirmação, eles aparecem na `Company` correspondente; cookie visível no
DevTools com os campos certos e validade de 90 dias.

---

### e) Double opt-in quebra a atribuição entre dispositivos

**Prioridade:** P1
**Esforço:** médio (depende do item d estar pronto antes).

**Por que trava a campanha:** este é o problema mais sutil e mais caro dos
três de P1. Em produção, o cadastro usa double opt-in
(`src/app/comecar/actions.ts`): o `PendingSignup` é criado no clique do
formulário (`submitSignup`, linha 292), mas a `Company` só nasce quando a
pessoa clica no link do e-mail (`confirmSignup`, linhas 361–515) — possivelmente
**em outro dispositivo** (ex.: clicou no anúncio e preencheu o formulário no
celular, mas abriu o e-mail de confirmação no notebook do trabalho, dias
depois). O cookie de atribuição (item d) foi gravado no navegador de quem
clicou no anúncio — se a atribuição só for lida no momento da confirmação
(que é quando a `Company`, a conversão que interessa, nasce de fato), o
cookie pode simplesmente não estar lá.

**Solução:** não depender do cookie estar presente no momento da
confirmação. Capturar a atribuição **uma única vez**, no `submitSignup`
(que roda no mesmo navegador/dispositivo que tem o cookie, porque é a
submissão do formulário) e gravá-la no `PendingSignup` (já especificado no
item d). Depois, em `confirmSignup` (`src/app/comecar/actions.ts`, ao redor
da linha 427, na chamada de `provisionCompany`), copiar os campos de
atribuição de `pending.*` para o `ProvisionInput` — a atribuição viaja pelo
banco de dados, não pelo cookie do segundo dispositivo. Isso já é o mesmo
padrão que o código usa hoje para levar `cnpjPorte`/`cnpjCapitalSocial`/
`cnpjSituacao` do pendente até a empresa (linhas 438–440) — só estender a
mesma cópia de campos.

**Disparo do evento de conversão server-side:** como a `Company` (a
conversão principal, ver item f) nasce dentro de `confirmSignup`, é ali —
logo depois que `provisionCompany` retorna com sucesso (linha ~427-445) — que
o evento de conversão deve ser disparado, **do servidor**, usando o
`gclid`/`fbclid` gravados no `PendingSignup` (Google Ads Enhanced
Conversions / API de conversões offline por `gclid`; Meta Conversions API
por `fbclid` ou pelo `fbp`/`fbc`). Isso resolve o mesmo problema de
dispositivo: o servidor manda o evento com o identificador certo
independentemente de em qual navegador a confirmação aconteceu, e também não
depende de o pixel client-side carregar/disparar a tempo (ad blockers,
navegador de e-mail sem JS, etc.).

**Onde implementar o disparo:** um módulo novo, ex.
`src/lib/conversion-tracking.ts`, com uma função tipo
`fireConversionEvent(...)`, chamada em `confirmSignup` logo após o
provisionamento, no mesmo estilo **best-effort** que `sendSignupAlertEmail`
já usa no arquivo (nunca deve quebrar a ativação — envolver em `try/catch`
como já é o padrão do arquivo para e-mails, ex. linhas 489–501).
**Escopo do que sai do servidor:** só metadados do cadastro da empresa
(UTMs, gclid/fbclid, nome/e-mail do admin se a plataforma exigir para
matching — nunca dado de denúncia, que é de outro domínio do produto e seria
uma linha vermelha completamente diferente).

**Critério de pronto:** um cadastro simulado com `gclid` de teste, confirmado
em uma sessão/dispositivo diferente do que originou o clique, ainda registra
o `gclid` correto na `Company` e dispara o evento de conversão server-side
com esse `gclid`.

---

### f) Eventos de conversão a definir e disparar

**Prioridade:** P1
**Esforço:** médio.

**Conversão PRINCIPAL (a única que deve orientar a otimização de lance das
campanhas):** **e-mail confirmado / `Company` criada**, disparada
server-side dentro de `confirmSignup` (item e). É o ponto em que existe uma
empresa de verdade, com admin validado por e-mail, em trial ativo.

**Por que otimizar por qualquer evento anterior a esse quebra a campanha:**
o algoritmo de lance das plataformas (Google/Meta) aprende o perfil de quem
"converte" a partir do evento escolhido como alvo e passa a mirar tráfego
parecido com esse perfil. Se o alvo for "cadastro enviado" (`PendingSignup`
criado em `submitSignup`), esse evento tem volume maior e inclui gente que
nunca confirma o e-mail — endereço digitado errado, curiosidade, bot que
passou do Turnstile, concorrente pesquisando preço. O CPA desse evento fica
artificialmente baixo, o algoritmo aprende a trazer mais desse público, e o
CPA do que **realmente** importa (uma empresa confirmada, pagante em
potencial) sobe — a campanha parece estar indo bem no painel e está, na
prática, comprando o público errado.

**Eventos secundários (client-side, nas rotas permitidas por
`docs/diretrizes-frontend.md`, disparados via `gtag()`/`fbq()` depois que o
item c estiver pronto):**

| Evento | Onde disparar | Momento exato |
|---|---|---|
| `inicio_cadastro` | `src/app/comecar/SignupForm.tsx` | Primeira interação com o formulário (ex.: `onFocus` do primeiro campo, `cnpj`) — não a visita à página, para não confundir com `page_view` |
| `cadastro_enviado` | `src/app/comecar/SignupForm.tsx`, bloco `state.ok && state.pending` (linhas 111–125) | `PendingSignup` criado com sucesso (fluxo B) |
| `diagnostico_concluido` | `src/app/diagnostico/Quiz.tsx`, dentro do `useEffect` quando `phase` vira `"done"` (linhas ~144–150, junto de `setVerdict`) | Quiz concluído — enviar `verdict.level` (`obrigada`/`recomendada`/`coberta`/`dispensada`) como parâmetro do evento, é um sinal forte de intenção |
| `clique_ver_planos` | CTAs que apontam para `/#precos` (ex. `src/components/PricingSection.tsx`, botões da landing) | Clique no CTA |
| `visita_demo` | `page_view` padrão de `/demo` (já coberto assim que GA4/Pixel estiverem instalados na rota — não precisa de evento customizado) | Carregamento de `/demo` |

**Critério de pronto:** cada evento da tabela aparece no painel de eventos
do GA4 (DebugView) e no Meta Pixel Helper no momento certo, com os parâmetros
certos; o evento server-side de e-mail confirmado aparece nas conversões
offline/importadas do Google Ads e nas Conversions API do Meta; a conversão
usada como alvo de otimização das campanhas (configurada na plataforma, fora
do código) é a de e-mail confirmado, não a de cadastro enviado.

---

## P2 — ganho relevante

### g) `sitemap.ts` e `robots.ts`

**Prioridade:** P2
**Esforço:** baixo.

**Por que importa:** confirmado — não existe `sitemap.ts` nem `robots.ts`
em `src/app`. Em produção `/sitemap.xml` dá 404 e o `robots.txt` servido é o
padrão da Cloudflare (não aponta para nenhum sitemap). Isso não bloqueia
campanha paga diretamente (paga não depende de indexação orgânica), mas é
ganho barato de tráfego orgânico complementar e também ajuda o crawler do
Google a entender a estrutura do site (o que indiretamente ajuda o Quality
Score/relevância no Google Ads, que também olha a página de destino).

**Especificação:**
- Criar `src/app/sitemap.ts`, exportando uma função default que devolve
  `MetadataRoute.Sitemap` com as rotas estáticas institucionais: `/`,
  `/comecar`, `/diagnostico`, `/demo`, `/base-legal`, `/blog`, `/termos`,
  `/privacidade`, `/reivindicar`, mais uma entrada por post — enumerar via
  `POSTS` de `src/app/blog/posts.ts` (linhas com `slug:`, ex.
  `canal-de-denuncias-obrigatorio-lei-14457-nr1`) gerando
  `/blog/[slug]` para cada um.
- Base da URL: usar `https://${BRAND.domain}` (`src/lib/brand.ts` linha 5,
  `"farolseguro.com.br"`) como prefixo — não hardcodar a string solta em
  outro lugar.
- Criar `src/app/robots.ts`, exportando `MetadataRoute.Robots` liberando as
  rotas institucionais e **desautorizando** `/admin`, `/backoffice`, `/api`
  (áreas privadas/técnicas sem valor de indexação), com `sitemap:
  https://farolseguro.com.br/sitemap.xml`.

**Alerta de precedência com a Cloudflare:** o domínio está atrás da
Cloudflare, e o achado confirmado é que hoje o `robots.txt` servido é o
**padrão da Cloudflare**, não o do app — o que sugere que existe alguma
configuração na borda (regra de página, Worker, redirecionamento, ou um
asset estático servido diretamente pela zona) interceptando `/robots.txt`
antes de chegar à origem. **Isso precisa ser checado e resolvido no
dashboard da Cloudflare, fora do código** — o `robots.ts` do Next só terá
efeito depois que a Cloudflare parar de responder por essa rota antes do
app. Quem tem acesso à conta Cloudflare (Lucas) precisa verificar Page
Rules / Workers Routes / Cloudflare Pages settings da zona `farolseguro.com.br`.

**Critério de pronto:** `https://farolseguro.com.br/sitemap.xml` retorna XML
válido com todas as rotas; `https://farolseguro.com.br/robots.txt` retorna o
conteúdo gerado pelo app (não o padrão da Cloudflare) e aponta para o
sitemap.

---

### h) Open Graph (`metadataBase`, `openGraph`/`twitter`, imagem OG)

**Prioridade:** P2
**Esforço:** médio.

**Por que importa:** confirmado — não existe Open Graph em lugar nenhum do
projeto, nem `metadataBase`. `src/app/layout.tsx` (linhas 26–30) só define
`title` e `description` no `metadata` raiz. Sem OG, um anúncio ou post
compartilhando o link (inclusive o preview que Meta/WhatsApp/LinkedIn geram
ao colar a URL de um anúncio ou ao compartilhar organicamente) mostra um
card genérico ou quebrado — pior taxa de clique em qualquer lugar onde o
link circula fora do anúncio pago em si (compartilhamento, grupos, etc.).

**Especificação:**
- `src/app/layout.tsx`: adicionar `metadataBase: new URL(\`https://${BRAND.domain}\`)`
  ao objeto `metadata` (perto da linha 26), mais um `openGraph`/`twitter`
  default (site-wide) com `siteName: BRAND.name`, `locale: "pt_BR"`, tipo
  `website`, e uma imagem OG padrão.
- Cada página institucional com seu próprio `export const metadata` (`/`,
  `src/app/comecar/page.tsx` linhas 10–14, `src/app/diagnostico/page.tsx`,
  `src/app/demo/page.tsx` linhas 6–10, `src/app/blog/page.tsx`,
  `src/app/base-legal/page.tsx`) ganha um override de `openGraph`/`twitter`
  com título/descrição específicos da página.

**Imagem OG — decisão de produto/design, não só de engenharia, mas aqui vão
as duas opções técnicas para avaliar:**
1. **Imagem estática em `public/`** (ex. `public/og-image.png`, um arquivo
   por página-chave se necessário) — esforço de uma peça de design feita uma
   vez, custo de execução zero em runtime. **Recomendação para a v1:** é o
   caminho mais simples e mais barato de manter, dado que o site não tem
   conteúdo altamente dinâmico (blog é uma lista curta e fixa em `posts.ts`).
2. **Geração dinâmica via `opengraph-image.tsx` por segmento de rota**, com
   `ImageResponse` de `next/og` — mais flexível (atualiza sozinha se o texto
   da página mudar), mas: o Satori (motor por trás do `ImageResponse`) não
   tem acesso direto às fontes carregadas por `next/font` no restante do
   app — é preciso buscar os bytes da fonte (Besley/Archivo,
   `src/app/layout.tsx` linhas 13–24) separadamente para desenhar o texto
   com a tipografia da marca, o que é trabalho extra e um ponto a mais de
   manutenção. Vale considerar como evolução futura se o número de páginas
   com OG específico crescer muito (ex. um post novo por semana no blog).

Cores da imagem: navy `#0a1b2c` + âmbar `#f6a821` (identidade já usada no
resto do produto).

**Critério de pronto:** colar a URL de `/`, `/comecar` e `/diagnostico` num
validador de OG (ex. o debugger de compartilhamento do Meta) mostra título,
descrição e imagem corretos, sem fallback genérico.

---

### i) Gateway de pagamento em sandbox

**Prioridade:** P2
**Esforço:** alto.

**Por que importa:** `src/lib/billing/assinatura.ts`, função `checkoutUrl` (linhas
198–203), sempre retorna `null`. O comentário acima da função (linhas
180–197) já documenta o ponto de integração pretendido e as regras de faixa/
ciclo. Hoje `src/app/admin/assinatura/page.tsx` (onde `checkoutUrl` é
consumida) cai sempre no CTA de contato por e-mail — não existe conversão
de trial para pagante self-service. Sem isso, mesmo uma campanha perfeita
gera só trials, nunca receita automatizada; o time comercial vira o único
caminho de fechamento, o que não escala com volume de mídia paga.

**O que fazer agora, mesmo sem o CNPJ:** o gateway pode ser implementado e
testado em **modo sandbox** — todos os provedores abaixo emitem chaves de
teste sem exigir CNPJ ativo, só a troca das chaves reais fica bloqueada até
o CNPJ existir (mesma dependência do item P0a).
1. Implementar `checkoutUrl(tier, cycle)` para chamar a API/SDK do provedor
   escolhido e criar uma sessão de checkout (ou Payment Link) para o valor de
   `tier.monthly` (mensal) ou `precoAnualDaFaixa(tier)` (anual, já existe em
   `src/lib/billing/assinatura.ts` linhas 174–176), devolvendo a URL.
2. Endpoint de webhook novo (ex. `src/app/api/webhooks/<provedor>/route.ts`)
   validando a assinatura do provedor e, na confirmação de pagamento,
   transicionando `Company.status` de `TRIAL` para `ACTIVE`, gravando
   `billingCycle`, `subscriptionStartedAt` e `subscriptionEndsAt` — reusar
   `fimDaVigencia()` (já existe, `src/lib/billing/assinatura.ts` linhas 150–159) para
   calcular o fim da vigência a partir do início e do ciclo.

> **DECIDIDO EM 01/08/2026: Asaas.** O Lucas escolheu o Asaas como gateway.
> A contabilidade e a emissão de nota ficam na **Contabilizei**, já
> contratada — as duas coisas convivem, não competem: o Asaas cobra, a
> Contabilizei contabiliza. A comparação abaixo fica como registro do
> raciocínio.
>
> O que a decisão torna obrigatório na implementação, e que é o ponto
> inteiro de ter escolhido um gateway com API: **o webhook de confirmação
> de pagamento precisa virar a transição `TRIAL → ACTIVE` automaticamente**.
> Sem isso, troca-se um trabalho manual (o `mailto:` de hoje) por outro
> (dar baixa à mão no backoffice) e a escolha perde o sentido.

**Comparação de gateways para SaaS B2B recorrente no Brasil** (avaliação
inicial — decisão final de negócio, considerando também taxas e suporte,
que estão fora do escopo técnico):

| Gateway | CNPJ obrigatório p/ receber | Assinatura recorrente | PIX | Boleto | NFS-e nativa |
|---|---|---|---|---|---|
| **Asaas** | Sim (conta real; sandbox não exige) | Sim, madura | Sim | Sim | **Sim** — diferencial |
| **Pagar.me** (Stone) | Sim (conta real; sandbox não exige) | Sim, madura | Sim | Sim | Não nativa (integra parceiro tipo eNotas/NFe.io) |
| **Mercado Pago** | Sim (conta real; sandbox não exige) | Existe (Preapproval API), menos madura para faturamento B2B | Sim | Limitado | Não |
| **Stripe** | Sim (conta real; sandbox não exige) | Excelente, referência global | Suporte BR mais recente/limitado | Suporte BR mais recente/limitado | Não (não é escopo de gateway global nenhum) |

Dado o peso de PIX + boleto + NFS-e para uma PME brasileira pagando por
canal de denúncias, **Asaas ou Pagar.me são os mais aderentes**; Asaas se
destaca especificamente pela emissão de nota fiscal nativa. Esta é uma
comparação de ponto de partida — a escolha final também depende de taxas e
condições comerciais, que não foram levantadas aqui.

**Bloqueio separado — NFS-e:** emissão de nota fiscal de serviço é
**requisito comercial**, não só técnico — uma PME dificilmente paga sem
nota. E emissão de NFS-e depende do cadastro municipal do CNPJ, ou seja,
**depende do mesmo CNPJ em constituição do item P0a** — mesmo com o gateway
pronto em sandbox, não dá para emitir nota real até o CNPJ existir e estar
registrado na prefeitura competente. Tratar como dois bloqueios
independentes: gateway (pode avançar em sandbox agora) e emissão fiscal
(só avança depois do CNPJ).

**Critério de pronto:** um checkout de teste (sandbox) completa o fluxo
ponta a ponta — clique em "assinar" gera URL de checkout, pagamento de teste
aprovado dispara o webhook, `Company.status` vira `ACTIVE` com as datas de
vigência corretas.

---

## P3 — otimização de conversão (hipóteses a testar, não recomendações fechadas)

### j) Double opt-in custa conversão paga — alternativas a avaliar

**Prioridade:** P3
**Esforço:** médio a alto, dependendo da alternativa escolhida.

Isto é uma **hipótese de teste com trade-off explícito de segurança**, não
uma recomendação de implementar. O double opt-in existe hoje como proteção
antifraude real — o produto já tem uma página `/reivindicar` (existe em
`src/app/reivindicar`) especificamente para lidar com o caso de alguém
cadastrar o CNPJ de outra empresa sem autorização, o que mostra que esse é
um risco considerado sério o suficiente para já ter um processo de correção
dedicado.

**Trade-off a apresentar ao Lucas antes de qualquer mudança:** enfraquecer o
double opt-in reduz a fricção que hoje impede/atrasa cadastros feitos com
CNPJ de terceiros — o mesmo problema que `/reivindicar` existe para
remediar depois do fato. Qualquer alternativa abaixo troca "menos fricção,
mais conversão paga" por "mais chance de precisar acionar o processo de
reivindicação". Vale notar uma dependência um tanto irônica: **para saber o
tamanho real da queda de conversão entre "cadastro enviado" e "e-mail
confirmado" hoje**, é preciso primeiro ter o item P1 (d, e, f) funcionando —
sem tracking, não existe number nenhum para decidir se vale a pena mexer
aqui.

**Alternativas a avaliar como teste (não como decisão fechada):**
1. **Acesso provisório antes da confirmação:** criar `Company`/`Channel` já
   no `submitSignup`, com um sub-estado tipo "pendente de verificação" —
   libera o admin explorar/configurar o painel imediatamente (captura a
   conversão no mesmo dispositivo/sessão do clique do anúncio), mas mantém o
   canal público (`/c/[slug]`) bloqueado para receber denúncias reais até a
   confirmação do e-mail. Reduz a janela de "lead pago perdido por não
   confirmar e-mail", mas aumenta a superfície de contas fantasmas no banco.
2. **Reduzir atrito do e-mail:** simplificar ainda mais o clique de
   confirmação (checar se `ConfirmPanel.tsx` já é de fato "um clique+senha" —
   parece ser, pela leitura de `actions.ts`) ou considerar um canal
   alternativo mais rápido que e-mail (SMS/WhatsApp) — isso depende de
   primeiro existir infraestrutura de telefone/WhatsApp no produto, que hoje
   não existe (achado confirmado nº 9).

**Critério de "pronto" aqui é diferente:** não é "implementado", é "medido" —
o objetivo de curto prazo é ter os números de queda de conversão (via item
P1) para decidir SE vale mexer, e só depois desenhar um teste A/B controlado
com uma das alternativas.

---

### k) `/diagnostico` — registrar conclusão do quiz de forma anônima e agregada

**Prioridade:** P3
**Esforço:** baixo (depende do item c estar pronto).

O quiz em `src/app/diagnostico/Quiz.tsx` é client-side por decisão de
privacidade deliberada — o comentário nas linhas 7–11 e o texto exibido ao
usuário (linha ~323, "Suas respostas não são enviadas nem armazenadas — a
análise acontece no seu navegador") são promessa explícita ao visitante.
**Esta proposta preserva essa decisão**: não envia nada para o backend do
FarolSeguro nem grava no Prisma. `docs/diretrizes-frontend.md` já
pré-aprovou tracking de marketing especificamente em `/diagnostico` — a
proposta é só usar essa liberação já existente.

**Especificação:** no mesmo `useEffect` que já calcula o veredito
(`Quiz.tsx`, linhas ~144–150, quando `phase` vira `"done"`), disparar um
evento `diagnostico_concluido` via `gtag()`/`fbq()` (já cobertos pelo item
c nesta rota) com um único parâmetro: `verdict_level` (`obrigada` /
`recomendada` / `coberta` / `dispensada` — o enum que já existe em
`Verdict["level"]`, linha 18). Nada de nome, e-mail, CNPJ ou headcount
declarado — o quiz nunca coletou esses dados e não deve passar a coletar
agora.

**Nuance a deixar clara, não para decidir aqui, só para não afirmar algo
impreciso depois:** isso é dado saindo do navegador para o Google/Meta (fora
do controle do FarolSeguro), mesmo não indo para o banco de dados do
produto. Tecnicamente cumpre a promessa "não enviamos/armazenamos" no
sentido do próprio backend do FarolSeguro, mas é preciso ter isso em mente
se algum dia for preciso explicar com precisão ao visitante o que "não
armazenamos" cobre.

**Critério de pronto:** completar o quiz em `/diagnostico` gera um evento
`diagnostico_concluido` visível no GA4 DebugView/Meta Pixel Helper, com o
`verdict_level` certo, para cada um dos quatro veredictos possíveis.

---

## Tabela-resumo (ordem de prioridade)

| # | Item | Prioridade | Esforço | Tipo de bloqueio |
|---|---|---|---|---|
| a | Placeholders jurídicos em `/termos` e `/privacidade` | P0 | Baixo (código) | **Decisão jurídica pendente** |
| b | E-mail de contato real + caixa `lgpd@` | P0 | Baixo | Operacional (infra de e-mail) |
| c | CSP por rota + GA4/Google tag/Meta Pixel nas rotas permitidas | P1 | Médio | Engenharia |
| d | Captura e persistência de atribuição (UTMs, gclid, fbclid) | P1 | Médio | Engenharia |
| e | Double opt-in quebra atribuição entre dispositivos | P1 | Médio | Engenharia (depende de d) |
| f | Definir e disparar eventos de conversão (primária + secundárias) | P1 | Médio | Engenharia (depende de c, e) |
| g | `sitemap.ts` e `robots.ts` + resolver precedência da Cloudflare | P2 | Baixo | Engenharia + config Cloudflare |
| h | Open Graph (`metadataBase`, tags, imagem) | P2 | Médio | Engenharia + design |
| i | Gateway de pagamento em sandbox (+ NFS-e como bloqueio à parte) | P2 | Alto | Engenharia (NFS-e depende do CNPJ) |
| j | Double opt-in — alternativas a testar | P3 | Médio/Alto | Hipótese a medir (depende de d/e/f) |
| k | `/diagnostico` — evento anônimo de conclusão | P3 | Baixo | Engenharia (depende de c) |
