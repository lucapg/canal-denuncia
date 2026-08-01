# Vídeos de campanha com IA — viabilidade, riscos e recomendação

Análise encomendada pelo Lucas em 01/08/2026: dá pra produzir os vídeos de
campanha do FarolSeguro com ferramentas de IA, e existe algum problema em
fazer isso? Este documento parte dos 15 roteiros de
`docs/trafego/meta-ads-criativos.md` (todos pensados originalmente para
gravação com celular, até 45s, verba de mídia confirmada de R$1.500-2.000/mês)
e avalia cada um contra: políticas das plataformas, regulação brasileira,
ferramentas disponíveis em 2026 e o risco de marca específico do FarolSeguro —
um produto que vende anonimato e sigilo como diferencial central, sem nenhum
cliente real ainda.

**Aviso metodológico:** onde não consegui confirmar uma política ou preço com
fonte primária, o texto diz explicitamente "não confirmado" em vez de estimar.
Preços de ferramentas de IA mudam com frequência — os valores abaixo são de
julho/agosto de 2026 e devem ser reconferidos antes de comprometer orçamento.

---

## 1. O que as plataformas exigem (pesquisado, não de memória)

### 1.1 Meta (Facebook/Instagram Ads)

A política **oficialmente confirmada e específica** que encontrei na fonte
primária (Transparency Center da Meta) é a de **Ads about Social Issues,
Elections or Politics (SIEP)**: para esses anúncios, é obrigatório declarar
quando o conteúdo é "uma imagem ou vídeo fotorrealista, ou áudio de som
realista, criado ou editado com ferramentas de IA generativa de terceiros" —
isso inclui mostrar uma pessoa real "dizendo ou fazendo algo que não disse ou
fez", ou uma pessoa/evento fictício "que não existe ou parece real mas não
aconteceu". Não declarar leva à rejeição do anúncio, e falha repetida pode
gerar penalidade contra o anunciante. **O FarolSeguro não faz anúncio de
política/eleição/questão social — essa regra específica não se aplica
diretamente**, mas ela mostra o critério que a Meta usa pra julgar "conteúdo
sintético enganoso": pessoa real fazendo algo que não fez, ou pessoa/evento
fictício com aparência real.

Separado disso, a partir de **1º de junho de 2026** a Meta passou a detectar
automaticamente conteúdo gerado por IA (via metadado C2PA/IPTC e marcadores
invisíveis de ferramentas como Meta AI, DALL-E, Midjourney, Stable Diffusion)
e aplica um rótulo "AI Info" visível no menu "Sobre este anúncio" — isso é
automático, o anunciante não precisa fazer nada, e não bloqueia a veiculação
do anúncio comercial comum. **Não confirmei, em fonte oficial da Meta, uma
obrigação geral de auto-declarar IA em todo anúncio comercial não-político**
— várias fontes secundárias (blogs de agência/SEO) afirmam isso como regra já
"madura e obrigatória" em 2026, mas não encontrei essa exigência na página
oficial de padrões de anúncio da Meta que consultei diretamente. Tratar como
**não confirmado com certeza** — o rótulo automático "AI Info" é real e
confirmado; a obrigação de declarar todo anúncio comercial com IA, não.

