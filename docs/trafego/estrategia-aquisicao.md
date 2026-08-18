# Estratégia de Aquisição — FarolSeguro

Documento-mestre de aquisição paga e orgânica do FarolSeguro
(farolseguro.com.br). Amarra as decisões de canal, oferta, funil e
orçamento. Os planos operacionais e táticos vivem em documentos próprios,
referenciados e não repetidos aqui:

- **`docs/trafego/google-ads-search.md`** — estrutura de conta, palavras-chave,
  negativas, anúncios prontos, extensões, lances, estimativas de CPC/CPA e
  regras de otimização do canal Google Search.
- **`docs/trafego/meta-ads-criativos.md`** — públicos, estrutura de campanha,
  15 roteiros de vídeo, 8 estáticos, copy por ângulo, matriz de testes e
  regras de fadiga de criativo do canal Meta.
- **`docs/trafego/destravamentos-tecnicos.md`** *(em elaboração paralela)* —
  especificação técnica dos itens que a Fase 0 deste documento exige:
  tracking, UTM/gclid através do double opt-in, sitemap, Open Graph,
  conteúdo real em `/termos` e `/privacidade`, sandbox de gateway. Este
  documento aponta o que precisa existir e por quê; o outro define como
  implementar.

---

## 1. Tese de aquisição (por que Google → Meta → LinkedIn, nessa ordem)

Mercado pesa mais que oferta, que pesa mais que criativo — e aqui o mercado
já está dado: a fiscalização punitiva da NR-1 sobre riscos psicossociais
começou em 26/05/2026, a Lei 14.457/2022 art. 23 obriga canal com anonimato
garantido para empresas com CIPA desde 2023, e o prazo **já venceu**. Isso é
raro em aquisição B2B: demanda datada, legalmente obrigatória e sem
alternativa gratuita equivalente. Google Search captura quem **já sabe que
tem o problema e está buscando a solução agora** — é o canal de menor custo
de aquisição possível justamente porque a intenção já existe, sem precisar
ser criada. É o único canal onde a urgência do prazo vencido converte sem
precisar de storytelling. Meta entra em segundo porque a mesma demanda
existe em quem ainda não pesquisou — RH e SESMT que sabem da obrigação mas
não sentaram para procurar —, só que ali a demanda é latente e precisa de
criativo para ser despertada, o que custa mais caro por lead até a oferta e
a prova social amadurecerem (seção 3). LinkedIn fica para a Fase 3
(seção 6) porque o CPC estimado no Brasil (R$15-40) contra o do Google
Search (R$5-12, também estimativa) torna o CPA inviável para um ticket de
entrada de R$99 — a mesma demanda latente do Meta, só que mais cara, sem
ganho de qualidade proporcional nas faixas baixas.

---

## 2. ICP e personas

| Perfil | Descrição | Papel no funil |
|---|---|---|
| **ICP primário** | PME brasileira de 20 a 199 colaboradores CLT (porte em que a CIPA costuma ser exigida — o cálculo depende do grau de risco e do estabelecimento, e é sinal de qualificação, não conclusão), mão de obra intensiva: indústria, logística/transporte, varejo multi-loja, facilities/limpeza, call center, saúde, construção, agroindústria. Sem área de compliance própria. | Alvo de 100% da verba paga inicial |
| **Persona A — RH/DP** | Analista a gerente de RH/DP. "Vão me cobrar isso e eu não tenho." É quem pesquisa ativamente — maior propensão a clicar em Google Search. | Alta intenção, decisor influenciador |
| **Persona B — SESMT / Eng. Segurança do Trabalho** | Dono técnico da NR-1, cobrado diretamente no PGR. Entende a exigência com precisão técnica — sensível a overclaim (seção 9). | Alta intenção, decisor técnico |
| **Persona C — Sócio/Diretor de PME** | Decisor final. Compra por medo de multa e por simplicidade de implantação. Menos tempo de pesquisa, mais sensível a prova e preço. | Decisor financeiro, fecha ou trava |
| **ICP secundário** | Empresa em licitação ou cadeia de fornecedor (Lei 14.133/2021), compra por exigência de terceiro, não por convicção própria. | Volume menor, ciclo mais curto quando ativo (edital com prazo) |
| **Canal de parceria (não é tráfego frio)** | Contador, consultoria de SST, advogado trabalhista — cada um atende dezenas de PMEs do ICP primário. | Fase 3, ver seção 8 |
| **ANTI-ICP — destaque** | Trabalhador vítima buscando onde denunciar o próprio empregador. Também: MEI e empresa sem empregados. | **Excluir ativamente, nunca ir atrás** |

