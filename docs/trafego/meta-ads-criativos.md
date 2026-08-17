# Plano de Públicos e Criativos — Meta Ads (FarolSeguro)

Documento de execução para tráfego pago no Meta (Facebook + Instagram). Escrito
para ser usado direto: roteiros prontos para gravar com celular, copys prontas
para colar no Gerenciador de Anúncios, estrutura de campanha e regras de
otimização. Nenhum dado de campanha real ainda existe — o que depende de
rastreamento e histórico está marcado explicitamente.

## Atualizado em 01/08/2026

A landing e o `/diagnostico` mudaram depois deste documento ter sido escrito.
Revisão cirúrgica, não reescrita — o que mudou e por quê:

- **Hero da home trocou o cartão de preço por um cartão de caso** (categoria
  "Assédio moral", protocolo, badge "Recebida", denunciante anônimo, trecho de
  relato fictício, marcado como "Prévia ilustrativa"). O preço virou etiqueta
  ("A PARTIR DE R$ 49/mês · Preço público, sem reunião comercial") e os
  bullets do hero viraram três números: "0 metadados de identificação",
  "2 min do relato ao protocolo", "30 dias grátis para testar" (o "sem
  cartão" saiu do hero, mas continua verdadeiro na FAQ e no CTA final — nenhum
  criativo que cita "sem cartão" precisou mudar). Nenhum roteiro ou estático
  existente reproduzia o cartão antigo de preço do hero, então não houve
  correção por causa dessa troca — mas os três números viraram matéria-prima
  nova (Vídeo 18 e Estático 10, seção 3 e 4).
- **Nova seção `#anonimato`** ("Anonimato que você pode conferir"), com tabela
  "o que nunca é coletado" x "o que fica registrado". É o ativo mais forte
  que a landing ganhou para prova de anonimato — virou Vídeo 16 e Estático 9.
