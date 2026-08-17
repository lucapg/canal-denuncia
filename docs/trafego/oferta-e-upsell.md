# Oferta, Garantia, Ebook e Upsell — FarolSeguro

Documento operacional de monetização, complementar a
`docs/trafego/estrategia-aquisicao.md` (que já analisa a oferta atual pela
equação de valor: Resultado × Probabilidade ÷ (Tempo × Esforço), seção 3). Este
documento não repete aquela análise — parte dela e propõe o concreto: preço,
garantia, material de captura de lead e módulos de upsell, cada um com esforço
e preço sugerido. Todos os números de preço citados vêm de
`src/lib/billing/plans.ts` (fonte única) ou são marcados explicitamente como proposta
nova, fora do arquivo, a decidir.

**Contexto que baliza tudo abaixo:** zero clientes reais, sem gateway de
pagamento (`checkoutUrl()` retorna `null` — cobrança e ativação são manuais
pelo backoffice), CNPJ em constituição. Custo marginal de operação é baixo
(VPS própria, SQLite, IA local via Ollama) — isso permite ser generoso no que
se entrega sem pressão de custo variável por cliente. Nenhuma hipótese de
mercado, conversão ou churn abaixo tem dado histórico por trás; tudo é
premissa explícita, como já é praxe nos outros documentos de tráfego.

---

## 1. Diagnóstico da oferta atual, em ordem de impacto na conversão

### 1.1 Ausência de prova social — o maior furo, e o que já existe para preencher

`estrategia-aquisicao.md` (seção 3) já propõe corrigir isso com quatro frentes
(preço público como sinal de idoneidade, prova técnica, primeiro cliente real,
garantia). O que este documento acrescenta é que **duas dessas frentes já
existem em código e estão sub-aproveitadas na aquisição**:

- **`/demo`** já é uma demonstração guiada, lado a lado (denunciante × comitê),
  com os cinco passos do fluxo real. É prova técnica funcionando, não uma
  promessa — e hoje não é o destino primário de nenhum anúncio nos documentos
  táticos (`google-ads-search.md`, `meta-ads-criativos.md`). Deveria ser: é o
  ativo que mais se aproxima de "prova" sem precisar de um cliente real.
- **`/admin/relatorio`, `/admin/divulgacao` e `/admin/divulgacao/cartaz`** já
  são produto de verdade — relatório de conformidade com resumo executivo,
  trilha de auditoria completa, exportação CSV, QR code e cartaz A4 pronto
  para impressão — e nenhum desses três é visível para quem ainda não se
  cadastrou. Um comprador do ICP (RH/SESMT/sócio) está decidindo "isso é
  confiável e completo?" sem nunca ver o que realmente recebe.

**Proposta concreta, esforço baixo, sem inventar depoimento:** uma seção nova
na landing (ou página própria, ex. `/por-dentro`) com capturas de tela reais
(ou vídeo curto de tela gravada) do relatório de conformidade, da trilha de
auditoria e do cartaz pronto — rotulado como "o que você recebe no primeiro
dia", não como caso de uso. Isso é prova de produto, não prova social, e não
depende de ter um único cliente pagante. Custo: tempo de captura de tela e
copy, zero engenharia.