**Por que o anti-ICP é o maior risco de queima de verba:** o volume de busca
e de tráfego social em torno de "onde denunciar assédio no trabalho" é
provavelmente maior do que o volume do ICP real — e a conversão desse
público é zero, porque o FarolSeguro vende o canal **para a empresa
implantar**, não um lugar para a vítima denunciar diretamente. Um anúncio ou
grupo de palavras-chave mal segmentado que capture esse público infla CTR e
CPM de forma enganosa (parece estar funcionando) enquanto queima o
orçamento inteiro em gente que nunca vai virar assinatura. A lista de
negativas do Google Ads (`google-ads-search.md`, seção 3.1) já marca esse
público como "CRÍTICO — maior risco de queima de verba"; no Meta, a mesma
lógica se traduz em exclusão de interesses e cuidado redobrado com o hook
de dor (`meta-ads-criativos.md`) para não soar como um canal de denúncia
público em vez de um produto B2B.

---

## 3. Análise da oferta

Equação de valor: **Valor = (Resultado Desejado × Probabilidade de
Funcionar) ÷ (Tempo até Resultado × Esforço)**. Avaliação da oferta atual
nos quatro termos:

### Resultado desejado — MÉDIO-FORTE
O produto já vende a transformação certa quando bem posicionado: não é
"canal de denúncias com chat", é "para de estar exposto à fiscalização da
NR-1 e ao passivo trabalhista de não ter isso". O risco é o funil de
aquisição descrever feature (protocolo, IA local, AES-256) antes da dor
(multa, processo, prazo vencido). Isso é tratado no nível de mensagem em
`meta-ads-criativos.md` (seção 1.2, nível de consciência) e não é repetido
aqui — o ponto de amarração é: a oferta em si precisa nomear o resultado
("pare de estar em falta com a NR-1") no lugar onde a pessoa decide
(`/comecar`, `/precos`), não só no anúncio.

### Probabilidade de funcionar — FRACO (maior furo da oferta hoje)
Zero clientes reais no banco significa zero prova social. Nenhum caso de
uso, nenhum depoimento, nenhum "empresas como a sua já usam". Para um
produto que vende confiança e sigilo, essa ausência pesa mais do que em
outras categorias — o comprador está avaliando exatamente a pergunta "esse
canal é confiável?" e não há nenhum sinal externo respondendo isso. Único
fato duro disponível hoje é comparativo, não social: e-Ética cotou R$650/mês
para uma empresa de 23 colaboradores (registrado em
`docs/analise-concorrencia.md`, seção 2.7) contra os R$99/mês da faixa
equivalente do FarolSeguro. Isso é prova de preço, não prova de confiança —
os dois precisam coexistir e hoje só o primeiro existe.

**Propostas concretas para preencher o furo, em ordem de esforço:**
1. **Transparência de preço como prova de idoneidade**, já disponível e
   sub-explorada: nenhum concorrente listado (Contato Seguro, clickCompliance,
   SafeSpace, e-Ética, Aliant, Ouvidor Digital, Compliasset) publica preço.
   "Somos os únicos que mostram o preço na frente" é, em si, um argumento de
   confiança ("não temos nada a esconder") que hoje aparece como
   diferencial de produto mas pode ser reforçado como sinal de idoneidade.