- **O card "E se a denúncia cair na mão de quem está sendo denunciado?" foi
  reescrito** na home: agora fala em setor ("se o relato é sobre o RH, quem é
  do RH fica de fora") e em "na dúvida, o sistema bloqueia" — nunca em
  hierarquia. Isso bate com o fato novo abaixo. Virou o Vídeo 17, e o Vídeo 11
  (já existente, sobre conflito de interesse) foi ajustado para não deixar
  ambíguo que a proteção depende de a pessoa ser citada pelo nome ou pelo
  setor no relato.
- **FAQ nova sobre pagamento** (não pede cartão para testar; cobrança
  combinada com o comercial; nada debitado automaticamente) — nenhum roteiro
  prometia cartão obrigatório, então nada precisou ser corrigido por causa
  dela; registrada aqui só para rastro.
- **Saiu do site o claim "Em conformidade com a Lei..."**; o rodapé agora diz
  "Não prestamos consultoria jurídica". Isso expôs uma violação real: o
  Vídeo 6 tinha uma fala de CTA usando "em conformidade" como conclusão sobre
  a empresa do espectador — corrigido (seção 3).
- **`/diagnostico` trocou selos categóricos por selos probabilísticos**
  ("Provável obrigação", "Provavelmente coberto", "Sem obrigação aparente") e
  tirou a afirmação de que a empresa fica "sujeita a autuação e multa". O quiz
  não dá mais veredito jurídico — só um enquadramento provável. Nenhum
  criativo revisado prometia veredito categórico ("descubra se você é
  obrigado"), então a copy existente já era compatível; a confirmação de que
  `/diagnostico` continua sendo o destino certo para tráfego frio está
  registrada na seção 1.3.
- **Fato novo sobre a triagem de conflito (corrige o entendimento anterior do
  documento):** conferido em `src/lib/caso/screening.ts` — o bloqueio automático é
  por **NOME** e por **SETOR** citados no relato, e só isso. Não existe
  noção de hierarquia no sistema; como o denunciante é anônimo, não há como
  saber quem é o gestor direto dele. **Regra permanente a partir de agora:**
  nenhum criativo pode prometer "nunca o gestor direto de quem relatou" — é
  impossível e seria falso. É permitido e forte dizer que quem é citado pelo
  nome ou pelo setor fica de fora, e que "na dúvida, o sistema bloqueia" (a
  camada de termos é conservadora por projeto; o refino por IA local só
  remove bloqueio, nunca cria).
- **Regra permanente sobre a senha de acompanhamento:** o mockup antigo do
  hero mostrava a senha do denunciante na tela da EMPRESA — factualmente
  falso (a senha é guardada com Argon2, nem a empresa nem o FarolSeguro
  conseguem lê-la) e, num produto que vende anonimato, era munição contra a
  própria oferta. Nenhum dos 15 roteiros ou 8 estáticos revisados incorria
  nisso (o único roteiro que mostra tela de painel, o Vídeo 9, fica do lado
  do denunciante e nunca exibe senha do lado da empresa), mas a regra agora é
  explícita e vale para todo criativo futuro, vídeo, estático ou carrossel:
  **a senha de acompanhamento nunca aparece no contexto da empresa; só pode
  aparecer do lado de quem relata.** Onde couber, transformar a ausência em
  argumento — "a senha só quem relatou tem".

Balanço da revisão: dos 15 roteiros e 8 estáticos, **1 corrigido por
violação de regra jurídica** (Vídeo 6, "em conformidade") e **1 ajustado por
precisão/ambiguidade** (Vídeo 11, conflito de interesse). Os demais já
respeitavam as regras novas. **5 criativos novos** foram criados para os
ativos que a landing ganhou: Vídeo 16, Vídeo 17, Vídeo 18, Estático 9 e
Estático 10.

**Precisão jurídica que atravessa todo o documento** (não repetir a ressalva
em cada peça, mas respeitá-la sempre): a NR-1 **não** usa o termo "canal de
denúncias" — o texto legal (item 1.4.1.1) exige "procedimentos para
recebimento e acompanhamento de denúncias, com anonimato garantido, relativos
aos riscos psicossociais". Quem exige literalmente **canal de denúncias** é a
Lei 14.457/2022, art. 23, para empresas com CIPA. O FarolSeguro atende os
dois — mas nenhum criativo pode dizer "a NR-1 exige canal de denúncias". A
frase correta, quando o gatilho for NR-1, é algo como "a NR-1 exige
procedimento de denúncias com anonimato garantido para riscos psicossociais" —
e o canal é a forma de cumprir isso. O canal também **não substitui** o
PGR/GRO. **Sobre valores de multa (atualizado em 01/08/2026): nenhum pode ir
ao ar.** A pesquisa em `multas-pesquisa.md` foi às fontes primárias e não
confirmou nenhuma das faixas que circulavam (nem NR-28 Anexo I, nem Portaria
MTE 1.131/2025) — as duas só aparecem em blogs, e ainda surgiu um terceiro
conjunto divergente. Até um advogado fechar o número, os criativos falam de
risco de autuação e de condenação trabalhista **sem citar cifra**. Nenhum criativo promete WhatsApp, aplicativo, telefone 24h,
módulo de treinamentos ou atendimento por psicólogo — o FarolSeguro não tem
essas features. Não existe cliente real ainda: nenhuma peça simula depoimento
real; toda encenação está identificada como ilustrativa no próprio roteiro.

---

## 1. Papel do Meta no funil

### 1.1 Por que a demanda no Meta é latente, não pesquisada

No Google, alguém que digita "canal de denúncias preço" já sabe que o
problema existe e já está comparando soluções — é demanda **ativa**. No Meta,
ninguém está procurando canal de denúncias no meio do feed do Instagram.
O gerente de RH está vendo o feed por outro motivo qualquer, e o algoritmo
está interrompendo esse momento com o nosso anúncio porque o perfil
(cargo, comportamento de página, interesses) indica que essa pessoa
provavelmente lida com compliance trabalhista. Isso muda tudo na mensagem:

- **A oferta não pode abrir vendendo o produto.** Se o primeiro segundo fala
  "FarolSeguro, canal de denúncias corporativo", a pessoa já rolou o feed —
  ela não estava pensando nisso, e "produto" não é um hook, é um motivo pra
  ignorar.
- **A oferta tem que abrir com a dor ou o risco que a pessoa já carrega, mas
  talvez não tenha nomeado ainda.** "Você sabe se sua empresa está exposta a
  processo por assédio que ninguém denunciou?" para um gerente de RH ou
  técnico de segurança é uma pergunta que gera parada — porque é uma dor
  real do cargo, mesmo que a pessoa não estivesse pensando nisso agora.
- **O criativo precisa fazer o trabalho de despertar consciência do problema
  antes de apresentar a solução.** Isso é o oposto do Google Ads, onde a
  pessoa já sabe o que quer e só precisa ser convencida de que somos a
  melhor opção.

### 1.2 Nível de consciência do público e o que isso exige

A maior parte do público-alvo do FarolSeguro no Meta está em um destes três
estágios (usando o modelo de Eugene Schwartz):

1. **Inconsciente do problema** — o dono de PME ou o RH sabe genericamente
   que "compliance é importante", mas não sabe que a NR-1 já está em
   fiscalização e que a lei já exige um canal formal com anonimato. Precisa
   ser educado sobre o risco antes de qualquer coisa.
2. **Consciente do problema, inconsciente da solução** — o SESMT ou técnico
   de segurança sabe que precisa de "algum procedimento de denúncia" para o
   PGR, mas não sabe que existe uma categoria de produto pronta pra isso, ou
   acha que é um "projeto de implantação" caro e demorado.
3. **Consciente da solução, mas achando que é caro/complexo/genérico
   demais** — já ouviu falar de canal de denúncias, talvez já tenha pedido
   orçamento a um concorrente, e ficou com a impressão de que é coisa de
   empresa grande, com "agende uma demonstração" e proposta sob consulta.

**Nenhum desses três estágios está pronto para "compre agora".** É por isso
que a mensagem de topo de funil não pode vender feature ("triagem automática
de conflito de interesse", "criptografia AES-256-GCM") — isso é linguagem de
quem já decidiu comprar canal de denúncias e está comparando fornecedores.
Para quem ainda não sabe que tem o problema, feature é ruído. A ordem certa
é: **dor/risco → é mais simples do que você imagina → é mais barato do que
você imagina → prova (preço público, estatística, comparação) → CTA de baixo
atrito.**

### 1.3 Por que o destino é `/diagnostico`, não `/comecar`

`/comecar` pede CNPJ validado na Receita, telefone e double opt-in por
e-mail — é uma landing de conversão para quem **já decidiu comprar** e está
pronto pra fazer cadastro formal. Empurrar tráfego frio do Meta direto pra
lá é like pedir casamento no primeiro encontro: a fricção do formulário mata
a conversão de alguém que ainda está sendo apresentado ao problema.

`/diagnostico` (quiz de ~1 minuto) é o destino certo porque:

- **Baixo compromisso combina com baixa intenção.** Tráfego frio do Meta tem
  intenção de compra próxima de zero no momento do clique — o compromisso
  pedido tem que ser proporcional a isso.
- **O quiz continua a educação que o criativo começou.** Em vez de pedir
  dado cadastral, ele faz a pessoa responder perguntas sobre a própria
  empresa (tem CIPA? já teve caso de assédio? tem procedimento formal?) —
  isso aprofunda a consciência do problema exatamente enquanto ela ainda
  está no calor do hook do vídeo.
- **Gera um resultado personalizado, que é a "probabilidade de funcionar"
  da equação de oferta.** Sair do quiz com um enquadramento sobre a própria
  empresa é mais persuasivo do que qualquer anúncio, porque a pessoa chegou
  nessa conclusão sozinha, respondendo sobre a própria realidade.
- **É o ponto onde nasce first-party data para otimizar a campanha** —
  evento de "diagnóstico concluído" no Pixel/CAPI é o sinal de qualificação
  que o Meta pode aprender a replicar, coisa que "visualizou a home" não dá.

**Confirmação (atualizada em 01/08/2026):** o quiz de `/diagnostico` trocou
os selos categóricos ("Em conformidade" etc.) por selos probabilísticos —
"Provável obrigação", "Provavelmente coberto", "Sem obrigação aparente" —
e tirou a afirmação de que a empresa fica "sujeita a autuação e multa". Ele
não dá mais veredito jurídico, só indica um enquadramento provável. Isso
**não muda a recomendação de destino**: baixo atrito ainda combina melhor
com tráfego frio do que qualquer alternativa, e um enquadramento provável já
é resultado suficiente para gerar o "aha" que puxa pra `/comecar`. O que
muda é a copy — nenhum criativo pode prometer que o teste "diz se você é
obrigado" (verificado nos roteiros e nas copys da seção 5: nenhum usava essa
promessa categórica; os que existiam já falavam em "veja onde sua empresa
está exposta", que é compatível com um enquadramento provável).

Fluxo de funil pretendido: **anúncio (dor) → `/diagnostico` (quiz, baixo
atrito, gera consciência) → resultado do diagnóstico com CTA pra `/demo` ou
direto pra `/comecar` (agora com intenção alta) → cadastro.** O anúncio nunca
deveria linkar direto pra `/comecar` exceto em retargeting de quem já visitou
`/comecar` e abandonou — aí sim a pessoa já passou pela fricção mentalmente e
só precisa de um empurrão (ver seção 2.4).

---

## 2. Estrutura de campanha

Estrutura em três camadas — Awareness (frio), Consideração (morno, quem já
interagiu) e Conversão (quente, retargeting profundo). Nomenclatura sugerida
de campanha: `FS_[camada]_[objetivo]_[data]`.

### 2.1 Campanha 1 — Topo de funil (frio, objetivo Cadastro/Leads ou Tráfego
para `/diagnostico`)

Objetivo de campanha no Meta: **Leads** ou **Vendas** com evento customizado
de "diagnóstico concluído" como otimização, assim que houver Pixel/CAPI
configurado. Até lá, otimizar por **Tráfego para link** com o `/diagnostico`
como destino, olhando CTR e custo por clique no link como proxy.

Conjuntos de anúncio (ad sets) — cada um testando um recorte de público
amplo com o criativo fazendo a seleção real (a segmentação de cargo no Meta
é aproximada e sozinha nunca é fina o suficiente; quem filtra de verdade é o
hook):

| Ad set | Segmentação | Racional |
|---|---|---|
| AS1 — Cargo RH/DP | Interesses/cargo: Recursos Humanos, Departamento Pessoal, Gestão de Pessoas; comportamento "administradores de página de empresa" | Persona A direto |
| AS2 — Segurança do Trabalho | Interesses: Segurança do Trabalho, NR, CIPA, SESMT, Engenharia de Segurança | Persona B direto |
| AS3 — Donos/sócios de PME | Interesses: pequenas e médias empresas, gestão empresarial; comportamento "proprietários de pequenas empresas" (Meta Business behaviors) | Persona C |
| AS4 — Amplo por setor (indústria/logística) | Sem segmentação de interesse — só localização (Brasil) + exclusão de cargos irrelevantes; criativo fala com quem tem CLT/CIPA | Teste de público amplo, deixa o algoritmo achar padrão via aprendizado de conversão |
| AS5 — Amplo por setor (varejo/facilities/saúde) | Mesma lógica do AS4, mas criativo fala especificamente com dor de varejo multi-loja, limpeza, saúde | Nichar o *criativo*, não necessariamente a segmentação |

Exclusão em todos os conjuntos: idade abaixo de 22 anos (perfil de decisor
raramente está aí) e, quando o volume permitir, exclusão de quem já é
cliente (lista de e-mails/CNPJ, via Custom Audience — depende de dados, ver
2.3).

**Anti-público — não segmentar por "assédio no trabalho", "denúncia
anônima" como termo de busca de interesse.** Esses interesses tendem a
puxar o próprio trabalhador vítima querendo denunciar o empregador, que é o
anti-público do produto (não é quem compra). A segmentação certa é sempre
pelo lado de quem *gerencia* a empresa, nunca pelo lado de quem sofreria o
assédio.

### 2.2 Campanha 2 — Consideração (morno)

Público: quem visitou o site mas não chegou no diagnóstico, ou visitou
`/diagnostico` sem concluir, ou assistiu 50%+ de algum vídeo de topo de
funil (engajamento no Instagram/Facebook). Objetivo: reforçar prova social
(estatística, comparação de preço) e empurrar de volta pro diagnóstico ou,
se já tiver passado por lá, pra `/demo`.

Criativo aqui é mais direto que o de topo — pode abrir citando o produto,
porque a pessoa já sabe que ele existe.

### 2.3 Campanha 3 — Conversão / retargeting profundo (quente)

Este nível **só existe depois que houver tráfego suficiente e Pixel/CAPI
instrumentado** — hoje é desenho, não campanha ativa. Quando houver dados:

- **Custom Audience — visitantes de `/diagnostico` sem concluir** (7-14
  dias): criativo batendo na objeção mais comum de abandono de quiz (tempo,
  "não sei responder isso").
- **Custom Audience — concluiu diagnóstico mas não visitou `/comecar`**
  (14-30 dias): criativo de prova (preço, comparação, "leva minutos pra
  ativar").
- **Custom Audience — visitou `/comecar` mas não concluiu cadastro**
  (3-7 dias, janela curta porque é o público mais quente e mais perecível):
  criativo removendo fricção final — lembrar que é 30 dias grátis sem
  cartão, que o CNPJ é só pra validar que é empresa de verdade.
- **Custom Audience — visitou `/demo`**: criativo de comparação direta com
  concorrente (ângulo do preço).
- **Lookalike (semelhante)** a partir de clientes pagantes (lista de CNPJ/
  e-mail) ou, na falta disso, a partir de quem concluiu `/diagnostico`: **só
  fica viável com uma base mínima de conversões reais** — normalmente o
  Meta recomenda a partir de 100+ eventos de origem para uma semelhança
  minimamente confiável. Antes disso, lookalike é ruído.

**O que só é possível quando houver rastreamento (hoje não existe, marcar
como pendência de instrumentação):** Pixel do Meta instalado no site,
Conversions API (CAPI) do lado do servidor para eventos de cadastro/
pagamento (mais resiliente a bloqueio de cookie), evento customizado de
"diagnóstico concluído", evento de "trial iniciado" e evento de "assinatura
paga" para otimizar por valor real. Sem isso, a campanha otimiza pelo que
dá — cliques no link e, na melhor das hipóteses, Leads genéricos — e a
seção 3 (retargeting) fica em ordem de prioridade de implementação, não de
uso imediato.

### 2.4 Orçamento inicial

Ticket de entrada R$49/mês → orçamento de teste inicial na faixa de
**R$100/dia** por campanha de topo de funil (2x o ticket, conforme regra da
operação), dividido entre os ad sets de topo. Objetivo do início não é
lucrar — é gerar volume de dados de conversão pro algoritmo aprender quem é
o comprador. Ajustar depois de 3 dias / ~R$300 gastos por campanha (ver
seção 7).

---

## 3. Roteiros de criativo em vídeo

Regra de ouro em todos: **nada de abrir com logo, nada de abrir com o nome
do produto.** Todos são executáveis com um celular, sem produtora. Máximo
45 segundos cada. Onde houver depoimento encenado, o roteiro sinaliza
`[ENCENADO/ILUSTRATIVO]` — obrigatório manter essa identificação também na
peça final (texto na tela, tipo "cenário ilustrativo").

---

### Vídeo 1 — Dor direta (RH sobrecarregado)

**Formato:** UGC celular, pessoa falando direto pra câmera (encenado,
representando a persona, não um cliente real — sinalizar).

**Hook (0-2s), palavra por palavra:**
> "Se você é da área de RH, para o que você tá fazendo."

**Roteiro:**
- 0-2s — Hook acima, pessoa olhando direto pra câmera, sem sorrir, tom de
  quem vai avisar algo sério.
- 2-8s — "Você sabe me dizer, agora, o que a sua empresa faz quando alguém
  quer denunciar assédio sem ser identificado?" (pausa) "Se a resposta foi
  'a gente vê caso a caso', isso é um problema."
- 8-18s — "Desde maio a fiscalização trabalhista já pode cobrar
  procedimento de denúncia com anonimato garantido pra risco psicossocial.
  Não é 'depois'. É agora." Texto na tela reforçando: "NR-1 — fiscalização
  já vale desde 26/05/2026".
- 18-30s — "A maioria das empresas não tem isso formalizado. E tem canal de
  denúncia empresarial no mercado que custa uma fábrica de dinheiro por mês
  e ainda pede reunião de vendas pra falar o preço."
- 30-42s — "O FarolSeguro é diferente: preço publicado no site, a partir de
  R$49 por mês, e o canal fica no ar em minutos, sem projeto de
  implantação." Texto na tela: "farolseguro.com.br".
- 42-45s — CTA falado: "Faz o diagnóstico grátis de 1 minuto e vê onde sua
  empresa tá exposta."

**Texto na tela:** legendas cravadas em todas as falas (consumo sem som).

**CTA final (tela):** "Diagnóstico gratuito em 1 minuto → link na bio /
Saiba mais"

---

### Vídeo 2 — Curiosidade

**Formato:** Tela gravada (screen recording) simulando alguém mostrando
algo "que descobriu", com voz em off.

**Hook (0-2s):**
> "Descobri o motivo de uma empresa pagar R$650 por mês por algo que devia
> custar R$99."

**Roteiro:**
- 0-2s — Hook falado sobre tela preta com o texto "R$650 x R$99" surgindo.
- 2-10s — "Toda empresa de canal de denúncias esconde o preço no site. Você
  só descobre depois de marcar uma 'demonstração' com um vendedor." Tela
  mostra (recriação genérica, sem logo de concorrente real) um formulário
  típico de "agende uma demo".
- 10-22s — "Fui atrás de uma cotação real pra uma empresa de 23 funcionários
  e o valor que voltou foi R$650 por mês, por telefone, sem nada escrito."
  Texto na tela: "cotação real, empresa 23 colaboradores".
- 22-34s — "Só que empresa desse tamanho, no FarolSeguro, cai numa faixa
  de R$99 por mês — e o preço tá publicado no site, sem precisar ligar pra
  ninguém." Tela mostra print da tabela de preços da home do FarolSeguro.
- 34-42s — "A diferença não é o que o canal faz. É que um esconde o preço e
  o outro não."
- 42-45s — CTA: "Compara o preço da sua faixa em farolseguro.com.br."

**Texto na tela:** valores em destaque (R$650 / R$99), tipografia serifada
(Besley) sobre navy, âmbar só no "R$99".

**CTA final:** "Veja o preço da sua faixa, sem falar com vendedor"

---

### Vídeo 3 — Quebra de crença

**Formato:** Professor/explicador, pessoa em pé, quadro branco ou papel,
tom didático.

**Hook (0-2s):**
> "Seu canal de denúncias não falha por falta de canal. Falha por falta de
> anonimato de verdade."

**Roteiro:**
- 0-2s — Hook, pessoa desenhando um "X" grande num papel.
- 2-12s — "Toda empresa que já tem uma caixinha de sugestão, um e-mail de
  RH ou um formulário genérico acha que já resolveu o canal de denúncia.
  Só que se o funcionário desconfia que dá pra rastrear quem escreveu, ele
  simplesmente não escreve."
- 12-22s — Cita estatística: "Quase metade de quem sofre assédio moral não
  denuncia com medo de retaliação — o problema não é a vontade de
  denunciar, é a confiança no canal." (fonte: Exame — citar na tela como
  "fonte: Exame")
- 22-34s — "Um canal de verdade não pode nem tecnicamente saber quem
  escreveu. O FarolSeguro não coleta IP, não coleta navegador, não coleta
  localização de quem denuncia — isso é verificável, não é promessa de
  marketing."
- 34-42s — "Se seu canal hoje consegue technicamente descobrir quem
  denunciou, ele não é anônimo. É rastreável com um passo a mais."
- 42-45s — CTA: "Veja como funciona o anonimato verificável do
  FarolSeguro."

**Texto na tela:** frase de impacto no meio: "anônimo de verdade ≠ 'a gente
não vai olhar'".

**CTA final:** "Entenda o anonimato verificável → link na bio"

---

### Vídeo 4 — Prova/número

**Formato:** Texto sobre fundo (motion simples, sem rosto), estilo "slide
falado", boa pra quem prefere não aparecer.

**Hook (0-2s):**
> "Segundo a Grant Thornton, 63% das empresas brasileiras tiveram pelo
> menos um caso de fraude no último ano."

**Roteiro:**
- 0-2s — Hook em texto grande, navy de fundo, número em âmbar.
- 2-10s — "E a maioria desses casos não foi descoberta por auditoria. Foi
  descoberta por denúncia anônima." (fonte: Grant Thornton 2025, citar na
  tela)
- 10-20s — "Isso significa uma coisa simples: empresa sem canal de denúncia
  não tem menos fraude. Tem menos chance de descobrir a fraude que já
  existe."
- 20-32s — Estatística 2: "Estudo internacional (ACFE) mostra que quase
  metade das fraudes corporativas no mundo é descoberta assim: alguém
  denunciando." Texto: "~43% — ACFE Report to the Nations".
- 32-42s — "Ter um canal formal não é burocracia. É a forma mais barata de
  descobrir o que já tá acontecendo dentro da empresa."
- 42-45s — CTA: "Veja se sua empresa tá exposta — diagnóstico grátis."

**Texto na tela:** cada estatística com a fonte pequena, em Archivo, no
rodapé — transparência de fonte reforça credibilidade.

**CTA final:** "Diagnóstico gratuito de 1 minuto"

---

### Vídeo 5 — Comparação de preço (R$650 x R$99)

**Formato:** UGC celular, pessoa mostrando a tela do próprio celular pra
câmera (print real da home do FarolSeguro).

**Hook (0-2s):**
> "Isso aqui é ilegal? Não. É só um site que faz o que nenhum concorrente
> faz."

**Roteiro:**
- 0-2s — Hook, pessoa segurando o celular de frente, tela ainda escondida.
- 2-10s — "Toda empresa de canal de denúncia que eu procurei pede pra
  'agendar uma demonstração' pra saber o preço. Nenhuma publica o valor."
- 10-20s — Vira o celular mostrando a tabela de preço da home do
  FarolSeguro. "Essa aqui publica. R$49, R$99, R$299, R$799 — depende do
  tamanho da empresa, e tá lá, sem precisar falar com ninguém."
- 20-32s — "Na cotação que peguei de um concorrente pra empresa de 23
  funcionários, o valor foi R$650 por mês, por telefone. Na faixa
  equivalente do FarolSeguro, R$99."
- 32-42s — "Não é a mesma coisa esconder preço achando que o cliente não vai
  notar, e publicar preço porque não tem vergonha dele."
- 42-45s — CTA: "Vê o preço da sua faixa: farolseguro.com.br"

**Texto na tela:** tabela de preço em destaque, âmbar nos valores.

**CTA final:** "Compare sem falar com vendedor nenhum"

---

### Vídeo 6 — Medo de fiscalização (NR-1)

**Formato:** Texto sobre fundo, tom sério, sem rosto — cara de "aviso
oficial" (usa a estética Besley/navy do produto de propósito, remetendo a
"comunicado").