**Segunda proposta, mesma lógica:** transformar a cotação real da e-Ética
(R$ 650/mês para 23 colaboradores, registrada em `analise-concorrencia.md`
seção 2.7) em um comparador público explícito — não como alegação vaga de
"somos mais baratos", mas como fato citável com contexto ("recebemos essa
cotação em 27/07/2026, para uma empresa de 23 colaboradores; ela cairia na
nossa faixa de R$ 99/mês"). É prova de mercado, verificável e específica,
reforça o único fato duro que já existe hoje.

**O que fica de fato dependente do Lucas** (não é execução de agente):
qualquer negociação para conseguir 1-3 clientes reais fora do fluxo de
tráfego pago continua sendo a maior alavanca de prova social de verdade — as
duas propostas acima são o que dá para fazer sem isso, não um substituto.

### 1.2 "30 dias grátis" não é oferta — o que a tornaria uma

`estrategia-aquisicao.md` já desmonta por que o trial sozinho não move
nenhum dos quatro termos da equação de valor (seção 3, subseção final). A
oferta de verdade é a **combinação empacotada** de quatro elementos que já
existem ou custam pouco para existir:

1. **Prova** — seção 1.1 acima (demo + relatório + comparador de preço).
2. **Garantia explícita** — seção 2 deste documento.
3. **Kit de ativação já pronto** — `/admin/divulgacao` e
   `/admin/divulgacao/cartaz` já entregam link, QR code e cartaz A4 desde o
   primeiro login; falta só nomear isso como parte da oferta ("no primeiro
   dia você já sai com cartaz pronto para imprimir e QR code") e completar o
   texto que falta (comunicado interno e texto de holerite — seção 4.2).
4. **Esforço reduzido no cadastro** — já endereçado em
   `estrategia-aquisicao.md` seção 3 (pré-preenchimento por CNPJ, comunicação
   proativa do double opt-in); não repetido aqui.

**A mudança concreta e imediata:** parar de anunciar "30 dias grátis, sem
cartão" como a oferta em si (`/precos`, `/comecar`, criativos) e passar a
anunciar o pacote: "ative hoje, cartaz e QR prontos no primeiro login, veja o
relatório de conformidade antes de decidir, e devolvemos se não funcionar
para você" — isso é reposicionamento de copy, não mudança de produto. Esforço
baixo, sem dependência de gateway ou CNPJ.

### 1.3 Quatro faixas de preço: manter ou simplificar

`PRICE_TIERS` hoje tem 1-19 (R$49), 20-99 (R$99), 100-499 (R$299), 500-1999
(R$799), com 2000+ em "fale conosco". **Recomendação: manter as quatro
faixas.** As faixas já são a mesma régua usada pelo cadastro
(`HEADCOUNT_RANGES` deriva de `PRICE_TIERS`, propositalmente, para nunca
divergir), pela auditoria de porte
(`porteConflitaComHeadcount`) e pela projeção de MRR — mexer no número de
faixas é mudança estrutural com efeito em várias partes do sistema, não só de
copy, e a granularidade atual mapeia bem o salto real de complexidade
operacional entre uma empresa de 25 e uma de 450 colaboradores. O risco real
não está na quantidade de faixas — está em como a primeira faixa é
apresentada (seção 1.4).

### 1.4 R$49 na faixa 1-19: risco de âncora de preço invertida

Este é o ponto mais delicado do diagnóstico e merece ser levado a sério, não
descartado. O argumento:

- A cotação real da e-Ética (R$ 650/mês, 23 colaboradores) é **6,6× o preço
  da faixa equivalente do FarolSeguro** (R$ 99) e **13,3× o preço da faixa de
  entrada** (R$ 49). Em categorias onde o comprador está avaliando
  precisamente "isso é sério, é confiável, é levado a sério pela empresa que
  vende?" — que é exatamente a pergunta identificada como o maior furo da
  oferta (seção 1.1, e seção 3 de `estrategia-aquisicao.md`) — preço baixo
  demais **não é neutro**. Compradores B2B de produtos de compliance/risco
  usam preço como heurística de seriedade: um produto que promete cobrir
  exigência legal (multa, passivo trabalhista) cobrando menos que uma
  assinatura de streaming pode, para uma parte do público, sinalizar "não
  deve ser levado a sério" em vez de "é uma pechincha".
- A Persona B (SESMT/Eng. de Segurança do Trabalho) já é descrita em
  `estrategia-aquisicao.md` seção 2 como "sensível a overclaim" — o mesmo
  perfil tecnicamente treinado tende a ser sensível também ao extremo oposto,
  um preço que pareça incompatível com a seriedade da obrigação legal que o
  produto promete resolver.
- Ao mesmo tempo, a faixa 1-19 é o segmento mais pobre em orçamento do ICP
  primário (PME de 20-199, mas o cadastro aceita empresas menores) e é
  justamente o espaço que os concorrentes deixam vazio (gap G7,
  `analise-concorrencia.md`) — subir esse preço isoladamente arrisca fechar a
  porta para o segmento mais desatendido do mercado.

**Recomendação: não mudar o valor de R$49 (mudança de preço é decisão do
Lucas, sempre via `src/lib/billing/plans.ts` — fora do escopo deste documento), mas
mudar a ORDEM de apresentação.** Hoje o risco nasce de mostrar "R$49/mês"
isolado, sem contexto, como primeira informação de preço que o visitante vê.
A correção de baixo custo: em `/precos` e nos criativos de topo de funil,
apresentar primeiro o contexto de mercado (a cotação real de R$650, com a
ressalva de que é um dado pontual) e só depois revelar o preço do
FarolSeguro — inverte a âncora, o preço baixo passa a significar "eficiente e
sem gordura de vendedor" em vez de "barato demais para ser sério". É
reposicionamento de copy/layout, esforço baixo, testável sem mexer no valor
em si. Se depois de testado esse reposicionamento não for suficiente, a
decisão de reavaliar o valor da faixa de entrada (não a quantidade de faixas)
é uma decisão de preço que caberia ao Lucas isoladamente — não recomendo
adiantar essa mudança sem esse teste primeiro.

---

## 2. Garantia

Nenhuma garantia existe hoje além do trial em si. Três desenhos possíveis,
com risco de cada:

| Garantia | O que promete | Risco | Recomendação |
|---|---|---|---|
| **De conformidade** ("se for autuado, devolvemos") | Resultado regulatório (a fiscalização não multar) | **Alto.** O produto não é consultoria jurídica, não controla a decisão do auditor, e `nr1-ancoras-legais.md` já orienta evitar overclaim (a alínea "c" do item 1.4.1.1, capacitação, é lacuna confessa — uma garantia de conformidade total seria uma promessa que o produto sabidamente não cumpre sozinho). Prometer resultado que depende de terceiro (auditor) é o tipo de garantia que gera passivo, não confiança. | **Não adotar como está.** Uma versão estreita e defensável — "garantimos que o canal atende literalmente ao texto das alíneas a) e b) do item 1.4.1.1 da NR-1 (procedimentos de denúncia com anonimato garantido); não cobre a alínea c) nem substitui o PGR" — é tecnicamente sustentável, mas precisa de revisão jurídica antes de publicar. Não implementar sem esse passo. |
| **De ativação** ("seu canal no ar hoje, ou nós fazemos por você") | Prazo, não resultado | **Baixo.** É quase verdade hoje: o cadastro já é self-service e `/admin/divulgacao` já entrega link, QR e cartaz no primeiro login. Formalizar isso como promessa pública não cria obrigação nova, só nomeia o que já existe. | **Adotar agora.** Esforço zero de produto, só de copy: "ative em minutos; se em 1 dia útil o seu canal não estiver publicado, um humano ativa para você." |
| **De devolução** ("cancele nos primeiros 14 dias após virar pagante, devolvemos 100%") | Risco financeiro | **Baixo-médio.** Sem gateway, hoje não há cobrança automática para devolver — mas a promessa pode ser publicada e honrada manualmente pelo backoffice assim que o primeiro cliente pagar (Pix/cartão via e-mail de faturamento, conforme a Cláusula 5 do Termo de Adesão). Não exige nenhuma mudança de código. | **Adotar agora, redação simples**, sem prazo curto demais (14 dias já é padrão de mercado, dá tempo do cliente testar o relatório e a divulgação de verdade). |

**Recomendação combinada:** publicar já as duas garantias de baixo risco —
ativação em 1 dia útil e devolução em 14 dias após a primeira cobrança —,
tratando a garantia de conformidade estreita como item futuro condicionado a
revisão jurídica, nunca a versão ampla ("se for multado, devolvemos").

---

## 3. Ebook / isca de topo de funil

### 3.1 A tensão de privacidade — e por que ela é resolvível

`/diagnostico` é 100% client-side e não captura e-mail, por decisão de
privacidade do produto. Essa decisão protege quem está do lado do
**denunciante** — inclusive um funcionário assustado que testa a página
sozinho, sem se identificar em lugar nenhum. Um ebook gated (captura de
e-mail) parece, à primeira vista, contradizer isso.

**Análise:** a tensão é aparente, não real, porque os dois materiais falam
com atores diferentes. `/diagnostico` e o canal público (`/c/[slug]`)
existem para proteger o **denunciante** — essa promessa é sobre quem relata
um fato, potencialmente sob risco. Um ebook sobre "o que a NR-1 exige da sua
empresa" fala com o **comprador** — RH, SESMT, sócio-diretor — a mesma pessoa
que já preenche CNPJ, razão social, nome, e-mail e telefone completos em
`/comecar`. Capturar o e-mail de quem baixa um material de gestão de
compliance é uma captação de lead comercial comum, sem relação nenhuma com a
arquitetura de anonimato do relato.

**Recomendação: capturar, sim — mas em página própria, nunca dentro de
`/diagnostico` ou de qualquer página que fale com o denunciante.** Regras
concretas para manter a distinção clara:

1. Página nova e separada (ex. `/materiais` ou `/guia-nr1`), nunca linkada a
   partir de `/c/[slug]` (o canal público de denúncia).
2. Copy explícita logo no topo: **"Este material é para quem gere o canal de
   denúncias da empresa — RH, SESMT ou direção. Se você quer relatar algo,
   você não precisa se identificar em lugar nenhum: use o link do canal da
   sua empresa."** Isso nomeia a distinção em vez de deixar o visitante
   inferir.
3. Tecnicamente: o formulário de captura grava em uma tabela de lead de
   marketing separada (nome, e-mail, opcionalmente empresa) — sem qualquer
   relação com os modelos `Report`, `Company` (exceto, no máximo, cruzar por
   e-mail para reconhecer quem já é cliente, o que é prática padrão de
   e-mail marketing B2B). Não compartilha código, rota nem armazenamento com
   o fluxo de denúncia. Esforço de implementação: baixo (formulário + envio
   de e-mail com o PDF/link, ou integração com um serviço de e-mail).
4. `/diagnostico` continua exatamente como está — sem captura, sem gate,
   sem mudança.

### 3.2 Três materiais propostos

| # | Título | Sumário | Persona | Papel no funil |
|---|---|---|---|---|
| 1 | **"Checklist NR-1 2026: o que sua empresa precisa ter até a fiscalização"** | (1) Quem é obrigado — CIPA por porte/grau de risco; (2) o que o item 1.4.1.1 exige, alíneas a) b) c) explicadas em português simples; (3) o que é dispensado (MEI, ME/EPP graus 1-2 sem exposição — só do PGR, nunca dos procedimentos de denúncia); (4) linha do tempo de vigência (26/05/2025 e 26/05/2026); (5) checklist de 12 itens que a fiscalização costuma pedir; (6) glossário CIPA/PGR/GRO/NR-1 para quem não é da área. | RH/DP (persona A) e SESMT (persona B) — quem pesquisa ativamente. | **TOFU educacional.** Mesmo território de busca que já é alvo pago em `google-ads-search.md` (Campanha "Obrigação Legal") — o ebook dá algo concreto para trocar pelo e-mail de quem ainda não está pronto para cadastrar CNPJ. |
| 2 | **"Canal de denúncias: como não escolher errado"** | (1) Os 5 critérios que diferenciam um canal sério de um genérico — anonimato verificável (não prometido, auditável), formulário curto, self-service vs. "agende uma demonstração", preço público vs. opaco, SLA de retorno ao denunciante; (2) as perguntas certas para fazer a qualquer fornecedor antes de assinar; (3) os erros mais comuns que geram "a denúncia some" (uso de critérios já mapeados em `analise-concorrencia.md`, seção 3, sem citar concorrente nominalmente — risco jurídico de comparação direta). | Sócio-diretor (persona C) e RH/DP já em fase de avaliação de fornecedor. | **BOFU comparativo.** Serve a quem já sabe que precisa de canal e está comparando opções — reforça os mesmos diferenciais da seção 1.1 sem parecer autopromoção, porque o material ensina critério, não vende marca. |
| 3 | **"Kit de implantação em 7 dias: como lançar seu canal de denúncias sem parar a operação"** | (1) Checklist dia a dia da primeira semana; (2) modelo de comunicado interno (e-mail/intranet); (3) modelo de texto para holerite/contracheque; (4) onde colocar o cartaz físico (refeitório, vestiário, mural); (5) como reforçar a divulgação nos primeiros 90 dias sem perder engajamento (ataca G8 — baixa adesão pós-implantação, de `analise-concorrencia.md`). | RH/DP — tanto quem já está no trial quanto quem ainda está decidindo. | **Prova de "tempo até resultado" + isca dupla.** Oferecido pré-cadastro, mostra concretamente o que reduz esforço (equação de valor, seção 3 de `estrategia-aquisicao.md`); oferecido pós-cadastro, é o próprio conteúdo que preenche o que falta em `/admin/divulgacao` hoje (comunicado e texto de holerite — seção 4.2 abaixo). |