2. **Prova técnica no lugar de prova social**, enquanto não há clientes:
   demonstração real do produto (vídeo do fluxo, relato em menos de 2
   minutos ao vivo), explicação verificável do anonimato (não é promessa,
   é ausência de coleta de IP/navegador/localização — algo auditável),
   comparação de campos com concorrentes (2 min x ~17 campos).
3. **Primeiro cliente como prioridade de produto, não só de marketing**:
   qualquer negociação para conseguir 1-3 clientes reais (mesmo com
   desconto ou grátis por período estendido, fora do fluxo de tráfego pago)
   destrava depoimento, case e prova social de verdade — isso vale mais
   para a Fase 1-2 do que qualquer ajuste de criativo.
4. **Garantia**: hoje não existe nenhuma além do trial. Uma garantia
   explícita ("se não ativar em X dias, devolvemos/estendemos") reduz risco
   percebido sem depender de prova social externa.

### Tempo até resultado — FORTE em intenção, FRACO em execução
"Ativação em minutos" e "relato em menos de 2 minutos" são reais e fortes
— comunicam velocidade melhor que qualquer concorrente. Mas o tempo até
resultado **percebido pelo comprador** não é a ativação técnica, é "quando
minha empresa está em conformidade e eu paro de me preocupar com a
fiscalização" — e aí a oferta hoje não faz nada para acelerar isso: não há
onboarding assistido, checklist de comunicação interna, nem modelo de
divulgação do canal para os funcionários. Ativar o produto tecnicamente não
é o mesmo que a empresa estar operacionalmente pronta para dizer "temos um
canal".