**Hook (0-2s):**
> "Isso já era pra estar em vigor desde maio. Se sua empresa não tem, já
> tá atrasada."

**Roteiro:**
- 0-2s — Hook, texto grande sobre navy.
- 2-14s — "Desde 26 de maio de 2026, a fiscalização do trabalho já pode
  cobrar da sua empresa um procedimento formal de recebimento de denúncia,
  com anonimato garantido, pra riscos psicossociais — isso é NR-1, item
  1.4.1.1. Não é uma proposta. Já tá valendo."
- 14-26s — "E, se sua empresa tem CIPA, a Lei 14.457 já pede um canal de
  denúncias formal desde 2023 — isso é regra separada, mais antiga."
- 26-36s — "Isso não substitui seu PGR nem seu GRO — é uma peça a mais que
  falta pra maioria das empresas de porte médio."
- 36-42s — "O FarolSeguro é um canal pronto, com relatório de conformidade
  pra mostrar pro auditor, no ar em minutos."
- 42-45s — CTA: "Veja se sua empresa já atende essas exigências —
  diagnóstico grátis."

**Nota (atualizada em 01/08/2026):** a fala original deste CTA dizia "veja
se sua empresa tá em conformidade" — "em conformidade" é conclusão jurídica
sobre a empresa do espectador, e o próprio rodapé do site diz "não prestamos
consultoria jurídica". Corrigido para não afirmar o que não se sabe a
partir de três respostas de quiz.

**Texto na tela:** citar a base legal com precisão (NR-1 1.4.1.1 e Lei
14.457/2022 art. 23) — igual ao roteiro falado, sem simplificar a ponto de
virar overclaim.

**CTA final:** "Diagnóstico de conformidade grátis"

---

### Vídeo 7 — Medo de processo trabalhista

**Formato:** Depoimento encenado `[ENCENADO/ILUSTRATIVO — sinalizar em
texto na tela: "cenário ilustrativo"]`, pessoa em ambiente de escritório
simples.

**Hook (0-2s):**
> "A pior ligação que um dono de empresa pode receber é a de um advogado
> falando 'vocês foram notificados'."

**Roteiro:**
- 0-2s — Hook, pessoa séria, olhando pra câmera.
- 2-6s — Texto na tela aparece: "cenário ilustrativo".
- 6-16s — "Empresas já foram condenadas na Justiça do Trabalho por assédio
  moral. E o que costuma pesar contra elas não é o caso em si — é não
  conseguir mostrar o que fizeram depois de saber." Texto: "cenário
  ilustrativo".
  <!-- SEM VALOR DE CONDENAÇÃO — corrigido em 01/08/2026. A versão anterior
       citava "R$10 mil a mais de R$150 mil". Pela pesquisa em
       multas-pesquisa.md, dos 10 casos levantados só 3 têm número de
       processo confirmado e NENHUM foi lido no site oficial do tribunal (o
       TST respondeu 403 em todas as tentativas). O caso de R$150 mil está
       classificado como fonte secundária, sem número de processo. A regra
       de copy-sem-parecer-juridico.md (frase 6) veta essa faixa em anúncio
       até parecer de advogado. O argumento que sobra é mais forte e não
       depende de número: o tribunal condena pela apuração ineficaz depois
       que a denúncia chega, não pela ausência abstrata de canal — e é
       exatamente isso que a trilha de auditoria entrega. -->
- 16-26s — "E o pior: 48,5% de quem sofre assédio moral não chega a
  denunciar dentro da empresa, por medo de retaliação ou demissão — é
  levantamento publicado pela Exame. Isso quer
  dizer que o processo, quando chega, geralmente pega a empresa
  completamente de surpresa."
- 26-36s — "Ter um canal de denúncia formal, anônimo de verdade, não evita
  todo processo — mas dá pra empresa a chance de tratar o problema antes
  dele virar um."
- 36-42s — "O FarolSeguro custa a partir de R$49 por mês. Um processo
  custa muito mais que isso."
- 42-45s — CTA: "Veja como funciona: farolseguro.com.br"

**Texto na tela:** valores de condenação exatamente como fornecidos no
briefing, sem arredondar pra cima; identificados como "valores reais de
processos, variam por caso" — não atribuir a nenhum cliente do FarolSeguro.

**CTA final:** "Conheça o FarolSeguro"

---