Esforço de produção dos três: baixo (conteúdo textual/PDF, sem dependência de
vídeo ou design elaborado para a primeira versão) — o gargalo é redação e
revisão, não engenharia.

---

## 4. Upsell e expansão de receita

Cada item: o que é, para quem, esforço, preço sugerido, por que pagam, e se é
vendável hoje ou exige construir produto.

### 4.1 Hipóteses do briefing, avaliadas

| Item | O que é | Para quem | Esforço | Preço sugerido | Por que pagam | Vendável hoje? |
|---|---|---|---|---|---|---|
| **Módulo de treinamento/capacitação** | Conteúdo (texto/slides) sobre NR-1/assédio/riscos psicossociais + registro de conclusão por colaborador + certificado gerado automaticamente, cadência de 12 meses (cobre a alínea "c" do item 1.4.1.1, hoje lacuna confessa em `nr1-ancoras-legais.md`) | RH/DP, SESMT — mesmo comprador, nova dor legal | **Médio-alto** (novo modelo de dados por colaborador, conteúdo a produzir, lembretes de recorrência; vídeo é opcional, não pré-requisito da v1) | R$ 29-49/mês para faixas 1-19/20-99; escalando com headcount nas faixas maiores (mais colaboradores para treinar) | Fecha uma lacuna legal real e documentada — hoje o cliente não tem isso em lugar nenhum do produto, e um concorrente (clickCompliance) já vende Treinamentos como módulo separado | **Não** — exige construir produto; não prometer na venda antes de existir |
| **Kit de ativação e divulgação pronto** | Cartaz, QR, link (já existe em `/admin/divulgacao`); falta comunicado interno e texto de holerite prontos | Todo cliente | **Baixíssimo** para completar (só conteúdo textual, zero backend novo) | **Não cobrar separado** — o marginal já é ~zero e cobrar por algo que já existe majoritariamente prontifica mal a oferta (contradiz a seção 1.2). Manter incluído em todos os planos, como parte da resposta ao "tempo até resultado" | — | **Sim, e deve ser gratuito** — completar o que falta (comunicado + holerite) é a ação, não um upsell |
| **"Kit de Lançamento Premium"** (variação paga) | Versão estendida do kit: mais formatos de cartaz (tamanhos diferentes), roteiro de comunicado em vídeo de 30s, calendário de campanha de divulgação de 30 dias | RH/DP que quer uma implantação mais robusta, sem depender de agência própria | **Baixo-médio** (templates de design, sem novo backend) | **Avulso, R$ 97-197** (não recorrente — é material de lançamento, não assinatura) | Substitui contratar uma agência ou designer para o lançamento interno | **Depende de cobrança avulsa** — sem gateway, hoje seria negociado manualmente por e-mail; construível e vendável já de forma manual |
| **Relatório de conformidade — versão estendida / emissão direta ao auditor** | Hoje `/admin/relatorio` é impressão via navegador + exportação CSV. Versão estendida: hash de verificação de integridade + link público de verificação (auditor confirma que o documento não foi alterado) como MVP; emissão por e-mail direto ao auditor com confirmação de entrega como evolução | SESMT, sócio-diretor — quem apresenta o relatório à fiscalização | MVP (hash + link de verificação): **médio**. Emissão direta por e-mail (integração de envio, confirmação de entrega): **médio-alto**, fase 2 | R$ 19-39/mês como add-on nas faixas 1-19/20-99; incluído por padrão nas faixas 100-499/500-1999 como diferencial que já justifica o preço mais alto | Ataca diretamente G3 (denúncia "some", 0% resolvidas no líder de mercado) e G6 (conformidade não é plug-and-play) — um relatório verificável é argumento concreto perante auditor, não promessa | **MVP não é vendável hoje** — precisa construir; a versão simples (hash+link) é a mais barata de entregar primeiro |
| **Desconto para grupo econômico (matriz + filiais)** | Redução no preço por CNPJ adicional do mesmo grupo, já que a cobrança é sempre por CNPJ (`plans.ts`) | Grupos com 3+ CNPJs (redes de varejo, franquias, holdings) | **Baixo** — hoje a cobrança já é manual (sem gateway), então uma política de desconto pode ser aplicada pelo backoffice sem mudança de código | Proposta de faixa: 3-9 CNPJs → 10% por unidade adicional; 10+ → 15-20%, tratado como "fale conosco" | É upsell, não canibalização: o custo marginal por CNPJ extra é próximo de zero (SQLite multi-tenant), e um grupo que negociaria de qualquer forma prefere fechar um contrato maior com desconto a comprar unidade por unidade em concorrente com política de grupo | **Sim, hoje**, via negociação manual do backoffice — falta só formalizar a régua de desconto (decisão de preço, cabe ao Lucas) |
| **Canal de privacidade LGPD como módulo separado** | Segunda fila de atendimento, com protocolo e chat próprios, para pedidos de titular de dados (acesso, correção, exclusão — arts. 18-22 da LGPD), reaproveitando a infraestrutura de canal/protocolo já existente, mas com categorias e SLA diferentes | RH/DP, DPO — mesmo comprador, workflow legal diferente (LGPD, não NR-1/14.457) | **Médio-alto** — reaproveita o modelo de `Channel`/protocolo, mas exige nova categoria de conteúdo, SLA e possivelmente rota pública própria | R$ 39-59/mês add-on | Cross-sell natural: mesmo comprador, mesma dor de "obrigação legal sem estrutura própria"; concorrentes (Compliasset, clickCompliance, BCompliance) já vendem como módulo separado | **Não** — exige construir produto |
| **Retenção de dados estendida** | Prazo de guarda de relatos/trilha de auditoria maior que o padrão atual | Empresas com necessidade de retenção mais longa para auditoria/processo | Não verificado no código se há hoje uma política de expurgo/retenção configurável — **checar antes de vender qualquer coisa aqui** | Não estimado — depende do que existe hoje | Incerto: se o produto já retém indefinidamente por padrão, "retenção estendida" não é diferencial nenhum | **Não avaliável ainda** — confirmar política atual de retenção antes de desenhar preço |
| **SLA de suporte** | Resposta garantida em prazo (ex. até 4h úteis) para as faixas mais altas | Sócio-diretor/SESMT das faixas 100-499 e 500-1999 | **Baixo** para formalizar como diferencial de plano (não é upsell separado, é parte do que já justifica o preço maior); **alto risco operacional** se prometido amplamente com a operação pequena de hoje | Sem cobrança extra — incluir como diferencial das faixas R$299/R$799, não vender à parte | Reforça por que a faixa alta custa mais, sem inventar feature nova | **Parcialmente** — pode virar copy hoje mesmo para as faixas altas; não formalizar para as faixas baixas com a operação atual |
| **White-label mais profundo** | Hoje só há upload de logo (`/admin/personalizacao`); a marca FarolSeguro ainda aparece no rodapé do cartaz e em outros materiais públicos. Versão mais profunda: ocultar toda marca da plataforma nas páginas públicas do cliente; domínio próprio (`canal.suaempresa.com.br`) é evolução separada | Sócio-diretor de empresas maiores, que já têm marca própria forte | MVP (ocultar rodapé de marca): **baixo**. Domínio próprio: **alto** (proxy reverso por tenant, automação de certificado) | MVP: +R$49-99/mês nas faixas 1-19/20-99, incluído por padrão nas faixas 100-499/500-1999. Domínio próprio: só "fale conosco" | Empresas maiores não querem a marca de um fornecedor terceiro visível para os próprios colaboradores | MVP **vendável em breve** (esforço baixo); domínio próprio **não** — depende de infraestrutura nova |