**Proposta:** empacotar um **kit de ativação pronto** (comunicado interno
para funcionários, cartaz/material de divulgação do canal, checklist de "o
que fazer nos primeiros 7 dias") entregue automaticamente no cadastro. Isso
é barato de produzir uma vez e reduz o tempo até o resultado percebido sem
tocar em preço.

### Esforço — MÉDIO, com dois atritos concretos
Cadastro em `/comecar` já exige CNPJ validado na Receita + razão social +
nome + e-mail + telefone + faixa + aceite de termo + Turnstile — mais
esforço do que o "30 dias grátis" sugere. Some a isso o double opt-in: o
cadastro **não fecha na sessão do clique pago**, exige abrir e-mail e clicar
em confirmação — esforço adicional real, fora do controle do anúncio, e
que já é tratado como vazamento de funil (seção 4).

**Proposta:** não é possível remover a validação de CNPJ (é o que garante
que não é o anti-ICP se cadastrando), mas o esforço pode cair reduzindo
etapas percebidas: pré-preencher o máximo possível a partir do CNPJ (razão
social e faixa já vêm da Receita, conforme o fluxo existente), e comunicar
o double opt-in de forma proativa ("falta um clique no seu e-mail para
ativar") em vez de deixá-lo como surpresa depois do formulário.

### Por que "30 dias grátis sem cartão" não é uma oferta
Trial é a ausência de risco financeiro no primeiro passo — todo concorrente
sério do mercado SaaS já oferece algo equivalente, então não diferencia
nada, só remove uma objeção óbvia. Não move nenhum dos quatro termos da
equação: não aumenta o resultado desejado, não aumenta a probabilidade de
funcionar (não é prova, é ausência de compromisso), não acelera o tempo até
o resultado real (ativar não é o mesmo que estar em conformidade) e não
reduz esforço (o cadastro continua com todos os campos e o double opt-in).
**O que transformaria isso em oferta de verdade** é a combinação das quatro
propostas acima — prova (item 1-3), garantia explícita (item 4), kit de
ativação pronto (tempo) e cadastro com fricção reduzida (esforço) —, porque
juntas elas atacam os termos que o trial sozinho não toca.

---

## 4. Mapa do funil — vazamentos numerados

```
Anúncio (Google/Meta)
   │
   ▼
① Clique → Landing (/comecar, /diagnostico, /)
   │
   ▼
② Formulário /comecar (CNPJ + razão social + nome + e-mail + telefone
     + faixa + aceite de termo + Turnstile)
   │
   ▼
③ E-mail de confirmação enviado (double opt-in)
   │
   ▼
④ Clique de confirmação no e-mail → cadastro completo
   │
   ▼
⑤ Trial de 30 dias ativo, sem cartão
   │
   ▼
⑥ Ativação manual da assinatura pelo backoffice (sem checkout)
   │
   ▼
Cliente pagante
```

| # | Vazamento | Gravidade |
|---|---|---|
| ① | Sem tracking, sem UTM persistido, sem sitemap/Open Graph — clique pago hoje não gera nenhum dado de origem utilizável. Todo o resto do funil fica sem atribuição até isso ser resolvido. | **Crítica — bloqueia Fase 1** |
| ② | Formulário com 7+ campos + Turnstile: fricção real, coerente com o esforço analisado na seção 3, mas ainda assim é o ponto de maior abandono esperado em qualquer funil de cadastro B2B. | Alta, estrutural — não dá para remover campos (validação de CNPJ é intencional), só suavizar percepção |
| ③→④ | **Double opt-in**: o cadastro só completa quando a pessoa sai do fluxo, abre o e-mail e volta para clicar. Cada etapa de saída do fluxo original é perda garantida de uma fração dos leads — e, tecnicamente, é o ponto onde a atribuição de UTM/gclid mais provavelmente se perde se a confirmação acontecer em sessão ou dispositivo diferente do clique original (detalhado em `google-ads-search.md`, seção 10, item 3, e no escopo de `destravamentos-tecnicos.md`). | **Crítica — vazamento de volume E de dado de atribuição** |
| ⑤→⑥ | **Não existe gateway de pagamento**: `checkoutUrl()` retorna null, e a assinatura vira paga por ativação manual do backoffice. Não há hoje nenhum evento de "virou pagante" que um pixel ou o Google Ads possa capturar automaticamente — o CPA real (por cliente pagante) não é mensurável pelo canal, só estimável fora dele. | **Crítica — bloqueia otimização por CPA/ROAS de verdade; força a métrica primária a ficar em cadastro completo (seção 5)** |
| — | `/termos` e `/privacidade` no ar exibindo `[RAZÃO SOCIAL]` e `[CNPJ]` como placeholder (o CNPJ da empresa está em constituição) — qualquer lead que leia os termos antes de aceitar vê um documento com campos não preenchidos. | Alta — risco de confiança justamente na página que deveria reforçar a seriedade do produto (ver seção 3, prova) |
| — | Zero clientes no banco não é um vazamento de funil, mas é o motivo pelo qual não há hoje nenhum benchmark real de taxa de conversão etapa a etapa — toda taxa citada nas seções seguintes é estimativa/hipótese. | Contextual |

---

## 5. Métricas

### Conversão primária a otimizar
**Cadastro completo pós double opt-in** (etapa ④ do funil acima), não o
envio do formulário em ②. Justificativa: é o primeiro evento que representa
uma decisão real e verificada (a pessoa voltou de propósito para confirmar),
é o único evento hoje tecnicamente capturável de ponta a ponta sem esperar
o gateway de pagamento (que não existe), e otimizar por ② faria o algoritmo
aprender com gente que nunca confirmou e-mail — o mesmo erro apontado em
`google-ads-search.md`, seção 10, item 1.

### Conversão secundária
- **Início de cadastro** (envio do formulário em ②) — visibilidade do
  funil, não vira meta de lance.
- **Diagnóstico concluído** (`/diagnostico`) — proxy de qualificação
  antecipada para tráfego frio de Meta, disponível antes de haver volume de
  cadastros.
- **Cliente ativado pelo backoffice** — evento manual, hoje não integrado a
  nenhuma plataforma de anúncio; precisa ser reportado por fora (planilha)
  até existir gateway, para permitir calcular CPA real por trás dos panos.

### Modelo de CPA-alvo
Sem gateway e sem histórico de churn, não é possível calcular CPA-alvo por
cliente pagante com confiança — qualquer número aqui é hipótese explícita.

**Unit economics com preços reais (mensal, sem anual):**

| Faixa | Preço/mês | Cenário de LTV (HIPÓTESE, sem dado de churn) | CPA de trial sustentável (HIPÓTESE) |
|---|---|---|---|
| 1-19 colab. | R$49 | 12 meses de retenção média → LTV ~R$588 | Regra geral SaaS de CAC ≤ 1/3 do LTV → **até ~R$196** por cliente pagante; como nem todo trial converte, CPA de trial precisa ficar bem abaixo disso — ver nota |
| 20-99 colab. | R$99 | 12 meses → LTV ~R$1.188 | **até ~R$396** por cliente pagante |
| 100-499 colab. | R$299 | 12 meses → LTV ~R$3.588 | **até ~R$1.196** por cliente pagante |
| 500-1999 colab. | R$799 | 12 meses → LTV ~R$9.588 | **até ~R$3.196** por cliente pagante (faixa relevante só na Fase 3/LinkedIn) |

**Nota crítica sobre a tabela acima:** os 12 meses de retenção média são
hipótese de trabalho, não dado — não há um único cliente pagante no banco
hoje, logo não há churn observado. A regra CAC ≤ 1/3 LTV é heurística de
mercado, não específica do FarolSeguro. O CPA de **trial** (cadastro
completo) precisa ser bem menor que o CPA de cliente pagante, porque nem
todo trial converte em pagante — sem dado de taxa de conversão trial→pago
(também inexistente hoje), a prática recomendada é: no primeiro mês,
**não fixar um CPA-alvo de trial em reais**, e sim comparar CPA de trial
entre campanhas/canais para decidir onde a verba rende mais cadastros
qualificados, deixando a conversão trial→pago como a métrica a instrumentar
assim que houver volume (ver Fase 1/2, seção 6). Fixar um CPA-alvo em reais
agora seria inventar um número sem lastro.

---

## 6. Plano em fases

### Fase 0 — Destravamentos (pré-requisito de tudo)
**Objetivo:** tornar o funil mensurável e apresentável antes de gastar
qualquer verba em mídia.
**Verba:** R$0 (trabalho técnico, não mídia).
**O que inclui** (especificado em `destravamentos-tecnicos.md`, não
repetido aqui): tracking nas páginas de aquisição, GA4/tag instalado,
persistência de UTM/gclid através do double opt-in, sitemap, Open Graph,
conteúdo real em `/termos` e `/privacidade` (sem placeholder de razão
social/CNPJ), teste de `/comecar?faixa=&ciclo=` com parâmetros de link
direto, dados de faturamento da conta de Ads configurados.
**Critério para avançar:** todos os itens acima verificados em produção,
com um cadastro de teste completo (incluindo clique de confirmação de
e-mail) rastreado de ponta a ponta na ferramenta de analytics.
**Sem isso, não ligar nenhuma campanha** — verba gasta sem atribuição é
verba sem aprendizado, o oposto do objetivo do primeiro mês.

### Fase 1 — Google Search, verba mínima
**Objetivo:** validar CPC e CPA de cadastro completo nas campanhas de maior
intenção (Produto/Comercial e Obrigação Legal, conforme
`google-ads-search.md`), com dados reais de atribuição.
**Verba: R$1.500-2.000/mês — CONFIRMADA pelo Lucas em 01/08/2026.** Não é
mais premissa. Os cenários de R$1.000 e de R$3.000-5.000 ficam registrados
abaixo apenas como referência de trade-off, caso a verba mude: em
**R$1.000/mês** o aprendizado fica mais lento por falta de volume de dados;
em **R$3.000-5.000/mês** sai-se mais rápido do estágio "sem dados"
(`google-ads-search.md` seção 6), ao custo de arriscar mais antes de
qualquer prova de conversão.

**Início das campanhas:** o Lucas decidiu (01/08/2026) aguardar a saída do
CNPJ para ligar qualquer campanha — faltavam poucos dias. Isso resolve
sozinho o bloqueio P0 dos placeholders `[RAZÃO SOCIAL]`/`[CNPJ]` em
`/termos` e `/privacidade` descrito em `destravamentos-tecnicos.md`, e dá a
janela necessária para executar os itens P1 de instrumentação antes do
primeiro real gasto. A ordem correta continua sendo: CNPJ → dados legais no
ar → tracking e atribuição → Fase 1.
**O que se aprende:** CPC real por grupo de anúncios, CTR por ângulo de
palavra-chave (comercial x legal), taxa de cadastro iniciado → completo, e
se o double opt-in está de fato vazando volume ou atribuição de forma
grave.
**Critério para avançar (para Fase 2) ou parar:** seguir as regras de
operação da seção 7 — não julgar antes de 3 dias/R$300; ROAS/CPA
consistentemente ruim por 3 dias = pausar o grupo e diagnosticar por
gargalo; performance estável por 5+ dias = liberar verba para Meta.

### Fase 2 — Meta Ads
**Objetivo:** testar se a demanda latente (RH/SESMT que ainda não
pesquisou) converte a um CPA aceitável usando os criativos de
`meta-ads-criativos.md`, com `/diagnostico` como isca de baixo atrito.
**Verba:** somar-se à de Google dentro da mesma faixa mensal definida na
Fase 1 (não é verba adicional automática) — divisão sugerida inicial
70/30 Google/Meta até Meta mostrar CPA de diagnóstico competitivo.
**O que se aprende:** se o ângulo de dor/curiosidade/quebra de crença
(seção 3 de `meta-ads-criativos.md`) qualifica lead tão bem quanto busca
direta, e qual criativo puxa o restante (regra dos 20% que trazem 80% do
resultado).
**Critério para avançar (para Fase 3) ou parar:** mesmas regras da seção 7,
aplicadas por conjunto de anúncios; sem prova social mínima acumulada
(seção 3), considerar segurar a Fase 2 e priorizar conseguir os primeiros
clientes reais antes de escalar tráfego frio para uma oferta ainda sem
prova.

### Fase 3 — LinkedIn e parcerias
**Objetivo:** capturar o segmento enterprise (faixas R$799 e "2000 ou
mais") onde o CPC mais alto do LinkedIn (R$15-40 estimado) se paga pelo
ticket maior, e construir o canal de parceiros (contador, consultoria de
SST, advogado trabalhista) que vende para o mesmo ICP em volume, sem CAC de
mídia.
**Verba:** verba paga separada da de Google/Meta, só ativada quando houver
CPA validado nas faixas altas; **orgânico do fundador no LinkedIn entra a
custo zero desde já**, sem esperar as fases anteriores.
**Pré-requisito:** Fases 1-2 com dados suficientes para saber se o CPA de
LinkedIn (mais caro) se justifica pelo ticket, e prova social mínima
(pelo menos os primeiros clientes reais) para sustentar uma abordagem mais
consultiva de parceria.
**Critério para avançar:** primeira parceria fechada com contador ou
consultoria de SST gerando cadastros mensuráveis; CPA de LinkedIn pago
dentro do teto da faixa 500-1999 da tabela da seção 5.

---

## 7. Regras de operação

Aplicam-se a Google e Meta igualmente; o detalhamento tático de cada uma
está nos respectivos documentos e não é repetido aqui além do resumo
operacional abaixo:

- **Não mexer em orçamento, público, palavra-chave ou criativo antes de 3
  dias corridos ou ~R$300 gastos**, o que vier depois. Um dia ruim é ruído.
- **ROAS/CPA ruim consistente por 3 dias seguidos** (não um dia isolado):
  pausar sem hesitar.
- **Escalar só com resultado estável por 5+ dias** (não um pico): em
  incrementos de **20-30%, nunca dobrando**, com **48-72h entre aumentos**
  para o algoritmo reabsorver o novo orçamento.
- **Não cortar criativo individual dentro do conjunto** — a plataforma
  distribui verba de forma assimétrica; criativo com pouco gasto não foi
  testado, foi ignorado. Julgar só o que recebeu verba de verdade.
- **Antes de matar uma campanha que parou de funcionar, subir criativos
  novos** — raramente é a campanha ou o público; quase sempre é fadiga de
  criativo (`meta-ads-criativos.md`, seção 8) ou saturação de público.
- **Diagnóstico por gargalo antes de qualquer ação** (replicado dos dois
  documentos táticos, seção 7.5/9 respectivos):
  - CTR baixo → problema de **criativo** (hook fraco, público errado).
  - Clicam mas não chegam ao cadastro/diagnóstico → problema de
    **landing page**.
  - Chegam e não convertem em cadastro completo ou não avançam para pago →
    problema de **oferta ou preço** (seção 3 deste documento).
  Mexer em tudo ao mesmo tempo impede aprender o que de fato funcionou.

---

## 8. Canais não pagos que sustentam o pago

O tráfego pago não deve carregar sozinho a captura de demanda que já existe
organicamente para quem sabe procurar:

- **SEO** — os posts do blog já publicados (hoje 4, em `src/app/blog/posts.ts`) e
  `/base-legal` capturam parte da mesma busca informacional/legal que a
  Campanha 2 de `google-ads-search.md` paga por clicar. Prioridade
  imediata: garantir que cada post trate de um termo/dor específico do ICP
  (NR-1, CIPA, Lei 14.457) sem canibalizar a própria campanha paga —
  revisar quais termos já rankeiam organicamente antes de pagar por eles
  em Search.
- **`/diagnostico` como isca** — já é o destino recomendado para tráfego
  frio de Meta (`meta-ads-criativos.md`, seção 1.3) por ser 100%
  client-side e de baixo atrito; o mesmo raciocínio vale para tráfego
  orgânico (redes sociais, e-mail, parceiros): usar como porta de entrada
  de baixo compromisso antes de pedir CNPJ.
- **LinkedIn orgânico do fundador** — conteúdo sobre NR-1, fiscalização e
  bastidores do produto, postado como pessoa física, não como marca. Custo
  zero, começa já, e constrói a mesma prova de autoridade que falta hoje na
  seção 3 (probabilidade de funcionar) sem depender de verba paga.
- **Parcerias com contadores e consultorias de SST** — cada um atende
  dezenas de empresas do ICP primário. Primeiro passo concreto: mapear e
  abordar 5-10 escritórios de contabilidade/consultoria de SST que já
  atendem PMEs de 20-199 colaboradores na região de atuação inicial,
  oferecendo comissão ou parceria de indicação — não como campanha de
  mídia, como desenvolvimento de negócio em paralelo à Fase 1-2.

---

## 9. Riscos

- **Reprovação de anúncio por política de plataforma.** Anúncios que citam
  obrigação legal e multa (Google e Meta) podem passar por revisão manual
  mais demorada — submeter com antecedência, nunca no mesmo dia do
  lançamento desejado (já registrado em `google-ads-search.md`, seção 10,
  item 4).
- **Anti-ICP consumindo verba** (seção 2) — é o risco de maior impacto
  financeiro no curto prazo porque é silencioso: infla métricas de topo
  (CTR, cliques) sem nunca aparecer como problema óbvio até o CPA de
  cadastro completo se mostrar ruim.
- **Trial que não vira pago por falta de checkout e nota fiscal.** Sem
  gateway (seção 4), a conversão final depende de processo manual do
  backoffice — qualquer atraso ou fricção nessa etapa mata conversões que
  o funil pago já pagou para gerar, e não é visível em nenhuma métrica de
  mídia.
- **Ausência de prova social** (seção 3) — maior risco de a oferta não
  converter mesmo com tráfego qualificado e barato, porque o comprador do
  ICP primário está justamente avaliando "isso é confiável?" sem nenhum
  sinal externo que responda.
- **Dependência de um único gatilho legal** (NR-1/prazo vencido). Se a
  fiscalização na prática for lenta, pouco divulgada fora do meio de SST,
  ou se houver prorrogação/mudança regulatória, o argumento central de
  urgência de várias campanhas (`google-ads-search.md` Campanha 2,
  `meta-ads-criativos.md` Vídeo 6) perde força — vale ter sempre um ângulo
  alternativo pronto (passivo trabalhista, Lei 12.846/2013, exigência de
  licitação) que não dependa só da NR-1.
- **Concorrente reagindo com preço público.** O diferencial "somos os
  únicos que publicam preço" (seção 3) é replicável — se um concorrente
  (Contato Seguro, clickCompliance, SafeSpace, e-Ética, Aliant, Ouvidor
  Digital, Compliasset) decidir publicar preço também, esse argumento
  específico perde exclusividade, embora o valor absoluto (R$99 x cotação
  de R$650 registrada da e-Ética) continue competitivo por si só.
- **Placeholder ativo em `/termos` e `/privacidade`** (`[RAZÃO SOCIAL]`,
  `[CNPJ]`) — risco de confiança que se materializa justamente no momento
  em que o lead está mais perto de decidir, e que compete diretamente
  contra o argumento de "produto sério e transparente" que sustenta o
  preço público.

---

## Resumo (12 linhas)

A tese: mercado > oferta > criativo, e aqui a demanda já existe, é
obrigatória e está datada (NR-1 desde 26/05/2026) — por isso Google Search
lidera (capta intenção já existente e barata), Meta entra depois (mesma
demanda, mas latente e mais cara de despertar), e LinkedIn fica para a Fase
3, restrito a faixas altas e parceria, porque seu CPC estimado inviabiliza o
CPA nas faixas de entrada. O ICP primário é PME de 20-199 colaboradores CLT
com CIPA, sem compliance própria; o anti-ICP (vítima buscando onde
denunciar o empregador) é o maior risco de queima de verba porque parece
tráfego bom e converte zero. A oferta atual é forte em velocidade de
ativação mas tem um furo grave: zero prova social — "30 dias grátis" não é
oferta, é remoção de objeção; vira oferta de verdade com prova (mesmo que
técnica, na ausência de clientes), garantia explícita e kit de ativação
pronto. O funil vaza em pontos concretos e mensuráveis: sem tracking
nenhum hoje, double opt-in que pode quebrar atribuição de UTM/gclid, e
ausência de gateway que torna "cliente pagante" um evento manual, fora de
qualquer plataforma de anúncio — por isso a métrica primária a otimizar é
cadastro completo pós-confirmação de e-mail, não envio de formulário nem
ROAS direto. CPA-alvo de trial não é fixado em reais neste primeiro mês por
falta de dado de conversão trial→pago; a tabela de LTV é hipótese explícita.
O plano tem Fase 0 obrigatória (destravamentos técnicos, R$0 de mídia) antes
de qualquer campanha, Fase 1 em Google com verba de R$1.500-2.000/mês
(confirmada em 01/08/2026), Fase 2 em
Meta somando-se à mesma verba, e Fase 3 em LinkedIn pago mais parcerias,
com LinkedIn orgânico do fundador já rodando a custo zero desde agora. As
regras de operação (3 dias/R$300, escala de 20-30% sem dobrar, diagnóstico
por gargalo) valem para os dois canais pagos igualmente. SEO, `/diagnostico`
como isca e parceria com contadores/consultorias de SST sustentam o pago
sem depender de verba.