### Vídeo 8 — "Seu concorrente já tem"

**Formato:** UGC celular, tom de conversa entre colegas de profissão (ainda
representando persona, não cliente real).

**Hook (0-2s):**
> "Se o RH da empresa concorrente já resolveu isso e o seu não, isso vira
> diferença em auditoria e em licitação."

**Roteiro:**
- 0-2s — Hook falado direto.
- 2-12s — "Empresa que participa de licitação pública já sabe: a Lei
  14.133 cobra integridade e compliance de quem contrata com o governo.
  Empresa que já tem canal formal de denúncia sai na frente nessa
  avaliação."
- 12-24s — "E não é só licitação. Auditoria de compliance, devida
  diligência de fusão e aquisição, exigência de grandes clientes — cada
  vez mais empresa média sendo cobrada por coisa que só empresa grande
  tinha antes."
- 24-36s — "A boa notícia é que hoje isso não precisa de projeto de seis
  meses nem de orçamento de empresa grande. O FarolSeguro é feito pra
  empresa de porte médio, com preço publicado e ativação em minutos."
- 36-42s — Texto: "Não fique pra trás numa exigência que já é padrão."
- 42-45s — CTA: "Veja se sua empresa já atende: farolseguro.com.br"

**CTA final:** "Diagnóstico gratuito de 1 minuto"

---

### Vídeo 9 — Demonstração de produto

**Formato:** Tela gravada (screen recording real do produto), narração em
off, ritmo rápido.

**Hook (0-2s):**
> "Um canal de denúncia inteiro, do zero, em menos tempo que esse vídeo."

**Roteiro:**
- 0-2s — Hook, tela ainda preta com cronômetro visual começando a rodar no
  canto.
- 2-10s — Tela mostra o cadastro sendo preenchido (CNPJ, nome da empresa).
  "Sem ligação, sem vendedor, sem reunião marcada."
- 10-20s — Tela mostra o link do canal já gerado, pronto pra divulgar pros
  funcionários. "O canal já nasce no ar — é literalmente esse link que
  você compartilha."
- 20-32s — Tela mostra o formulário de denúncia do lado do denunciante:
  poucos campos, categorias claras. "Registrar uma denúncia leva menos de
  2 minutos — a maioria dos concorrentes usa formulário de quase 20
  campos."
- 32-42s — Tela mostra o protocolo gerado e a tela de acompanhamento
  anônimo (chat do caso). "E quem denunciou consegue voltar depois, com o
  protocolo, e continuar a conversa — sem nunca se identificar."
- 42-45s — CTA: "Testa 30 dias grátis, sem cartão."

**Texto na tela:** cronômetro visível no canto (elemento de tensão/ritmo).

**CTA final:** "30 dias grátis, sem cartão de crédito"

---

### Vídeo 10 — Anonimato verificável

**Formato:** Professor/explicador, tom técnico mas acessível.

**Hook (0-2s):**
> "A maioria dos canais de denúncia promete anonimato. Poucos conseguem
> provar."

**Roteiro:**
- 0-2s — Hook.
- 2-12s — "'Anônimo' virou uma palavra que todo canal de denúncia usa. Mas
  a pergunta certa não é se prometem — é o que tecnicamente conseguem
  coletar sobre quem denuncia."
- 12-24s — "O FarolSeguro não coleta IP de quem denuncia. Não coleta
  informação de navegador. Não coleta localização. Isso não é política de
  privacidade — é decisão de arquitetura: o dado simplesmente não é
  guardado."
- 24-34s — "E o conteúdo do relato fica criptografado — inclusive quem
  cita alguém como envolvido não vê o próprio caso, pra não ter conflito de
  interesse dentro da apuração."
- 34-42s — "Isso muda o comportamento de quem denuncia: quando a pessoa
  confia que realmente não dá pra rastrear, ela denuncia. É isso que faz o
  canal funcionar de verdade."
- 42-45s — CTA: "Entenda a arquitetura de anonimato: farolseguro.com.br"

**CTA final:** "Veja como funciona o anonimato"

---

### Vídeo 11 — O investigado que via a própria denúncia (conflito de
interesse)

**Formato:** Depoimento encenado `[ENCENADO/ILUSTRATIVO]`, narrativa em
primeira pessoa contando um cenário hipotético.

**Hook (0-2s):**
> "Imagina denunciar seu chefe e descobrir, meses depois, que era ele quem
> lia as denúncias."

**Roteiro:**
- 0-2s — Hook, pessoa olhando pra câmera, tom de "isso acontece mais do que
  você imagina".
- 2-6s — Texto na tela: "cenário ilustrativo".
- 6-18s — "Isso é mais comum do que parece: empresa monta um canal de
  denúncia, mas quem administra é do RH ou da diretoria — e às vezes é
  justamente a pessoa citada num relato que continua tendo acesso a ele."
- 18-30s — "É um problema de desenho, não de má intenção — mas destrói a
  confiança no canal inteiro assim que alguém percebe."
- 30-40s — "O FarolSeguro tem triagem automática pra isso: quem é citado
  pelo nome ou pelo setor num relato simplesmente não enxerga aquele caso —
  o sistema bloqueia antes de qualquer pessoa decidir manualmente."
- 40-45s — CTA: "Veja como funciona a triagem de conflito de interesse."

**Nota (atualizada em 01/08/2026):** a fala original dizia só "quem é citado
como envolvido", o que deixava aberto se a proteção reconhecia hierarquia
(ex.: "o chefe do denunciante"). Não reconhece — conferido em
`src/lib/caso/screening.ts`, o bloqueio automático é por **nome** ou **setor**
citados no texto do relato, e só isso; o sistema não sabe quem é o gestor
direto de quem denunciou, porque o denunciante é anônimo. A fala foi
ajustada para "citado pelo nome ou pelo setor", que é o que o produto de
fato garante — inclusive no exemplo do hook: só protege "seu chefe" se o
relato de fato o nomear ou citar o setor dele.

**CTA final:** "Saiba mais: farolseguro.com.br"

---

### Vídeo 12 — Onboarding rápido / "no ar em minutos"

**Formato:** UGC celular com cronômetro real (gravação contínua, sem corte,
pra provar o tempo).

**Hook (0-2s):**
> "Vou cronometrar quanto tempo leva pra colocar um canal de denúncia no
> ar. Bora."

**Roteiro:**
- 0-2s — Hook, pessoa mostrando o celular com cronômetro zerado, prestes a
  apertar "iniciar".
- 2-8s — Aperta o cronômetro, abre o site, começa o cadastro na tela.
- 8-22s — Narra enquanto preenche: "CNPJ, nome da empresa, faixa de
  colaboradores. Sem anexar contrato, sem falar com ninguém."
- 22-34s — Chega na tela final do cadastro. "Pronto — canal gerado." Mostra
  o cronômetro na tela (tempo real do processo).
- 34-42s — "Não existe 'projeto de implantação'. Não existe treinamento
  obrigatório de duas semanas. É isso."
- 42-45s — CTA: "Testa você mesmo, 30 dias grátis, sem cartão."

**Texto na tela:** cronômetro visível o tempo todo — é o elemento de prova.

**CTA final:** "30 dias grátis, sem cartão"

---

### Vídeo 13 — 2 minutos x 17 campos (fricção do denunciante)

**Formato:** Tela gravada, comparação lado a lado (edição simples, split
de tela ou "antes/depois").

**Hook (0-2s):**
> "Um canal de denúncia que ninguém usa não serve de nada. E a maioria não é
> usada por um motivo bem simples."

**Roteiro:**
- 0-2s — Hook.
- 2-12s — "Formulário de denúncia com quase 20 campos obrigatórios. Pra
  alguém com medo de ser identificado e sem tempo sobrando, isso é
  suficiente pra desistir no meio."
- 12-24s — Mostra (recriação genérica, sem nome de concorrente real) um
  formulário longo rolando. "Cada campo a mais é uma chance a mais da
  pessoa fechar a aba."
- 24-36s — Mostra o formulário real do FarolSeguro, curto. "O nosso é
  desenhado pra levar menos de 2 minutos — categoria, relato, pronto."
- 36-42s — "Canal de denúncia não é formulário de RH. É o momento mais
  delicado que alguém vai ter com a empresa. Tem que ser simples."
- 42-45s — CTA: "Veja o formulário: farolseguro.com.br"

**CTA final:** "Veja como é simples denunciar"

---

### Vídeo 14 — Depoimento encenado (persona RH) `[ENCENADO/ILUSTRATIVO]`

**Formato:** Depoimento encenado, pessoa representando a persona A (RH),
tom de conversa espontânea, sem roteiro decorado aparente.

**Hook (0-2s):**
> "Ninguém me ensinou isso na faculdade e agora é minha responsabilidade."

**Roteiro:**
- 0-2s — Hook, pessoa em ambiente de escritório informal.
- 2-6s — Texto na tela: "cenário ilustrativo — não representa cliente
  real".
- 6-16s — "Trabalho com RH numa empresa de porte médio e, de repente, isso
  virou parte do meu trabalho: garantir que a empresa tenha um jeito
  formal e anônimo de receber denúncia. Ninguém me treinou pra isso."
- 16-28s — "O que mais me assustava não era o problema em si — era não
  saber por onde começar, e imaginar que ia ser um projeto gigante,
  caro, com reunião atrás de reunião."
- 28-40s — "Encontrei uma opção com preço publicado, sem letra miúda, e
  que ficou pronta no mesmo dia. Isso tirou um peso enorme."
- 40-45s — CTA: "Se você tá na mesma situação, dá uma olhada:
  farolseguro.com.br"

**Texto na tela:** manter o aviso "cenário ilustrativo" visível por tempo
suficiente pra ser lido, não só um flash.

**CTA final:** "Veja o diagnóstico gratuito"

---

### Vídeo 15 — Checklist de fiscalização (formato explicador rápido)

**Formato:** Texto sobre fundo com narração, ritmo de checklist (bom para
Reels/Stories, alta retenção por ser "utilitário").

**Hook (0-2s):**
> "3 perguntas que separam empresa preparada de empresa exposta pra
> fiscalização."

**Roteiro:**
- 0-2s — Hook, texto "1, 2, 3" aparecendo em sequência rápida no fundo.
- 2-14s — "Primeira: sua empresa tem um procedimento formal, por escrito,
  pra receber denúncia com anonimato garantido? Não vale 'a gente conversa
  se acontecer'."
- 14-26s — "Segunda: se sua empresa tem CIPA, existe um canal de denúncias
  formalizado, do jeito que a Lei 14.457 pede desde 2023?"