Fontes: [Transparency Center — SIEP Advertising](https://transparency.meta.com/policies/ad-standards/SIEP-advertising/SIEP/), [Transparency Center — Ad Standards (geral, sem seção de IA)](https://transparency.meta.com/policies/ad-standards/)

### 1.2 Google Ads / YouTube

Fonte primária consultada diretamente (Google Ads Help). A partir de
**julho de 2026**, o Google passou a permitir/exigir rótulo de conteúdo
criado ou editado com IA — mas a exigência regulatória específica está restrita a
**regiões com legislação de transparência de IA: União Europeia, Índia e
o estado de Nova York**. **O Brasil não está entre as jurisdições citadas
como obrigatórias nessa política.** Onde aplicável, o anunciante tem duas
formas de cumprir: adicionar rótulo de texto/visual diretamente na peça, ou
usar a configuração de rótulo de IA no Google Ads/Display & Video 360/
Campaign Manager 360. A própria página do Google avisa que usar essa
configuração "não garante conformidade com regulações específicas" — a
responsabilidade de checar a lei local é do anunciante. Fora dessas regiões
obrigatórias, a Google trata isso como boa prática, não como exigência.
Independente de região, a política de conteúdo enganoso do Google continua
proibindo anúncio enganoso, com ou sem IA.

Fonte: [Google Ads Help — Updates to AI labelling requirements (July 2026)](https://support.google.com/adspolicy/answer/17257106?hl=en-IE)

### 1.3 TikTok

Confirmado via newsroom oficial do TikTok: a política (parte do Community
Guidelines / política de mídia sintética) exige que "conteúdo completamente
gerado ou significativamente editado por IA", especialmente imagem, áudio ou
vídeo realista que possa enganar o espectador, seja rotulado. A
responsabilidade primária é de quem publica. Existe rótulo manual
"AI-generated" e detecção automática (em teste). Para anúncios
especificamente, fontes secundárias consistentes (não fonte oficial de
Ads Manager que eu tenha conseguido abrir diretamente) descrevem um toggle
"This ad contains AI-generated content" no Ads Manager e dizem que a
plataforma aplica penalidade/strike imediato — mais rígido que Meta/Google —
para conteúdo de IA não rotulado detectado depois. **Trate a parte de
"toggle no Ads Manager" e "strike imediato" como não confirmado por fonte
primária de anúncios**, mas a exigência de rotulagem de conteúdo sintético
realista em geral está confirmada pela newsroom do TikTok.

Fontes: [TikTok Newsroom — New labels for disclosing AI-generated content](https://newsroom.tiktok.com/en-us/new-labels-for-disclosing-ai-generated-content), [TikTok Ads Policy — Misleading and false content](https://ads.tiktok.com/help/article/tiktok-ads-policy-misleading-and-false-content)

### 1.4 Avatares de IA "dando depoimento" ou representando profissional

Nenhuma das três plataformas tem uma regra nomeada especificamente como
"avatar de IA fingindo ser profissional real" — o que existe é a regra mais
genérica de conteúdo enganoso (Meta, Google, TikTok proíbem todas anúncio
que engana o consumidor sobre a natureza do produto, preço ou quem está
falando) somada às regras de rotulagem de IA acima. Na prática, isso
significa: **um avatar de IA "dando depoimento" como se fosse um cliente
satisfeito, sem dizer que é IA e sem dizer que é encenação, é o cenário de
maior risco combinado** — risco de rejeição por política de IA não
declarada e risco de ser tratado como propaganda enganosa (ver seção 2).

---

## 2. Regulação brasileira

### 2.1 PL 2338/2023 (Marco Legal da IA)

**Não sancionado ainda.** Aprovado no Senado em dezembro/2024, tramitou na
Câmara ao longo de 2025, teve votação prevista para maio/2026 mas foi
adiada por divergência política. Em 01/08/2026 (hoje), o projeto ainda está
em tramitação na Câmara dos Deputados, sem sanção — portanto **não existe
hoje uma lei federal brasileira específica exigindo identificação de
publicidade gerada por IA**. O texto, quando/se aprovado, segue o modelo
europeu (classificação por risco, direitos de transparência/explicação/
contestação, multas de até R$50 milhões por infração) — mas isso é o texto
em tramitação, não lei vigente.

Fontes: [Wikipédia — PL 2338/2023](https://pt.wikipedia.org/wiki/Projeto_de_Lei_2338/2023), [Senado Federal — Matéria 157233](https://www25.senado.leg.br/web/atividade/materias/-/materia/157233), [Câmara — Comissão Especial IA](https://www2.camara.leg.br/atividade-legislativa/comissoes/comissoes-temporarias/especiais/57a-legislatura/comissao-especial-sobre-inteligencia-artificial-pl-2338-23)

### 2.2 CONAR

O CONAR atualizou, em **13/05/2026**, o Guia de Marketing e Publicidade por
Influenciadores Digitais, endereçando o uso de IA generativa em produção de
campanha. Dois pontos relevantes:

- O Código Brasileiro de Autorregulamentação Publicitária (CBAP) e o Guia
  **continuam valendo independente da tecnologia usada** — anunciante,
  agência e quem aparece no anúncio seguem responsáveis pelo resultado
  divulgado, IA não é escudo.
- O conceito de "influenciador" foi expandido para incluir **perfis
  virtuais de qualquer natureza** — ou seja, uma marca que contrata um
  avatar de IA pra divulgar produto está sujeita às mesmas regras de
  transparência que valem pra criador humano.
- **O CONAR não impõe, hoje, obrigação geral de informar que uma peça foi
  gerada/editada por IA** — recomenda a divulgação "quando relevante para o
  entendimento do consumidor sobre a natureza do conteúdo", o que é uma
  recomendação, não uma regra fechada com penalidade automática.

Isso significa: sem lei federal e sem regra fechada do CONAR, o piso legal
hoje no Brasil pra "preciso avisar que é IA" é baixo — mas o risco não
desaparece, ele só migra pra CDC (propaganda enganosa) e pra direito de
imagem, que já são vigentes e têm dentes.

Fontes: [Migalhas — Guia CONAR 2026](https://www.migalhas.com.br/depeso/456124/guia-conar-2026-o-que-todo-influenciador-precisa-saber-agora), [Meio & Mensagem — CONAR atualiza guia](https://www.meioemensagem.com.br/midia/conar-atualiza-guia-para-influenciadores-digitais)

### 2.3 CDC — propaganda enganosa e depoimento encenado

Aqui está o risco de verdade, e ele **já é lei vigente**, sem depender do
Marco da IA. Art. 37 do CDC: é enganosa qualquer publicidade, inteira ou
parcialmente falsa, ou que por omissão seja capaz de induzir o consumidor a
erro sobre a natureza do produto ou serviço — inclusive por comparação. A
responsabilidade é **objetiva** (independe de dolo ou culpa: basta provar a
publicidade enganosa e o nexo com o dano) e a lei prevê, além da via cível,
pena de detenção de três meses a um ano e multa para quem promove
publicidade que sabia ou deveria saber ser enganosa.

Isso não é uma regra sobre IA — é uma regra sobre **fazer parecer real o que
não é**. Um avatar de IA "encenando" um profissional de RH satisfeito, sem
identificação clara de que é encenação/IA, corre risco de ser lido como
depoimento real de cliente — o que seria falso, já que **o FarolSeguro não
tem nenhum cliente real ainda**. Isso já é coberto no roteiro original (os
vídeos 7, 11 e 14 já trazem `[ENCENADO/ILUSTRATIVO]` com aviso em tela) —
o ponto novo que a IA adiciona é: **um avatar sintético "encenando"
depoimento aumenta o risco, porque soma dois fatores de dissimulação (é
encenação E é sintético) em vez de um.**

Fontes: [Idec — o que fazer diante de propaganda enganosa](https://idec.org.br/consultas/dicas-e-direitos/saiba-o-que-fazer-diante-de-propagandas-enganosas), [Jusbrasil — Propaganda enganosa e CDC](https://www.jusbrasil.com.br/noticias/propaganda-enganosa-saiba-o-que-diz-o-codigo-de-defesa-do-consumidor/1213210785)

### 2.4 Direito de imagem em avatares de IA

Gerar uma "pessoa" sintética que se pareça com alguém real e identificável é
risco de direito de imagem (art. 5º, X, CF + art. 20, Código Civil),
independente de IA. Quanto às licenças comerciais dos bancos de avatar:

- **HeyGen** — para criar um avatar personalizado a partir da própria
  imagem, exige gravação de consentimento seguindo roteiro específico da
  plataforma (webcam ligada, no mesmo computador). Para os avatares de
  banco (biblioteca pronta, 1.100+ modelos), a licença comercial de uso do
  avatar já é da própria HeyGen — ela contratou e licenciou os atores que
  compõem a biblioteca, então usar um avatar pronto do catálogo pra
  anúncio comercial é coberto pelos termos de serviço da assinatura paga.
  **Não confirmei o texto exato dos termos de licença comercial** além
  dessa descrição geral — vale checar o Termo de Serviço vigente antes de
  publicar em escala.
- **Synthesia** — mesma lógica: avatares de estoque (stock avatars) vêm
  com licença de uso comercial embutida no plano pago; avatar personalizado
  exige consentimento gravado do ator real.
- Em ambos os casos, o risco de direito de imagem que sobra pro FarolSeguro
  não é o do ator que virou avatar (esse já está contratualmente resolvido
  pela plataforma) — é o risco de o avatar, mesmo de estoque, parecer
  reconhecível como pessoa real específica do mercado de compliance/RH
  brasileiro (ex.: parecido demais com alguém conhecido) ou de o script
  colocado na boca do avatar ser lido como depoimento de pessoa real.

Fontes: [HeyGen FAQ](https://www.heygen.com/pt-br/faq), [HeyGen — Custom Avatar Training e Commercial Rights](https://flowith.io/blog/heygen-faq-custom-avatar-api-limits-commercial-rights/)

---

## 3. Ferramentas disponíveis em 2026: preço e qualidade em pt-BR

Valores em USD (forma de cobrança padrão dessas ferramentas); conversão em
BRL é referência aproximada (câmbio ~R$5,40/USD, ago/2026 — confirmar valor
do dia antes de comprometer orçamento).

### 3.1 Geração de vídeo a partir de texto (Sora, Runway, Kling, Veo, Pika)

| Ferramenta | Preço | Nota |
|---|---|---|
| Kling AI | Standard ~US$10/mês (~R$54); cobrança por segundo ~US$0,07/s fora do plano | Tier gratuito generoso (66 créditos/dia). O mais barato do grupo. |
| Pika | A partir de US$8/mês; Pro US$35/mês (~R$43-189) | |
| Runway | Standard ~US$12/mês; Gen-4.5 cobra ~25 créditos/segundo à parte | Caro por segundo de saída de qualidade. |
| Sora 2 (OpenAI) | US$0,10/s em 720p (padrão); incluso parcialmente no ChatGPT Plus US$20/mês | **API do Sora 2 tem sunset anunciado para 24/09/2026** — não investir em fluxo dependente dela agora. |
| Veo 3 / 3.1 (Google) | US$0,05-0,75/s dependendo da versão; via assinatura, Google AI Ultra US$200-250/mês pra acesso pleno | Assinatura cara demais pro orçamento do FarolSeguro; uso avulso por segundo é mais viável, mas ainda caro em escala. |

**Para B2B sério, com cara de "produto de compliance", nenhuma dessas
ferramentas serve para gerar a "cena" inteira de um vídeo com pessoa falando
— o resultado ainda tem tique de IA (movimento de mão estranho, textura de
pele lisa demais, cenário genérico) reconhecível por quem presta atenção.**
Elas são mais úteis pra **b-roll abstrato** (ex.: textura de "feixe de luz",
fundo atmosférico pro navy do produto) do que pra simular pessoa real
falando — que é o que a maioria dos 15 roteiros pede.

### 3.2 Avatares falantes / porta-voz (HeyGen, Synthesia, D-ID)

| Ferramenta | Preço | Qualidade em pt-BR |
|---|---|---|
| HeyGen | Free (limitado); Creator US$29/mês (~10min Avatar IV); Pro US$49/mês; Business US$149/mês | **Melhor do grupo em pt-BR** — treinado com mais dado de português, lip-sync considerado forte, sotaque brasileiro reconhecido nas fontes consultadas. Ainda assim, expressão facial "levemente artificial" é mencionada como limitação em algumas situações. |
| Synthesia | Free (10min); Starter US$29/mês (10min); Creator US$89/mês (30min + 5 avatares pessoais) | Qualidade geral forte, mas as fontes consultadas colocam a HeyGen na frente especificamente em português. |
| D-ID | Não confirmei preço 2026 atualizado nesta pesquisa | Historicamente mais voltado a caso de uso simples (foto + fala) que porta-voz robusto; **não confirmado** pra avaliação de qualidade em pt-BR atual. |

### 3.3 Voz sintética / narração (ElevenLabs)

Free (10 mil caracteres/mês, ~10min de fala); Starter US$5/mês (30 mil
caracteres, já libera uso comercial); Creator US$22/mês (100 mil
caracteres); Pro ~US$99/mês. Modelo Multilingual v2 tem voz nativa em
português brasileiro com qualidade descrita como "excelente" nas fontes
consultadas, incluindo clonagem de voz em pt-BR. **Esse é o item de menor
risco e melhor custo-benefício de toda a lista** — narração em off (sem
rosto) não carrega o mesmo risco de "pessoa falsa fingindo ser real" que um
avatar carrega.

### 3.4 Edição automatizada e legendas (CapCut, Descript, Opus Clip)

CapCut é gratuito e já cobre legenda automática e templates — ferramenta
madura, amplamente usada em UGC de celular, sem custo adicional. Descript
Hobbyist a partir de US$24/mês (edição por texto, mais robusto). Opus Clip
Starter US$15/mês / Pro US$29/mês (foco em recortar vídeo longo em clipes
curtos — não é o caso de uso do FarolSeguro, que já produz vídeos curtos
diretamente). **Para este projeto, CapCut sozinho já resolve legenda e corte
— não há motivo pra pagar Descript ou Opus Clip com este volume e este
orçamento.**

### 3.5 Motion graphics e vídeo com texto animado (sem pessoa)

Não depende de ferramenta de "IA generativa" propriamente — é motion graphics
tradicional (Canva Pro ~US$12,99/mês, CapCut, ou After Effects/templates).
Essa categoria é a que **menos risco carrega de todo o documento**: não há
pessoa sintética, não há questão de rotulagem de IA de imagem/vídeo (a
menos que a narração seja voz sintética, aí vale a nota da seção 1), e o
resultado combina bem com a identidade visual do FarolSeguro (navy + âmbar,
tipografia Besley/Archivo, "aviso oficial") sem risco de "cara de IA
genérica" — na verdade é o oposto: texto/número grande sobre fundo sólido é
uma estética que a IA generativa tende a não conseguir replicar bem, então
fazer à mão (Canva/CapCut) sai mais barato e com resultado melhor.

---

## 4. Classificação dos 15 roteiros

### (a) Pode ser feito com IA sem risco relevante, com boa qualidade

**Vídeo 4 (Prova/número), Vídeo 6 (Medo de fiscalização), Vídeo 15
(Checklist de fiscalização)** — os três já são "texto sobre fundo, sem
rosto" no roteiro original. Não precisam de nenhuma ferramenta de "IA
generativa de vídeo" — motion graphics tradicional (Canva/CapCut) entrega
melhor resultado, mais barato, e mais alinhado à identidade visual do que
qualquer gerador de vídeo por IA hoje. Se quiser narração, ElevenLabs em
pt-BR é uma opção de baixo risco — só lembrar do rótulo de IA se for
publicar em jurisdição que exige (Meta detecta automaticamente e rotula;
Brasil não tem exigência legal hoje).

**Vídeo 2 (Curiosidade) e Vídeo 9 (Demonstração de produto)** — ambos são
"tela gravada" (screen recording). A tela **tem que ser real** (print real
da home do FarolSeguro no vídeo 2, produto real de verdade no vídeo 9) —
isso nunca deve ser gerado por IA, seria simplesmente falso. Mas a
narração em off pode ser voz sintética (ElevenLabs) sem problema, porque
não finge ser uma pessoa específica testemunhando algo — é narração
funcional, como locução institucional.

**Vídeo 13 (2 minutos x 17 campos)** — mesma lógica: comparação de tela
real (formulário do FarolSeguro) contra recriação genérica de formulário
longo (que já é uma "recriação genérica, sem nome de concorrente real",
segundo o próprio roteiro — pode ser motion graphics/mockup, não precisa
ser vídeo de IA "realista").

### (b) Pode ser feito com IA, mas com ressalva

**Vídeo 1 (Dor direta), Vídeo 3 (Quebra de crença), Vídeo 8 ("Seu
concorrente já tem"), Vídeo 10 (Anonimato verificável)** — os quatro são
"pessoa falando direto pra câmera" em tom de **porta-voz/explicador**, não
de testemunho pessoal em primeira pessoa sobre uma experiência vivida (isso
os diferencia dos vídeos do grupo c). Um avatar HeyGen com disclosure
explícito ("vídeo com porta-voz digital" em texto na tela, além do rótulo
automático da plataforma) é tecnicamente viável e a qualidade em pt-BR hoje
é a melhor do mercado avaliado. **A ressalva é dupla:**

1. **Ressalva de conversão:** o hook desses vídeos depende de parecer
   genuíno e direto — "pessoa olhando pra câmera, sem sorrir, tom de quem
   vai avisar algo sério" (vídeo 1) é uma direção de atuação que avatar de
   IA ainda entrega de forma perceptivelmente mais rígida que um ator
   humano real com celular. Isso pode reduzir a taxa de parada de scroll
   (o hook é a variável de maior impacto no CTR, conforme o próprio plano
   de tráfego) — trocar autenticidade por economia de tempo de gravação
   pode custar caro justamente onde mais importa.
2. **Ressalva de coerência de marca** (ver seção 4.1 abaixo) — ainda que
   estes quatro não sejam depoimento pessoal, colocar uma "pessoa" sintética
   fingindo se dirigir diretamente ao espectador, num produto que vende
   "confiamos tão pouco em dado que nem coletamos IP" como diferencial,
   é uma tensão que vale ponderar mesmo com disclosure.

**Recomendação prática para o grupo (b):** testar 1-2 desses como piloto
com avatar de IA e comparar CTR/CPC contra a versão gravada com celular
(se/quando houver capacidade de gravar) — decisão por dado, não por
suposição, seguindo a própria regra do plano de tráfego de testar antes de
concluir.

### (c) Não deve ser feito com IA

**Vídeo 5 (Comparação de preço — celular mostrando a própria tela),
Vídeo 12 (Onboarding com cronômetro real)** — o roteiro dos dois **é, ele
mesmo, uma alegação de prova real em tempo real**: "isso aqui é ilegal? Não,
é só um site" mostrando a tela de verdade; "vou cronometrar quanto tempo
leva... gravação contínua, sem corte, pra provar o tempo". Substituir isso
por IA não seria só arriscado — seria **fabricar a prova que o vídeo alega
estar mostrando ao vivo**. Isso é o tipo de conteúdo sintético que mais se
aproxima de propaganda enganosa por natureza (art. 37 CDC): a alegação
central da peça é "isto é real e não editado", e usar IA contradiz
literalmente essa alegação.

**Vídeo 7 (Medo de processo trabalhista), Vídeo 11 (O investigado que via a
própria denúncia), Vídeo 14 (Depoimento encenado — persona RH)** — os três
já carregam a tag `[ENCENADO/ILUSTRATIVO]` no roteiro original,
reconhecendo que já são dramatização. São narrativas em **primeira pessoa**,
contando uma experiência ("ninguém me ensinou isso na faculdade", "imagina
denunciar seu chefe e descobrir que era ele quem lia"). Empilhar avatar
sintético em cima de encenação já disclosurada soma dois fatores de
dissimulação em vez de resolver um: a pessoa não existe (é sintética) *e*
não passou pela experiência (é roteiro). Mesmo com aviso em tela, o
resultado se aproxima perigosamente do "depoimento fabricado" que o CDC
trata como responsabilidade objetiva — e o vídeo 14 em particular, descrito
no próprio roteiro como "tom de conversa espontânea, sem roteiro decorado
aparente", é desenhado *para parecer genuíno*, que é exatamente o oposto do
que um avatar de IA entrega quando alguém presta atenção.

### 4.1 A pergunta de coerência de marca — resposta franca

O Lucas pediu uma resposta franca sobre isso, então vai direto: **existe uma
tensão real entre "vendemos anonimato e sigilo, IA roda local, nada sai pra
serviço externo" e "usamos avatar de IA de terceiro (HeyGen/Synthesia, que
processam na nuvem deles) fingindo ser uma pessoa real dando opinião"**. Não
é uma contradição técnica — o avatar de IA no anúncio não tem nada a ver com
o Ollama local que processa denúncia — mas é uma contradição de **percepção**,
que é o que importa em marca. Um comprador de compliance que perceber "essa
empresa de anonimato usou um avatar falso pra parecer confiável" tem material
pronto pra desconfiar de tudo o resto da promessa. É o tipo de detalhe que,
sozinho, não derruba a venda, mas que soma contra exatamente o ativo mais
caro que o FarolSeguro tem: confiança.

**A linha que eu traçaria:** avatar de IA como **porta-voz institucional
explicando um fato** (grupo b) é uma zona cinzenta administrável com
disclosure. Avatar de IA **encenando um cliente satisfeito ou uma vítima de
situação real** (grupo c) não é administrável — cruza de "ferramenta de
produção barata" pra "fabricação de prova social que não existe", e isso é
proibido por definição neste projeto (o próprio `meta-ads-criativos.md` já
proíbe depoimento de cliente real porque não existe cliente real ainda —
usar avatar de IA pra simular um "seria driblar essa proibição pela porta
dos fundos, trocando um problema por outro").

---

## 5. Caminho prático com R$1.500-2.000/mês

### 5.1 Comparação honesta: celular ou IA?

**Pra este orçamento e este estágio (zero cliente, ticket de entrada
R$49/mês), gravar com celular sai mais barato E melhor** na maioria dos
roteiros, por três motivos:

1. **Custo real da IA não é zero.** Um plano HeyGen Pro (US$49/mês, ~R$265)
   já consome 13-26% do orçamento de mídia inteiro, produzindo poucos
   minutos de vídeo por mês, disponível só pros 4 roteiros do grupo (b) —
   os outros 11 roteiros continuam precisando ou de gravação real, ou de
   motion graphics que não custa nada de assinatura de "IA generativa".
2. **A ferramenta mais cara não é a que faz o vídeo inteiro — é uma pessoa
   gravando com o próprio celular, que custa zero em assinatura.** O
   documento de Meta Ads já foi desenhado pra isso (todo roteiro é
   "executável com um celular, sem produtora"). Trocar isso por avatar de
   IA é pagar por algo que já era grátis, pra entregar um resultado
   plausivelmente pior em autenticidade — que é justamente a variável que
   mais importa em tráfego frio (ver seção 4 do `meta-ads-criativos.md`:
   "não faça seu anúncio parecer anúncio").
3. **O maior gargalo de custo do plano de mídia nunca foi produção — foi
   volume de teste.** O próprio plano pede 4-6 criativos por conjunto,
   com troca frequente por fadiga. Isso se resolve com **variações de
   hook sobre o mesmo corpo** (regra da seção "criativo" do papel do
   gestor de tráfego), não com produção mais cara por peça.

### 5.2 Onde a IA realmente ajuda, com este orçamento

- **ElevenLabs** (Starter, US$5/mês ≈ R$27) para narração em off nos
  roteiros sem rosto (2, 4, 6, 9, 13, 15) — baixo custo, baixo risco, sobe
  a produção de "texto sobre fundo" com uma voz mais profissional do que
  TTS nativo do CapCut.
- **CapCut** (grátis) para legenda automática, corte e templates em todos
  os 15 vídeos — isso é produção, não é o "problema com IA" que o Lucas
  perguntou, é ferramenta de edição que qualquer criador usa hoje.
- **Motion graphics** (Canva Pro, ~US$13/mês ≈ R$70, ou só CapCut/templates
  gratuitos) para os 3 vídeos totalmente sem rosto (4, 6, 15) e pros
  estáticos da seção 4 do `meta-ads-criativos.md`.
- **HeyGen** só entra se o piloto do grupo (b) mostrar CTR competitivo
  contra a versão gravada — não como decisão de dia 1.

### 5.3 Orçamento de ferramentas sugerido pro primeiro mês

| Item | Custo/mês | Uso |
|---|---|---|
| ElevenLabs Starter | ~R$27 | Narração pt-BR nos vídeos sem rosto |
| CapCut | R$0 | Legenda, corte, templates — todos os vídeos |
| Canva Pro (opcional) | ~R$70 | Motion graphics e estáticos |
| **Total** | **~R$100/mês** | **~5-6% da verba de mídia** |

Isso deixa ~94-95% da verba (R$1.400-1.900) inteira pra veiculação, que é
onde o dinheiro realmente precisa estar nesta fase (alimentar o algoritmo
com dado de conversão, conforme a regra de orçamento inicial 2x o ticket).
**Não recomendo comprometer HeyGen/Synthesia (US$29-49/mês) neste primeiro
mês** — isso tiraria 15-20% do orçamento de mídia pra resolver um problema
(produção) que o celular já resolve de graça pra 11 dos 15 roteiros.

### 5.4 O que fazer no primeiro mês, concretamente

1. Gravar com celular os 15 roteiros do plano original, priorizando os
   grupos (a) que já não precisam de IA nenhuma pra ficarem bons (motion
   graphics resolve o resto).
2. Usar ElevenLabs + CapCut pra elevar a produção dos vídeos sem rosto —
   custo quase zero, sem risco de rotulagem ou de coerência de marca.
3. Deixar avatar de IA (HeyGen) como experimento controlado de mês 2 em
   diante, só nos 4 roteiros do grupo (b), testado contra a versão humana
   — nunca nos roteiros do grupo (c), independente de resultado do teste.

---

## RESPOSTA DIRETA À PERGUNTA

Sim, dá pra criar parte desses vídeos com IA, mas tem problema real em duas
frentes. Primeiro, produção: hoje as ferramentas de vídeo por IA (Sora,
Veo, Runway, Kling) ainda entregam pessoa/cena com "cara de IA" perceptível
— não servem pra simular gente falando de forma convincente; onde ajudam de
verdade é narração (ElevenLabs, ótimo em pt-BR e barato) e motion graphics
sem rosto (grátis, com CapCut/Canva). Segundo, e mais importante: nos
roteiros que já são depoimento encenado (7, 11, 14) ou que alegam prova em
tempo real (5, 12), usar IA soma um problema a um risco que o próprio plano
de tráfego já geria com cuidado (não há cliente real, tudo precisa estar
sinalizado como encenação) — trocar "encenação disclosurada" por "avatar
sintético disclosurado" não reduz risco, aumenta, porque fica mais fácil
de ler como propaganda enganosa (CDC art. 37, responsabilidade objetiva) e
colide de frente com a promessa central de anonimato/sigilo do produto.
Nenhuma lei brasileira obriga rotular IA em publicidade hoje (Marco da IA
não sancionado; CONAR só recomenda), mas isso não é o que protege o
FarolSeguro — é a marca que se protege sozinha evitando fabricar prova
social que não existe. Recomendação: celular + motion graphics + narração
sintética barata resolve os 15 roteiros por ~R$100/mês em ferramentas,
deixando quase toda a verba de R$1.500-2.000 em veiculação — que é onde
ela precisa estar agora.