### 4.2 Duas hipóteses adicionais, fora do briefing

- **Selo de conformidade embutível (gratuito, crescimento orgânico).** Um
  emblema simples ("Canal de denúncias verificado — FarolSeguro") que o
  cliente pode colocar no próprio site institucional, linkando para uma
  página pública de verificação. Não é upsell pago — é uma alavanca de
  aquisição: cada selo publicado é um link de volta para o FarolSeguro,
  reforça prova de produto real (visitante clica e vê a verificação) e custa
  quase nada para construir (uma imagem + uma rota de verificação pública).
  Proponho liberar como perk desde o início do plano, não como recompensa de
  retenção, porque o valor dele está justamente em aparecer cedo e em volume.

- **API/integração com Slack, Teams ou sistemas de RH** (webhook ao chegar
  nova denúncia, ou exportação automatizada para sistema interno). Cobre o
  gap P2.3 identificado em `analise-concorrencia.md` (API pública como
  diferencial "Enterprise" dos concorrentes). Esforço médio, preço sugerido
  R$ 99-199/mês como add-on ou incluído na faixa 500-1999/"fale conosco".
  Não vendável hoje — exige construir e definir superfície de integração
  antes de prometer.

---

## 5. Recomendação priorizada

| Ordem | Ação | Esforço | Impacto esperado | Depende de CNPJ/gateway? |
|---|---|---|---|---|
| 1 | Reposicionar a oferta na landing/anúncios: prova (seção 1.1) + garantia (seção 2) + kit já existente, no lugar de "30 dias grátis" isolado | Baixo (copy) | Alto — ataca o maior furo da oferta a custo zero | Não |
| 2 | Publicar garantia de ativação em 1 dia útil + devolução em 14 dias pós-cobrança | Baixo | Alto na probabilidade de funcionar percebida | Devolução pressupõe cobrança real, mas pode ser anunciada já (honrada manualmente quando o primeiro pagamento existir) |
| 3 | Seção/página "por dentro do produto": capturas de `/admin/relatorio`, `/admin/divulgacao`, comparador de preço com a cotação real de R$650 | Baixo-médio | Alto — prova substituta enquanto não há cliente | Não |
| 4 | Inverter a ordem de apresentação de preço em `/precos` e nos criativos: contexto de mercado antes do valor da faixa de entrada | Baixo | Médio-alto — mitiga o risco de âncora invertida sem mexer no preço-fonte | Não |
| 5 | Completar o kit de divulgação já existente com comunicado interno e texto de holerite (conteúdo, não backend) | Baixíssimo | Médio — fortalece a oferta empacotada do item 1 | Não |
| 6 | Publicar ebook 1 ("Checklist NR-1") em página própria, com a distinção de privacidade explícita no topo | Médio | Médio-alto — abre topo de funil e lista para nutrição | Não |
| 7 | Formalizar régua de desconto para grupo econômico (matriz + filiais) como política de backoffice | Baixo (decisão + nota interna) | Médio no ticket médio de contas multi-CNPJ | Decisão de preço do Lucas; execução não depende de gateway |
| 8 | Publicar ebook 2 e 3 (comparativo e kit de implantação) | Médio | Médio — reforça funil BOFU e prova de "tempo até resultado" | Não |
| 9 | MVP de verificação do relatório (hash + link público) | Médio | Médio no ticket (upsell R$19-39/mês) e na prova (G3/G6) | Construção não depende; cobrar por ele depende de decisão de preço |
| 10 | White-label MVP (ocultar marca da plataforma nas faixas baixas mediante add-on; incluir de série nas faixas altas) | Baixo | Médio no ticket das faixas altas | Não |
| 11 | Selo de conformidade embutível (gratuito) | Baixo | Indireto — aquisição orgânica/backlink | Não |
| 12 | Kit de Lançamento Premium (avulso, pago) | Baixo-médio | Baixo-médio no ticket, pontual | Cobrança avulsa hoje seria manual — vendável já dessa forma |
| 13 | Módulo de treinamento/capacitação (fecha a alínea "c") | Médio-alto | Alto no ticket recorrente — fecha lacuna legal real | Vendável em escala depende de gateway; negociação manual isolada é possível antes disso |
| 14 | Canal de privacidade LGPD separado | Médio-alto | Alto no ticket — novo módulo recorrente | Vendável em escala depende de gateway |
| 15 | API/integração (Slack/Teams/RH) | Médio | Médio no ticket enterprise | Depende de gateway/negociação enterprise |
| — | Confirmar política de retenção de dados atual antes de desenhar qualquer oferta de "retenção estendida" | Baixo (investigação) | — | Não |

**Lembrete de processo, não específico deste documento:** qualquer preço citado
acima como "sugerido" é proposta a validar, nunca um valor a hardcodar fora de
`src/lib/billing/plans.ts` quando for implementado; e qualquer mudança de texto em
`/termos` decorrente de um novo módulo pago exige subir `TERMS_VERSION` em
`src/app/comecar/actions.ts` e sincronizar `docs/termo-de-adesao.md`, conforme
já estabelecido no `CLAUDE.md` do projeto.