- 26-36s — "Terceira: você conseguiria mostrar pra um auditor, hoje, um
  relatório de como isso funciona? Se a resposta pra qualquer uma dessas
  foi não, sua empresa tá exposta."
- 36-42s — "O FarolSeguro resolve as três, com relatório de conformidade
  pronto pro auditor."
- 42-45s — CTA: "Faça o diagnóstico gratuito de 1 minuto."

**CTA final:** "Diagnóstico gratuito → link na bio"

---

### Vídeo 16 — Anonimato que você pode conferir (novo, 01/08/2026)

**Por que este roteiro existe:** a home ganhou a seção `#anonimato`, com uma
tabela de duas colunas — "o que nunca é coletado" x "o que fica registrado".
É prova concreta, verificável, e resolve a objeção nº1 de quem decide
comprar canal de denúncia ("se não guarda nada, o que eu mostro pro
auditor?"). Formato ideal pra vídeo de tela, porque a peça inteira já existe
pronta no site.

**Formato:** Tela gravada (screen recording real da seção `#anonimato` da
home), narração em off, ritmo de "prova, não promessa".

**Hook (0-2s):**
> "Todo canal de denúncia promete anonimato. Poucos mostram uma lista do que
> não coletam."

**Roteiro:**
- 0-2s — Hook, tela ainda no topo da home, rolando pra baixo.
- 2-10s — Tela chega na seção "Anonimato que você pode conferir". "Aqui do
  lado esquerdo: o que a gente nunca coleta de quem denuncia." Tela destaca a
  coluna: IP, navegador e dispositivo, localização, identidade.
- 10-20s — "Reparou que não tem 'a gente promete não olhar'? É porque o
  dado simplesmente não existe pra olhar — decisão de arquitetura, não de
  política de privacidade."
- 20-32s — Tela passa pra coluna da direita. "E do lado direito, o que fica
  registrado: protocolo e senha que só quem denunciou possui, os fatos que
  a pessoa escreveu, anexos cifrados, mensagens do chat, trilha de
  auditoria." Tela destaca cada item.
- 32-42s — "Uma coluna protege quem relata. A outra é o que a empresa mostra
  pra fiscalização. Nenhuma das duas depende de confiar na nossa palavra —
  dá pra conferir agora, no site."
- 42-45s — CTA: "Vê a tabela completa: farolseguro.com.br"

**Texto na tela:** as duas colunas exatamente como aparecem no site (não
resumir nem trocar termos — é o texto que sustenta a alegação).

**CTA final:** "Confira o que a gente coleta — e o que não"

---

### Vídeo 17 — "E se a denúncia cair na mão de quem está sendo denunciado?"
(novo, 01/08/2026)

**Por que este roteiro existe:** é o gancho emocional reescrito da home — a
pergunta que qualquer gestor de RH já se fez sem admitir em voz alta. É mais
forte que o Vídeo 11 (mais antigo) porque usa o exemplo literal da página
(RH) e evita qualquer leitura de "proteção por hierarquia".

**Formato:** UGC celular, pessoa falando direto pra câmera, tom de quem
nomeia um medo que ninguém verbaliza.

**Hook (0-2s):**
> "E se a denúncia cair na mão de quem tá sendo denunciado?"

**Roteiro:**
- 0-2s — Hook, pausa depois da pergunta, sem responder ainda.
- 2-12s — "É o medo que trava qualquer canal de denúncia interno: e se eu
  denunciar alguém do RH, e for justamente alguém do RH que vai ler? E se
  for meu setor inteiro que decide o que acontece com o meu caso?"
- 12-24s — "No FarolSeguro, se o relato menciona o nome ou o setor de
  alguém do comitê, esse caso fica invisível pra essa pessoa — antes de
  aparecer na tela dela." Texto na tela: "Se o relato é sobre o RH, quem é
  do RH fica de fora."
- 24-34s — "E na dúvida, o sistema bloqueia. Não é 'a gente confia que vai
  ser justo' — é o próprio desenho do produto que impede o acesso."
- 34-42s — "Isso não é a mesma coisa que 'nunca o seu chefe direto vai ver'
  — o sistema não sabe organograma, o denunciante é anônimo. O que ele sabe
  é reconhecer nome e setor citados no relato, e bloquear."
- 42-45s — CTA: "Veja como funciona: farolseguro.com.br"

**Texto na tela:** a frase exata da home — "Se o relato é sobre o RH, quem é
do RH fica de fora. Na dúvida, o sistema bloqueia." — sem adaptar pra
"gestor" ou "chefe".

**CTA final:** "Aqui, ela não chega"

**Nota de precisão:** a fala das 34-42s existe de propósito — é a peça mais
sensível de todo o documento (promessa de proteção contra quem denunciado
foi), e o texto da própria home já evita a palavra "hierarquia". O roteiro
reforça isso falado, em vez de deixar como suposição do espectador.

---

### Vídeo 18 — Três números (novo, 01/08/2026)

**Por que este roteiro existe:** os bullets de frase do hero viraram três
números-âncora ("0 metadados de identificação", "2 min do relato ao
protocolo", "30 dias grátis para testar"). Número ancora mais que frase — é
o mesmo raciocínio do Vídeo 4 (prova/número), aplicado aos três números que
agora abrem a home.

**Formato:** Texto sobre fundo (motion simples, sem rosto), três blocos em
sequência, cada número entrando grande.

**Hook (0-2s):**
> "Três números que resumem o FarolSeguro melhor que qualquer explicação."

**Roteiro:**
- 0-2s — Hook, fundo navy.
- 2-14s — Número "0" entra grande em âmbar. "Zero metadados de
  identificação. A gente não coleta IP, navegador nem localização de quem
  denuncia — não é política, é arquitetura."
- 14-26s — Número "2 min" entra. "Dois minutos, do relato ao protocolo. Sem
  formulário de 17 campos, sem burocracia — quanto mais rápido, mais gente
  denuncia."
- 26-38s — Número "30 dias" entra. "Trinta dias grátis pra testar o canal em
  produção, de verdade, antes de decidir." Texto pequeno: "sem cartão para
  começar."
- 38-45s — "Três números, um canal só. Vê os detalhes no site."

**Texto na tela:** cada número gigante em Besley/âmbar, exatamente como
aparecem no hero da home — não arredondar nem parafrasear.

**CTA final:** "farolseguro.com.br"

---

## 4. Criativos estáticos (imagem/carrossel)

Identidade obrigatória em todas as peças: fundo navy profundo (#0a1b2c),
único acento âmbar (#f6a821) nunca dividido com outra cor de destaque,
títulos em Besley (serifada, "aviso oficial"), corpo em Archivo. Nada de
gradiente roxo, nada de ícone de IA genérico (robozinho, engrenagem
brilhante), nada de foto de banco de imagens sorridente demais — o tom é
"distintivo, não espalhafatoso".

---

### Estático 1 — "O aviso oficial" (imagem única, feed)

**Conceito visual:** fundo navy sólido, um feixe de luz âmbar fino cruzando
a peça na diagonal (remetendo ao farol da marca), tipografia Besley grande
centralizada — visual de placa/edital, não de banner promocional.

**Texto da peça:** "A fiscalização sobre risco psicossoclal já está
valendo. Sua empresa tem procedimento de denúncia com anonimato garantido?"

**Legenda de apoio (menor, rodapé):** "NR-1, item 1.4.1.1 — em vigor desde
26/05/2026."

---

### Estático 2 — Carrossel comparativo de preço (5 cartões)

**Conceito visual:** cada cartão é um "cartão de preço" minimalista, fundo
navy, número em âmbar gigante, sem foto — a lista de preço tratada como
elemento de design, não como tabela burocrática.

- **Cartão 1 (capa):** "Quanto custa um canal de denúncias? Ninguém te
  fala. A gente publica." — logo do FarolSeguro discreto no canto.
- **Cartão 2:** "1 a 19 colaboradores — R$49/mês"
- **Cartão 3:** "20 a 99 colaboradores — R$99/mês"
- **Cartão 4:** "100 a 499 colaboradores — R$299/mês"
- **Cartão 5:** "500 a 1999 colaboradores — R$799/mês" + rodapé: "Anual:
  paga 10 meses, usa 12. 30 dias grátis, sem cartão."

---

### Estático 3 — "R$650 x R$99" (imagem única, comparação)

**Conceito visual:** divisão vertical simples da peça em duas metades —
esquerda em navy mais escuro com texto neutro "cotação por telefone",
direita em navy com destaque âmbar "preço publicado". Sem logo de
concorrente, sem nome de concorrente — só o padrão de mercado descrito.

**Texto da peça (esquerda):** "Cotação real, empresa de 23 colaboradores:
R$650/mês. Por telefone."

**Texto da peça (direita):** "Faixa equivalente no FarolSeguro: R$99/mês.
Publicado no site."

**Rodapé:** "farolseguro.com.br — o único que mostra o preço antes de você
pedir."

---

### Estático 4 — Carrossel "Checklist da fiscalização" (4 cartões)

**Conceito visual:** cada cartão com um número grande em Besley e uma
caixa de checkbox desenhada à mão (traço fino âmbar) — estética de
formulário oficial, reforça o tom "aviso", não "propaganda".

- **Cartão 1 (capa):** "Checklist rápido: sua empresa passaria numa
  fiscalização de riscos psicossociais hoje?"
- **Cartão 2:** "☐ Existe um procedimento formal, por escrito, pra receber
  denúncia com anonimato garantido?"
- **Cartão 3:** "☐ Se sua empresa tem CIPA, existe canal de denúncias
  formalizado (Lei 14.457/2022)?"
- **Cartão 4:** "☐ Você teria um relatório pra mostrar pro auditor agora,
  sem preparar nada com antecedência?" + rodapé: "Marcou algum 'não'? Faça
  o diagnóstico gratuito de 1 minuto."

---

### Estático 5 — Anonimato verificável (imagem única, técnica)

**Conceito visual:** ilustração simples em linha (não foto, não ícone de
estoque) mostrando três elementos "riscados"/negados: IP, navegador,
localização — em traço âmbar sobre navy, estilo diagrama técnico, não
infográfico colorido.

**Texto da peça:** "Não coletamos IP. Não coletamos navegador. Não
coletamos localização. Anonimato que dá pra verificar, não só prometer."

**Rodapé:** "farolseguro.com.br"

---

### Estático 6 — Estatística em destaque (imagem única, prova)

**Conceito visual:** número gigante em âmbar ocupando o centro da peça,
fundo navy, sem foto — tratamento tipográfico puro.

**Texto da peça:** "59%. Das fraudes corporativas descobertas no Brasil no
último ano, a maioria veio de denúncia anônima." Rodapé pequeno: "Fonte:
Grant Thornton, 2025."

---

### Estático 7 — "O problema não é falta de vontade de denunciar" (carrossel
2 cartões)

**Conceito visual:** tipografia editorial, sem ilustração, tratamento de
"manchete de jornal antigo" (reforça Besley como fonte de "aviso oficial").

- **Cartão 1:** "48,5% de quem sofre assédio moral não denuncia. Motivo
  número um: medo de retaliação." (fonte: Exame, rodapé pequeno)
- **Cartão 2:** "O problema não é falta de coragem. É falta de confiança
  no canal. Anonimato verificável muda esse número."

---

### Estático 8 — Onboarding (imagem única, produto)

**Conceito visual:** print real da tela de cadastro do FarolSeguro
emoldurado dentro de um mockup simples de celular, sobre fundo navy com
feixe de luz âmbar — única peça do conjunto que mostra produto de verdade,
reservada pra fundo de funil / consideração.

**Texto da peça:** "Canal de denúncias no ar em minutos. Sem projeto de
implantação, sem reunião de vendas."

**Rodapé:** "30 dias grátis, sem cartão — farolseguro.com.br"

---

### Estático 9 — Carrossel "O que nunca é coletado x o que fica registrado"
(novo, 01/08/2026, 3 cartões)

**Por que este estático existe:** a tabela da nova seção `#anonimato` é
material de carrossel pronto — duas colunas de lista, contraste natural
entre "não" (âmbar riscado) e "sim" (âmbar cheio), sem precisar de
ilustração nova.

**Conceito visual:** mesma identidade do restante (navy #0a1b2c, âmbar
único, Besley nos títulos, Archivo no corpo). Cada cartão é uma lista
limpa, sem foto — os "✕" da coluna esquerda em traço fino, os "✓" da
direita em âmbar cheio, replicando o tratamento visual da própria home.

- **Cartão 1 (capa):** "Anonimato que você pode conferir." Subtítulo menor:
  "Não é promessa em contrato. É o que o sistema tecnicamente guarda — ou
  não guarda."
- **Cartão 2 — "O que nunca é coletado":** lista com "✕": Endereço IP ·
  Navegador e dispositivo · Localização · Identidade (a menos que a própria
  pessoa escolha se identificar).
- **Cartão 3 — "O que fica registrado":** lista com "✓": Protocolo e senha
  de acompanhamento, que só o denunciante possui · Fatos e datas que o
  denunciante escreveu · Anexos cifrados · Mensagens do chat · Trilha de
  auditoria do lado da empresa. Rodapé: "A coluna da esquerda protege quem
  relata. A da direita é o que você mostra à fiscalização."

**Regra aplicada:** a senha aparece na lista só como algo que "o
denunciante possui" — nunca como algo visível ou acessível pela empresa.
Não ilustrar a senha com um valor de exemplo dentro de um mockup de tela da
empresa (ver regra geral no topo do documento).

---

### Estático 10 — Três números (imagem única, novo, 01/08/2026)

**Por que este estático existe:** mesmo racional do Vídeo 18 — os três
números que abrem o hero da home (0 metadados, 2 min, 30 dias) funcionam
como prova rápida em formato estático, bom para feed e para Stories.

**Conceito visual:** três blocos numéricos grandes em Besley/âmbar, um
abaixo do outro ou em três colunas (testar as duas variações), fundo navy
sólido, sem foto — tratamento tipográfico puro, como o Estático 6.

**Texto da peça:**
"0 — metadados de identificação
2 min — do relato ao protocolo
30 dias — grátis para testar"

**Rodapé:** "farolseguro.com.br"

---

## 5. Copy de anúncio (texto primário, título, descrição)

Formato Meta: **texto primário** (o corpo, acima da imagem/vídeo),
**título** (abaixo, negrito, curto) e **descrição** (linha auxiliar,
opcional, nem sempre exibida — usar mesmo assim). Todas com CTA pra
`/diagnostico`, exceto a de retargeting profundo (marcada à parte).

### Ângulo — Dor direta

**Curta (~50 palavras):**
> Se você é do RH ou da segurança do trabalho: sua empresa tem, hoje, um
> jeito formal de receber denúncia com anonimato garantido? Se a resposta
> for "a gente vê caso a caso", isso já é um risco. Faça o diagnóstico
> gratuito de 1 minuto e veja onde sua empresa está exposta.

**Média:**
> A fiscalização sobre riscos psicossociais já está valendo desde maio de
> 2026. A maioria das empresas de porte médio ainda não tem um
> procedimento formal de denúncia, com anonimato garantido, documentado.
> Isso não é sobre ter razão ou não em algum caso específico — é sobre não
> ter nada formalizado quando alguém perguntar. O FarolSeguro resolve isso
> com preço publicado (a partir de R$49/mês) e ativação em minutos, sem
> projeto de implantação. Faça o diagnóstico gratuito e descubra onde sua
> empresa está exposta.

**Longa:**
> Pergunta rápida pra quem cuida de RH, segurança do trabalho ou é sócio
> de uma empresa de porte médio: se alguém quisesse denunciar assédio hoje
> na sua empresa, sem ser identificado, existe um caminho formal pra isso?
> Não "a gente conversa se acontecer" — um procedimento de verdade, com
> anonimato garantido, documentado.
> A maioria das empresas de 20 a 500 funcionários não tem. E a
> fiscalização sobre riscos psicossociais já está em vigor desde maio de
> 2026 — não é uma exigência futura.
> O problema é que a maior parte das soluções do mercado não publica
> preço, exige reunião de vendas e parece um projeto de seis meses. O
> FarolSeguro é o oposto: preço publicado na home (a partir de R$49/mês,
> por faixa de colaboradores), canal no ar em minutos, sem cartão de
> crédito pros primeiros 30 dias.
> Faça o diagnóstico gratuito de 1 minuto e veja exatamente onde sua
> empresa está exposta hoje.

**Título:** "Sua empresa tem canal de denúncia com anonimato garantido?"
**Descrição:** "Diagnóstico gratuito em 1 minuto — sem compromisso."

---

### Ângulo — Curiosidade

**Curta:**
> Descobrimos que uma empresa de 23 funcionários recebeu uma cotação de
> R$650/mês por telefone para um canal de denúncias. A faixa equivalente
> no FarolSeguro custa R$99/mês, e o preço está publicado no site. Veja a
> comparação completa.

**Média:**
> Toda empresa de canal de denúncias esconde o preço atrás de um "agende
> uma demonstração". Fomos atrás de uma cotação real: empresa de 23
> funcionários, R$650 por mês, por telefone, sem nada por escrito.
> A faixa equivalente no FarolSeguro é R$99 por mês — e está publicada na
> home, sem precisar falar com ninguém. A diferença não está em quem faz
> um canal melhor. Está em quem tem coragem de mostrar o preço antes de
> você perguntar.

**Longa:**
> Quisemos entender por que nenhum concorrente publica preço de canal de
> denúncias — então pedimos uma cotação real, como se fôssemos uma empresa
> comum, de 23 funcionários, com CIPA obrigatória.
> A resposta veio por telefone, depois de agendar uma "demonstração":
> R$650 por mês. Sem nada por escrito, sem tabela, sem opção de comparar
> antes de conversar com alguém.
> No FarolSeguro, a faixa equivalente de colaboradores custa R$99 por mês
> — e esse valor está publicado na home do site, junto com todas as
> outras faixas, de R$49 a R$799. Não existe letra miúda nem "sob
> consulta".
> Achamos que empresa de porte médio merece saber o preço antes de perder
> tempo com reunião de vendas. Veja a tabela completa e compare com o que
> você já cotou.

**Título:** "Cotação real: R$650/mês x R$99/mês pelo mesmo porte de
empresa"
**Descrição:** "Preço publicado, sem reunião de vendas."

---

### Ângulo — Quebra de crença

**Curta:**
> Seu canal de denúncias não falha por falta de canal. Falha quando o
> funcionário desconfia que dá pra descobrir quem escreveu. Anonimato
> verificável — não coletamos IP, navegador nem localização — é o que
> muda isso.

**Média:**
> Caixinha de sugestão, e-mail de RH, formulário genérico — toda empresa
> acha que já tem "um jeito" de receber denúncia. O problema é que, se o
> funcionário desconfia que dá pra rastrear quem escreveu, ele simplesmente
> não escreve. Quase metade de quem sofre assédio moral não denuncia por
> medo de retaliação.
> O FarolSeguro não coleta IP, navegador nem localização de quem denuncia
> — isso é verificável, não é promessa de marketing. É essa confiança que
> faz o canal ser usado de verdade.

**Longa:**
> A maioria das empresas já tem "algum jeito" de receber denúncia — um
> e-mail do RH, uma caixinha física, um formulário no site. O problema não
> é a existência do canal. É a confiança nele.
> Quando o funcionário desconfia — mesmo sem certeza — que dá pra
> descobrir quem escreveu, ele não denuncia. Não é falta de coragem: é
> cálculo de risco. Segundo levantamento publicado pela Exame, 48,5% de quem
> sofre assédio moral não denuncia por medo de retaliação ou demissão.
> Um canal anônimo de verdade não pode nem tecnicamente saber quem
> escreveu. É por isso que o FarolSeguro não coleta IP, não coleta
> informação de navegador e não coleta localização de quem denuncia — não
> é uma política escrita em algum termo de uso, é uma decisão de como o
> sistema foi construído.
> Se seu canal hoje conseguiria, tecnicamente, descobrir quem denunciou,
> ele não é anônimo — é rastreável com um passo a mais. Veja como funciona
> o anonimato verificável do FarolSeguro.

**Título:** "Anônimo de verdade, não só prometido"
**Descrição:** "Não coletamos IP, navegador nem localização."

---

### Ângulo — Prova/número

**Curta:**
> Segundo a Grant Thornton, 63% das empresas brasileiras registraram pelo
> menos um caso de fraude nos últimos 12 meses — e a maioria foi descoberta por denúncia anônima,
> não por auditoria. Veja se sua empresa tem esse canal formalizado.

**Média:**
> Segundo a Grant Thornton (2025), 63% das empresas brasileiras
> registraram ao menos um caso de fraude no último ano, e 59% desses casos
> foram descobertos por denúncia anônima — não por auditoria interna nem
> por acaso.
> Isso muda a forma de pensar sobre canal de denúncia: não é sobre "ter
> menos problema". É sobre ter mais chance de descobrir o problema que já
> existe, antes que ele fique grande demais pra resolver com discrição.

**Longa:**
> Um número que vale repetir: segundo a Grant Thornton (2025), 63% das
> empresas brasileiras tiveram pelo menos um caso de fraude registrado nos
> últimos 12 meses. E 59% desses casos foram descobertos por denúncia
> anônima — não por auditoria programada, não por acidente.
> Isso é consistente com o que estudos internacionais também mostram: o
> relatório ACFE (Report to the Nations) indica que cerca de 43% das
> fraudes corporativas no mundo são descobertas por denúncia.
> A conclusão prática é simples: empresa sem canal formal de denúncia não
> tem necessariamente menos fraude — tem menos chance de descobrir a
> fraude que já está acontecendo. Um canal anônimo, fácil de usar e barato
> de manter é, hoje, uma das formas mais custo-efetivas de reduzir esse
> ponto cego.

**Título:** "59% das fraudes descobertas por denúncia anônima"
**Descrição:** "Fonte: Grant Thornton, 2025. Veja o diagnóstico gratuito."

---

### Ângulo — Comparação de preço

(ver ângulo "Curiosidade" acima — mesmo dado, tom mais direto de oferta)

**Curta:**
> Canal de denúncias a partir de R$49/mês, com preço publicado — sem
> reunião de vendas, sem "sob consulta". Compare com o que você já cotou.

**Título:** "A partir de R$49/mês — preço publicado, sem letra miúda"
**Descrição:** "1 a 19 colaboradores: R$49. Veja sua faixa."

---

### Ângulo — Medo de fiscalização

**Curta:**
> Desde 26/05/2026, a fiscalização trabalhista já pode cobrar procedimento
> formal de denúncia com anonimato garantido para riscos psicossociais
> (NR-1, item 1.4.1.1). Não é uma exigência futura — já está valendo. Veja
> se sua empresa está preparada.

**Média:**
> A NR-1 já permite fiscalização sobre procedimentos de recebimento de
> denúncia com anonimato garantido para riscos psicossociais — em vigor
> desde 26 de maio de 2026. Se sua empresa tem CIPA, a Lei 14.457/2022
> também já exige um canal de denúncias formal, desde 2023.
> Isso não substitui seu PGR nem seu GRO — mas é uma peça que falta na
> maioria das empresas de porte médio. O FarolSeguro é um canal pronto,
> com relatório de conformidade para mostrar ao auditor, no ar em minutos.

**Longa:**
> Duas exigências legais, e nenhuma delas é "prepare-se para o futuro" —
> as duas já estão valendo.
> A NR-1, no item 1.4.1.1, já permite que a fiscalização cobre
> procedimentos formais de recebimento e acompanhamento de denúncias, com
> anonimato garantido, relacionados a riscos psicossociais. Isso está em
> vigor desde 26 de maio de 2026.
> Separadamente, se sua empresa tem CIPA, a Lei 14.457/2022 (art. 23) já
> exige um canal de denúncias formal — essa exigência é anterior, de 2023.
> Nenhuma das duas substitui o PGR ou o GRO da sua empresa — mas ambas
> cobram algo que a maioria das empresas de porte médio, mão de obra
> intensiva, ainda não tem formalizado.
> O FarolSeguro entrega exatamente isso: um canal com anonimato
> verificável, protocolo de acompanhamento e relatório pronto para mostrar
> ao auditor — com preço publicado a partir de R$49/mês e ativação em
> minutos, sem projeto de implantação.
> Faça o diagnóstico gratuito e veja onde sua empresa está exposta hoje.

**Título:** "A fiscalização sobre riscos psicossociais já está valendo"
**Descrição:** "NR-1, item 1.4.1.1 — desde 26/05/2026. Diagnóstico
gratuito."

---

### Ângulo — Medo de processo trabalhista

**Curta:**
> Nos processos de assédio moral, o que costuma pesar contra a empresa não
> é só o caso — é não conseguir mostrar o que ela fez depois de saber. Um
> canal com registro não evita todo processo, mas garante que exista essa
> resposta documentada.

**Título:** "O que a empresa fez depois de saber?"
**Descrição:** "Cada relato tratado vira evidência datada. Veja como
funciona."

<!-- SEM VALOR DE CONDENAÇÃO — corrigido em 01/08/2026, mesmo motivo do
     Vídeo 6: os valores de R$10 mil a R$150 mil vêm de casos que a pesquisa
     não conseguiu confirmar em fonte oficial (multas-pesquisa.md; TST
     bloqueou com 403), e copy-sem-parecer-juridico.md veta a faixa em
     anúncio até parecer de advogado. O ângulo reescrito é mais forte: usa o
     padrão real da jurisprudência (condena-se a apuração ineficaz, não a
     ausência abstrata de canal) e aponta direto para o que o produto
     entrega — trilha de auditoria. -->
<!-- QUANDO houver parecer: se o advogado confirmar dois ou três casos com
     número de processo, este é o primeiro ângulo a receber o número de
     volta. Valor concreto converte mais do que princípio — mas só com
     lastro. -->
<!-- ANEXO ao vídeo 6 e a este ângulo: a estatística dos 48,5% que não
     denunciam por medo de retaliação CONTINUA liberada. Tem fonte nomeada
     e verificável (Exame), diferente dos valores de condenação. -->


---

### Ângulo — "Seu concorrente já tem"

**Curta:**
> Licitação pública, auditoria de compliance, due diligence de fusão —
> cada vez mais processos cobram canal de denúncia formal, mesmo de
> empresas de porte médio. Veja se a sua já atende.

**Título:** "Cada vez mais exigido, mesmo fora de empresa grande"
**Descrição:** "Diagnóstico gratuito de 1 minuto."

---

### Ângulo — Demonstração de produto

**Curta:**
> Cadastro, canal no ar, formulário de denúncia com menos de 2 minutos
> para preencher — tudo isso sem falar com um vendedor. Veja como
> funciona na prática.

**Título:** "Canal de denúncias no ar em minutos"
**Descrição:** "30 dias grátis, sem cartão de crédito."

---

### Ângulo — Anonimato verificável

**Curta:**
> Não coletamos IP, navegador nem localização de quem denuncia. Isso é
> verificável, não é promessa de marketing. Veja como funciona o
> anonimato do FarolSeguro.

**Título:** "Anonimato que dá pra verificar"
**Descrição:** "Sem IP, sem navegador, sem localização."

---

### Ângulo — O que nunca é coletado x o que fica registrado (novo,
01/08/2026)

*(usa a nova seção `#anonimato` da home — leva pra `farolseguro.com.br/#anonimato`
ou pra `/diagnostico`, dependendo do teste)*

**Curta:**
> Do lado de quem denuncia: nunca coletamos IP, navegador, localização ou
> identidade. Do lado da empresa: protocolo, fatos, anexos cifrados e
> trilha de auditoria — tudo pronto pra fiscalização. As duas coisas ao
> mesmo tempo, sem depender de confiar na nossa palavra.

**Média:**
> Toda empresa de canal de denúncia promete anonimato. Poucas mostram uma
> lista do que tecnicamente não coletam.
> No FarolSeguro, isso está publicado: nunca coletamos IP, navegador,
> dispositivo, localização ou identidade de quem denuncia. E, ao mesmo
> tempo, cada caso gera protocolo, registro dos fatos, anexos cifrados,
> histórico do chat e trilha de auditoria — o que a sua empresa mostra à
> fiscalização.
> Uma coluna protege quem relata. A outra prova pra você que o canal
> funciona. Nenhuma das duas depende de confiar na nossa palavra.

**Título:** "O que nunca coletamos x o que fica registrado"
**Descrição:** "Anonimato verificável, não só prometido."

---

### Ângulo — "E se a denúncia cair na mão de quem está sendo denunciado?"
(novo, 01/08/2026)

**Curta:**
> É o medo que trava qualquer canal interno: e se quem lê minha denúncia
> for justamente a pessoa que estou denunciando? No FarolSeguro, se o
> relato menciona o nome ou o setor de alguém do comitê, o caso fica
> invisível para essa pessoa. Na dúvida, o sistema bloqueia.

**Média:**
> "E se a denúncia cair na mão de quem está sendo denunciado?" é a pergunta
> que qualquer gestor de RH já se fez, mesmo sem admitir em voz alta — e é
> o motivo pelo qual muita gente simplesmente não denuncia.
> No FarolSeguro, quando o relato menciona o nome ou o setor de alguém do
> comitê, esse caso fica invisível para essa pessoa, antes mesmo de aparecer
> na tela dela. Se o relato é sobre o RH, quem é do RH fica de fora. Na
> dúvida, o sistema bloqueia — não é uma promessa de boa conduta, é o
> próprio desenho do produto.

**Título:** "Aqui, ela não chega"
**Descrição:** "Se o relato é sobre o RH, quem é do RH fica de fora."

---

### Ângulo — Retargeting (cadastro iniciado, não concluído)

*(uso restrito à campanha de conversão profunda, seção 2.3, quando houver
dados de quem visitou `/comecar` sem concluir)*

**Curta:**
> Você chegou a começar o cadastro do FarolSeguro. São 30 dias grátis, sem
> cartão de crédito — o CNPJ é só para confirmar que é uma empresa de
> verdade. Termine em menos de 5 minutos.

**Título:** "Falta pouco — termine seu cadastro"
**Descrição:** "30 dias grátis, sem cartão."

---

## 6. Matriz de testes

### 6.1 Estrutura de teste: hook fixo de corpo, hook variável

A forma mais barata de descobrir o que funciona é travar o corpo do
roteiro e testar só o hook (0-2s) — porque é o hook que decide se a pessoa
para de rolar o feed, e ele é a variável mais barata de trocar (regravar
só os 2 primeiros segundos, ou até só recortar a legenda/thumbnail).

Prática recomendada:
- Escolher **um corpo vencedor** (ex.: Vídeo 1, dor direta) e gravar **3 a
  5 variações de hook** para o mesmo corpo: uma de dor, uma de curiosidade,
  uma de número, uma de pergunta direta, uma de quebra de crença.
- Subir todas as variações **no mesmo ad set**, não em ad sets separados —
  isso é o que permite comparar CTR de forma limpa, com o mesmo público e
  mesmo orçamento competindo.
- O hook vencedor (maior CTR e maior retenção nos primeiros 3 segundos, via
  métrica de "ThruPlay" ou "vídeo assistido até 3s") vira o novo padrão, e
  o próximo teste varia hook de novo, agora contra esse novo campeão.

### 6.2 Quantos criativos por conjunto

Começar com **4 a 6 criativos por ad set** de topo de funil — volume
suficiente pra dar ao algoritmo variedade sem diluir tanto que nenhum
criativo recebe verba relevante para virar dado confiável. Menos que isso,
o teste é lento; mais que isso, no início (antes de "queimar" R$300+ por
ad set), a plataforma raramente distribui verba de forma que dê pra julgar
todos igualmente.

### 6.3 O que julgar em cada etapa

| Etapa do funil | Métrica principal | O que ela mede |
|---|---|---|
| Scroll → visualização | CTR (taxa de clique no link) e retenção 3s do vídeo | Força do hook e do criativo |
| Clique → chegada na landing | Custo por clique no link | Eficiência de mídia (CPM x CTR) |
| Chegada → diagnóstico concluído | Taxa de conclusão do quiz | Fricção/interesse da landing, não do anúncio |
| Diagnóstico → cadastro iniciado | Taxa de avanço para `/comecar` | Força da oferta e do resultado do diagnóstico |
| Cadastro iniciado → trial ativo | Taxa de conclusão de cadastro | Fricção do formulário (CNPJ, telefone, double opt-in) |
| Trial → pago | Taxa de conversão trial→assinatura | Valor percebido durante os 30 dias grátis |

### 6.4 Por que não cortar criativo individual dentro do conjunto

O Meta **não distribui verba de forma igual** entre os criativos de um
mesmo ad set — o algoritmo joga a maior parte do orçamento nos primeiros
criativos que mostram sinal de performance, e deixa os demais com verba
simbólica, quase de amostra. Um criativo que recebeu R$8 de um orçamento
de R$300 **não foi testado — foi ignorado**. Julgar esse criativo como
"fraco" e cortá-lo individualmente é decisão tomada sem dado suficiente.

A forma certa de otimizar não é caçar o criativo fraco dentro do conjunto:
é olhar o **conjunto inteiro** depois do período mínimo (3 dias / ~R$300,
seção 7), decidir se o conjunto como um todo performa, e — se performar —
"aposentar" só os criativos que efetivamente receberam verba relevante e
ainda assim tiveram desempenho ruim, testando novos no lugar. Cortar micro-
gerenciando cada criativo individual, cedo demais, é o jeito mais rápido de
resetar o aprendizado do algoritmo sem aprender nada de verdade sobre o
que funciona.

---

## 7. Métricas e regras de otimização

### 7.1 O que observar

- **CPM** (custo por mil impressões) — termômetro de custo de leilão/
  público; sobe quando o público está saturado ou a concorrência de
  leilão aumenta.
- **CTR** (taxa de clique no link) — termômetro do criativo (hook +
  corpo).
- **Custo por clique no link** — combina CPM e CTR; é a primeira métrica
  de eficiência de mídia disponível, mesmo antes de qualquer evento de
  conversão configurado.
- **Custo por cadastro iniciado** (evento em `/comecar`, quando
  instrumentado) — mede o funil completo até a fricção do formulário.
- **Custo por diagnóstico concluído** (evento em `/diagnostico`, quando
  instrumentado) — proxy antecipado de qualificação, disponível bem antes
  de ter volume de assinaturas pagas pra otimizar por ROAS de verdade.
- **ROAS** (quando houver valor de assinatura associado ao evento de
  conversão) — a métrica final, mas a que demora mais para ter volume
  suficiente pra decisão confiável.

### 7.2 Regras de tempo (não mexer cedo demais)

**Não alterar orçamento, público ou criativo antes de 3 dias corridos ou
~R$300 gastos**, o que vier depois, por campanha/ad set. Um dia ruim
isolado é ruído estatístico, não sinal — otimizar por impulso em cima de
uma amostra pequena queima verba sem gerar aprendizado real.

### 7.3 Regras de pausa

- **ROAS abaixo de 1, com verba relevante já gasta (~R$300+):** pausar o
  ad set.
- **Prejuízo consistente por 3 dias seguidos** (ROAS abaixo de 1 todo dia,
  não só na média): desligar sem hesitar — isso não é ruído, é padrão.
- Antes de configurar ROAS diretamente (fase sem Pixel/CAPI ainda): usar
  como proxy o **custo por diagnóstico concluído** comparado ao valor de
  vida útil estimado de um cliente na faixa de entrada (LTV aproximado,
  mesmo grosseiro) — se o custo por lead qualificado já ultrapassar isso
  de forma consistente, é o mesmo sinal de pausa.

### 7.4 Regras de escala

- **ROAS acima de 2, estável por 5 dias** (não um pico isolado): candidato
  a escalar. Um dia de 3x seguido de um dia de 0,9x não é campanha
  escalável — é ruído com média boa; exigir consistência, não média.
- **Escalar em incrementos de 20% a 30%, nunca dobrando o orçamento de uma
  vez.** Aumento brusco reseta a fase de aprendizado do algoritmo e
  frequentemente derruba a performance que justificava o aumento.
- **Esperar 48 a 72 horas entre um aumento e o próximo**, para o algoritmo
  reabsorver o novo orçamento antes de julgar o resultado.

### 7.5 Diagnóstico por gargalo (não mexer em tudo ao mesmo tempo)

Antes de qualquer decisão, identificar **onde** no funil está o problema —
métricas diferentes exigem respostas diferentes, e mexer em tudo junto
impede aprender o que realmente funcionou:

| Sintoma | Gargalo | Ação |
|---|---|---|
| CTR baixo (poucas pessoas clicando) | **Criativo** — hook fraco ou público errado | Testar novos hooks no mesmo corpo (seção 6.1); revisar segmentação do ad set |
| Clicam, mas não chegam ao diagnóstico/cadastro | **Landing page** — fricção, carregamento lento, mensagem desalinhada com o anúncio | Revisar `/diagnostico`: tempo de carregamento, clareza das perguntas, coerência com a promessa do anúncio que trouxe o clique |
| Chegam e completam diagnóstico, mas não avançam para cadastro pago | **Oferta ou preço** — resultado do diagnóstico não convenceu, ou preço não bateu com percepção de valor | Revisar o resultado que o quiz entrega, reforçar prova social (comparação de preço, estatísticas), nunca é problema de "aumentar orçamento de mídia" |

A regra prática: **CPM e CTR isolados nunca dizem "pause tudo"** — eles
dizem **onde olhar**. ROAS ruim com CTR bom e taxa de conclusão de
diagnóstico baixa não é problema de criativo, é problema de landing — trocar
o vídeo não vai consertar isso.

---

## 8. Fadiga de criativo

### 8.1 Como identificar

Sinais de que um criativo (ou conjunto) que já funcionou está fadigado, não
quebrado por outro motivo:

- **CPM subindo enquanto CTR cai**, no mesmo público, sem mudança de
  configuração — sinal clássico de frequência alta (a mesma pessoa vendo o
  anúncio repetidas vezes, cada vez com menos efeito).
- **Frequência** (métrica do Gerenciador de Anúncios) subindo de forma
  consistente acima de ~3-4 no período de uma semana, num público que não
  foi ampliado.
- **Queda de performance sem nenhuma mudança de público, orçamento ou
  oferta** — se nada mudou do lado da campanha, o que mudou foi a resposta
  do público ao mesmo estímulo repetido.

### 8.2 O que fazer

- **Antes de matar a campanha, subir criativos novos** — na maioria dos
  casos, uma campanha que funcionava e parou não é a campanha nem o
  público: é o criativo específico que já foi visto demais pelas mesmas
  pessoas. Trocar o vídeo/imagem costuma recuperar a performance sem
  precisar recriar a campanha do zero.
- Priorizar **hooks novos sobre corpo novo** primeiro (mais barato de
  produzir, ver seção 6.1) — só investir em roteiro inteiramente novo se
  variações de hook não recuperarem CTR.
- Se o público específico estiver saturado (frequência alta mesmo com
  criativo novo), é sinal de que o **público**, não só o criativo, precisa
  de ampliação — voltar à seção 2.1 e testar um recorte mais amplo ou um
  ângulo de persona diferente.
- Manter um **fluxo constante de 2 a 4 criativos novos por semana** em
  produção, mesmo com a campanha saudável — isso é o que evita que a
  fadiga vire uma crise reativa, e mantém sempre algo novo pronto para
  substituir o que começar a cair.

---

## Resumo (10 linhas)

Documento completo criado em `docs/trafego/meta-ads-criativos.md`. Define
por que o Meta trabalha demanda latente e a mensagem precisa abrir na
dor/risco, nunca na feature, e por que o destino do anúncio frio deve ser
`/diagnostico` (baixo atrito) em vez de `/comecar` (alta fricção, CNPJ +
telefone + double opt-in). Estrutura três camadas de campanha — topo frio
por persona/setor, consideração morna, retargeting profundo — deixando
explícito o que só existe depois de Pixel/CAPI instrumentado. Traz 18
roteiros de vídeo completos (15 originais + 3 novos em 01/08/2026), cena a
cena, com hook literal, todos abaixo de 45s e executáveis com celular,
cobrindo dor, curiosidade, quebra de crença, prova, preço (R$650 x R$99),
fiscalização NR-1, processo trabalhista, "concorrente já tem",
demonstração, anonimato (incluindo a nova tabela `#anonimato`), conflito de
interesse (por nome/setor, sem hierarquia) e os três números do hero —
depoimentos encenados marcados como ilustrativos. Traz 10 estáticos em
navy+âmbar (8 originais + 2 novos), incluindo carrossel de preço, checklist
de fiscalização e o carrossel "o que nunca é coletado x o que fica
registrado". Copy pronta (3 variações + título + descrição) por ângulo
principal, incluindo dois ângulos novos ligados à tabela de anonimato e ao
gancho "e se a denúncia cair na mão de quem está sendo denunciado". Matriz
de testes explica hook fixo/corpo variável e por que nunca cortar criativo
individual dentro do conjunto. Regras de otimização replicam a política da
operação: 3 dias/R$300 mínimo antes de mexer, escala de 20-30% a cada
48-72h, e diagnóstico por gargalo (criativo x landing x oferta) antes de
qualquer corte. Precisão jurídica da NR-1 x Lei 14.457 mantida em todo o
texto, com valores de multa marcados para validação jurídica antes de irem
ao ar. Atualização de 01/08/2026 corrigiu 1 roteiro por violação da regra
"em conformidade" e ajustou 1 por precisão sobre a triagem de conflito
(nome/setor, nunca hierarquia), e formalizou a regra de nunca exibir a
senha de acompanhamento do lado da empresa em nenhum criativo.

