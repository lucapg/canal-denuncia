# Plano Operacional — Google Ads Search (FarolSeguro)

Documento operacional para montar e ligar a conta de Google Ads Search do
FarolSeguro (farolseguro.com.br). Escrito para ser executado sem pesquisa
adicional: estrutura de conta, palavras-chave com tipo de correspondência,
negativas, anúncios prontos para colar, extensões, lances, segmentações,
estimativas e regras de otimização.

> ## Atualizado em 04/08/2026 — anúncios que concluíam a situação legal do leitor
>
> Achado pela Pérola ao revisar os documentos de aquisição, e é uma falha de
> quem escreveu isto aqui: em 01/08 e 03/08 varri estes anúncios atrás de
> **valores** de multa e de condenação, e limpei todos. Não varri a família de
> claims que o site inteiro perdeu no mesmo período — conclusão sobre a
> situação jurídica de quem lê e promessa de conformidade. Nove peças passaram:
>
> | Era | Virou | Por quê |
> |---|---|---|
> | Multa NR-1: Veja os Valores | Multa da NR-1: Entenda | Prometia número que não publicamos |
> | Evite Multa por Falta de Canal (2x) | Prove o Que Sua Empresa Fez | Multa + relação de causa que não afirmamos |
> | Cumpra a NR-1 Sem Complicar (3x) | O Que a NR-1 Pede na Prática | "Cumpre a NR-1" é conclusão jurídica |
> | Veja se Sua Empresa é Obrigada (3x) | Sua Empresa se Enquadra? | Pergunta no lugar de veredito (frase 4) |
> | NR-1 Exige Este Canal? (3x) | O Que a NR-1 Pede? | A NR-1 exige *procedimentos*, não "canal" (regra 4) |
> | ...descubra se sua empresa é obrigada (2x) | ...veja onde o seu caso se enquadra | Idem frase 4 |
> | ...Regularize sua empresa agora (2x) | ...Veja o que a norma pede | Pressupõe que quem lê está irregular |
> | Descumprir a NR-1... Regularize antes | Descumprir norma... Entenda o que muda | Idem |
>
> Todos os títulos seguem ≤30 e as descrições ≤90 caracteres, conferidos em
> Unicode (acento conta 1 caractere, não 2 — `awk`/`wc -c` mentem aqui).
>
> **Lição para a próxima varredura:** conferir por FAMÍLIA de claim, não por
> palavra. Buscar "R$" e "multa" não encontra "Cumpra a NR-1".

> ## Atualizado em 01/08/2026
>
> A landing mudou depois deste documento ter sido escrito (conferido contra
> `src/app/page.tsx` e `src/app/diagnostico/Quiz.tsx` real, hoje). Resumo do
> que mudou aqui e por quê:
>
> - **"Sem cartão" corrigido em 14 títulos de RSA.** O hero trocou o rótulo
>   curto "sem cartão" por um texto sem essa expressão — comentário no
>   próprio código explica que, em rótulo curto e sem frase ao redor, "sem
>   cartão" é ambíguo e pode ser lido ao contrário ("só aceitam cartão"). Um
>   título de RSA (máx. 30 caracteres, sem frase ao redor) é exatamente esse
>   tipo de rótulo curto — o mesmo risco se aplica. Troquei "30 Dias Grátis,
>   Sem Cartão" e "Sem Cartão, Sem Compromisso" por versões inequívocas em
>   toda ocorrência (seção 4). As descrições (80-90 caracteres, frase
>   inteira) já diziam "sem cartão de crédito" ou tinham contexto suficiente
>   — não precisaram de correção.
> - **Grupo 1.4 (Anônimo/Confidencial) ganhou títulos e descrições novos**
>   aproveitando a seção nova `#anonimato` (tabela "o que nunca é coletado"
>   x "o que fica registrado") e o gancho emocional mais forte da página
>   hoje: "E se a denúncia cair na mão de quem está sendo denunciado?". Ver
>   seção 4.4.
> - **Grupo 1.1 (Genérico) ganhou um título e uma descrição** ancorados nos
>   três números novos do hero ("0 metadados de identificação").
> - **Corrigido um erro pré-existente e mais grave que qualquer mudança de
>   landing:** a descrição 1 do grupo 2.3 (Multas e Fiscalização) citava
>   "R$12 mil" — um valor de multa foi ao ar em texto de anúncio, violando a
>   própria regra deste documento (seção 2.3: "NENHUM VALOR DE MULTA PODE IR
>   AO AR"). Substituída por uma versão sem valor, no mesmo padrão das
>   demais descrições do grupo.
> - **Página de destino do grupo 1.4 atualizada** de `/` genérica para
>   `/#anonimato` — a seção nova responde exatamente à busca por anonimato,
>   então não é mais preciso esperar por teste A/B para linkar direto nela.
> - **Sitelinks novos:** "Anonimato Verificável" (→ `/#anonimato`) e
>   "Dúvidas de Pagamento" (→ `/#faq`, que agora responde objetivamente "não
>   pede cartão" — objeção comum de comprador B2B que teme só aceitarmos
>   cartão).
> - **Seções 6 e 10 (medição) atualizadas para o gateway Asaas**, decidido em
>   01/08/2026 (`destravamentos-tecnicos.md`): nova hierarquia de conversão
>   (cadastro confirmado agora vs. pagamento confirmado via webhook, quando
>   existir) e o risco real de a compra cair fora da janela de conversão do
>   Google Ads, já que o pagamento só acontece ~30 dias (fim do trial) depois
>   do clique.
> - **Reforçada, na seção 2.3, a restrição de não citar a Lei 12.846/2013
>   como obrigação para PME sem contrato com poder público** — a palavra-chave
>   de captura continua válida, a landing (`/base-legal`) continua explicando
>   a lei como conteúdo informativo, mas nenhum título/descrição deve tratá-la
>   como exigência da empresa anunciante.
> - **Nenhuma mudança nas palavras-chave, negativas, estrutura de campanhas,
>   segmentações ou regras de otimização** — nada ali dependia da copy da
>   landing.
> - **Dois achados incidentais, sem relação com a landing, corrigidos por
>   estarem na área editada:** (1) a seção 6 citava "Pendências, seção 9" em
>   duas referências cruzadas — Pendências sempre foi a seção 10 neste
>   documento, número errado desde a versão original; (2) o sitelink "Veja os
>   Preços" apontava para `/` genérica — passou a apontar para `/#precos`,
>   que já existia e é mais preciso para esse texto de link.

---

**Convenção de correspondência usada neste documento:**
- `[termo]` = correspondência **exata**
- `"termo"` = correspondência de **frase**
- `+termo +termo` = correspondência **ampla modificada**

Nota técnica: o Google aposentou oficialmente a correspondência ampla
modificada (BMM) em julho de 2021 e incorporou o comportamento dela à
correspondência de frase. Isso significa que, na interface atual, não existe
mais a opção "ampla modificada" — ao cadastrar as palavras deste documento,
o operador deve inserir os termos marcados com `+` como frase (`"termo"`),
que hoje já cobre variações próximas (plural, singular, ordem de palavras,
preposições). Correspondência **ampla** pura (sem `+` nem aspas) só deve ser
usada nos grupos de Produto/Comercial, e apenas depois que houver histórico
de conversão e Lances Inteligentes ativos — ampla sem dados de conversão gasta
verba com ruído.

---

## 1. Estrutura de conta

Estrutura por **intenção de busca**, não por produto (o FarolSeguro tem um
produto só — a estrutura por produto não faz sentido aqui). A ideia é separar
buscas por onde a pessoa está na decisão de compra: já sabe o que quer
(comercial), sabe que tem um problema legal mas não sabe a solução (legal),
já conhece a marca (defensiva) ou está comparando com concorrente
(conquest).

```
Conta FarolSeguro
├── Campanha 1 — Produto/Comercial (Alta Intenção)     [LIGAR PRIMEIRO]
│   ├── 1.1 Canal de Denúncias — Genérico
│   ├── 1.2 Canal de Denúncias — Preço/Custo
│   ├── 1.3 Canal de Denúncias — PME/Pequena Empresa
│   └── 1.4 Canal de Denúncias — Anônimo/Confidencial
├── Campanha 2 — Obrigação Legal (NR-1 / CIPA / 14.457) [LIGAR JUNTO, semana 1]
│   ├── 2.1 NR-1 Riscos Psicossociais 2026
│   ├── 2.2 CIPA / Lei 14.457
│   └── 2.3 Multas e Fiscalização
├── Campanha 3 — Marca/Defensiva                        [LIGAR DIA 1, orçamento mínimo]
│   └── 3.1 Marca FarolSeguro
└── Campanha 4 — Concorrentes (Conquest)                 [LIGAR DEPOIS, semana 3-4+]
    ├── 4.1 Concorrentes — Genérico/Comparação
    └── 4.2 Concorrentes — Marca Específica
```

### Ordem de ativação e por quê

1. **Campanha 1 (Produto/Comercial) — liga primeiro, no dia 1.** É o tráfego
   mais próximo da compra: quem busca "canal de denúncias para empresas" ou
   "canal de denúncias preço" já decidiu que precisa de uma solução, só está
   escolhendo fornecedor. É onde o preço público e o "30 dias grátis sem
   cartão" — as duas armas que nenhum concorrente tem — pesam mais. É também
   a campanha que gera dados de conversão mais rápido, essenciais para as
   campanhas 2 e 4 evoluírem depois.

2. **Campanha 3 (Marca) — liga junto, no dia 1, com orçamento simbólico
   (R$10-20/dia).** CPC de marca é baixo e o risco de não ter é alto: se
   algum concorrente comprar "farolseguro" como palavra-chave, ele aparece
   acima do site oficial na busca. É seguro de barata que não compete por
   orçamento relevante com as outras campanhas.

3. **Campanha 2 (Obrigação Legal) — liga na mesma semana, campanha
   separada com orçamento próprio.** O gatilho é forte agora: a fiscalização
   de riscos psicossociais da NR-1 está ativa desde 26/05/2026 (hoje é
   01/08/2026 — o prazo já passou), e quem busca "NR-1 riscos psicossociais
   2026" ou "multa NR-1" está descobrindo uma obrigação, não comparando
   fornecedores. O CPA aqui tende a ser mais alto porque o funil é mais
   longo — a pessoa ainda precisa entender que precisa de um canal antes de
   comprar um. Por isso a página de destino do grupo 2.1/2.2 é o
   `/diagnostico` (responde "minha empresa é obrigada?" em 3 perguntas, sem
   fricção de cadastro) e não direto o `/comecar`.

4. **Campanha 4 (Concorrentes) — liga por último, só depois de ter dados de
   conversão das campanhas 1 e 2 (recomendo semana 3-4 em diante).** CPC de
   termos de marca de terceiros costuma ser mais caro e o Ad Rank de quem
   não tem histórico de conversão sofre mais nessas disputas. Além disso, é
   preciso ter a Estratégia de Lance calibrada (ver seção 6) antes de gastar
   verba competindo por cliques caros. Ligar essa campanha cedo demais,
   sem dado nenhum, é queimar orçamento no leilão mais competitivo da conta.

**Atenção jurídica sobre a Campanha 4:** é permitido comprar termos de marca
de concorrente como palavra-chave no Google Ads. **Não é permitido usar a
marca do concorrente no texto do anúncio** (título, descrição, sitelink) sem
autorização — isso é o gatilho mais comum de reprovação por parte do Google
e risco de notificação extrajudicial do concorrente. Os anúncios da seção 5.4
foram escritos sem citar nenhuma marca concorrente, só a proposta de valor
(preço público vs. "agende uma demonstração").

---

## 2. Grupos de anúncios, palavras-chave e página de destino

### Campanha 1 — Produto/Comercial (Alta Intenção)

#### 1.1 Canal de Denúncias — Genérico
**Página de destino:** `/` (home — tem preço e comparativo com concorrentes,
é a página que mais rapidamente estabelece confiança antes de pedir CNPJ).

| Palavra-chave | Correspondência |
|---|---|
| canal de denúncias | "canal de denúncias" |
| canal de denúncias | [canal de denúncias] |
| canal de denúncias para empresas | "canal de denúncias para empresas" |
| plataforma canal de denúncias | "plataforma canal de denúncias" |
| software canal de denúncias | "software canal de denúncias" |
| canal de ética para empresa | "canal de ética para empresa" |
| canal de denúncias corporativo | "canal de denúncias corporativo" |
| sistema de denúncias empresa | "sistema de denúncias empresa" |
| ouvidoria interna empresa | "ouvidoria interna empresa" |
| canal confidencial empresa | "canal confidencial empresa" |
| canal confidencial | "canal confidencial" |
| melhor canal de denúncias para empresa | "melhor canal de denúncias para empresa" |
| como implementar canal de denúncias | "como implementar canal de denúncias" |
| ROI canal de denúncias | "ROI canal de denúncias" |
| canal de denúncias empresa | +canal +denúncias +empresa |

#### 1.2 Canal de Denúncias — Preço/Custo
**Página de destino:** `/` (a home publica preço — é literalmente a resposta
à busca; nenhum concorrente pode fazer o mesmo).

| Palavra-chave | Correspondência |
|---|---|
| canal de denúncias preço | "canal de denúncias preço" |
| canal de denúncias preço | [canal de denúncias preço] |
| quanto custa canal de denúncias | "quanto custa canal de denúncias" |
| valor canal de denúncias | "valor canal de denúncias" |
| canal de denúncias barato | "canal de denúncias barato" |
| mensalidade canal de denúncias | "mensalidade canal de denúncias" |
| canal de denúncias custo mensal | "canal de denúncias custo mensal" |
| preço canal de ética empresa | "preço canal de ética empresa" |
| canal de denúncias mais barato | "canal de denúncias mais barato" |
| tabela de preços canal de denúncias | "tabela de preços canal de denúncias" |
| plano canal de denúncias | +plano +canal +denúncias |

#### 1.3 Canal de Denúncias — PME/Pequena Empresa
**Página de destino:** `/` (comparativo e faixas de preço por porte de
empresa reforçam o encaixe imediato para quem busca por porte).

| Palavra-chave | Correspondência |
|---|---|
| canal de denúncias pequena empresa | "canal de denúncias pequena empresa" |
| canal de denúncias PME | "canal de denúncias PME" |
| canal de denúncias PME | [canal de denúncias pme] |
| canal de denúncias para pequenas empresas | "canal de denúncias para pequenas empresas" |
| compliance para pequena empresa | "compliance para pequena empresa" |
| canal de denúncias terceirizado | "canal de denúncias terceirizado" |
| canal de denúncias simples | "canal de denúncias simples" |
| canal de denúncias fácil de implantar | "canal de denúncias fácil de implantar" |
| contratar canal de denúncias | "contratar canal de denúncias" |
| canal de denúncias sem burocracia | "canal de denúncias sem burocracia" |

#### 1.4 Canal de Denúncias — Anônimo/Confidencial
**Página de destino:** `/#anonimato` — **atualizado em 01/08/2026.** A home
ganhou uma seção nova só sobre isso, com tabela comparando "o que nunca é
coletado" x "o que fica registrado". Antes dessa seção existir, a
recomendação era manter a home genérica e só considerar teste A/B para
`/base-legal` ou uma landing dedicada; agora não é preciso esperar — o
destino que responde direto à busca já existe na própria home, então linkar
na âncora é estritamente melhor que cair no topo da página.

| Palavra-chave | Correspondência |
|---|---|
| canal de denúncias anônimo empresa | "canal de denúncias anônimo empresa" |
| canal de denúncias anônimo | "canal de denúncias anônimo" |
| canal de denúncias confidencial | "canal de denúncias confidencial" |
| denúncia anônima corporativa | "denúncia anônima corporativa" |
| ouvidoria anônima empresa | "ouvidoria anônima empresa" |
| canal de denúncias sigiloso | "canal de denúncias sigiloso" |
| canal de denúncias sem identificação | "canal de denúncias sem identificação" |
| como garantir anonimato denúncia empresa | "como garantir anonimato denúncia empresa" |
| canal de denúncias whatsapp | "canal de denúncias whatsapp" |

> **Atenção ao termo "canal de denúncias whatsapp":** existe volume de busca
> real, mas **o FarolSeguro não tem canal por WhatsApp**. Mantenha esse termo
> só em correspondência de frase dentro deste grupo comercial (a pessoa está
> comparando formatos, não necessariamente exige WhatsApp), e o anúncio deste
> grupo **nunca deve prometer WhatsApp**. Monitore a taxa de rejeição desse
> termo especificamente nas primeiras duas semanas; se o CTR for alto e a
> conversão for zero, mova para negativa de frase.

---

### Campanha 2 — Obrigação Legal (NR-1 / CIPA / 14.457)

#### 2.1 NR-1 Riscos Psicossociais 2026
**Página de destino:** `/diagnostico` (quiz de 3 perguntas — responde
exatamente a dúvida "minha empresa é obrigada?" sem pedir dado nenhum;
de lá o próprio fluxo direciona para `/comecar` quem se qualifica).

| Palavra-chave | Correspondência |
|---|---|
| NR-1 riscos psicossociais | "NR-1 riscos psicossociais" |
| NR-1 riscos psicossociais 2026 | "NR-1 riscos psicossociais 2026" |
| NR-1 riscos psicossociais 2026 | [nr-1 riscos psicossociais 2026] |
| NR-1 prazo | "NR-1 prazo" |
| NR-1 obrigatoriedade | "NR-1 obrigatoriedade" |
| NR-1 quando entra em vigor | "NR-1 quando entra em vigor" |
| NR-1 empresas obrigadas | "NR-1 empresas obrigadas" |
| PGR riscos psicossociais obrigatório | "PGR riscos psicossociais obrigatório" |
| item 1.4.1.1 NR-1 | "item 1.4.1.1 NR-1" |
| canal de denúncias NR1 | "canal de denúncias NR1" |
| NR-1 canal de denúncias | +NR-1 +canal +denúncias |

#### 2.2 CIPA / Lei 14.457
**Página de destino:** `/diagnostico` para as buscas de dúvida
("como saber se preciso de CIPA"), reforçado por `/base-legal` como página
de apoio nos anúncios de sitelink (ver seção 5).

| Palavra-chave | Correspondência |
|---|---|
| como saber se preciso de CIPA | "como saber se preciso de CIPA" |
| CIPA obrigatória quantos funcionários | "CIPA obrigatória quantos funcionários" |
| lei 14.457 canal de denúncias | "lei 14.457 canal de denúncias" |
| lei 14.457 canal de denúncias | [lei 14.457 canal de denúncias] |
| lei 14.457 obrigatoriedade | "lei 14.457 obrigatoriedade" |
| canal de denúncias trabalhistas | "canal de denúncias trabalhistas" |
| empresa precisa de CIPA | "empresa precisa de CIPA" |
| CIPA e canal de denúncias | "CIPA e canal de denúncias" |
| obrigatoriedade canal de denúncias empresa | "obrigatoriedade canal de denúncias empresa" |

#### 2.3 Multas e Fiscalização
**Página de destino:** `/base-legal` (guia jurídico extenso — quem busca
valor de multa quer profundidade e fonte, não um quiz rápido; a página tem o
embasamento que gera confiança para depois seguir para `/comecar`).

| Palavra-chave | Correspondência |
|---|---|
| multa NR-1 | "multa NR-1" |
| multa NR-1 | [multa nr-1] |
| multa descumprimento NR-1 | "multa descumprimento NR-1" |
| fiscalização NR-1 | "fiscalização NR-1" |
| fiscalização riscos psicossociais 2026 | "fiscalização riscos psicossociais 2026" |
| valor multa NR-1 | "valor multa NR-1" |
| quanto é a multa da NR-1 | "quanto é a multa da NR-1" |
| multa assédio moral empresa | "multa assédio moral empresa" |
| lei anticorrupção 12.846 canal de denúncias | "lei anticorrupção 12.846 canal de denúncias" |
| lei 14.133 canal de denúncias | "lei 14.133 canal de denúncias" |

> **NENHUM VALOR DE MULTA PODE IR AO AR — atualizado em 01/08/2026.**
> A pesquisa registrada em `multas-pesquisa.md` foi atrás das fontes primárias
> e **não confirmou nenhuma** das duas faixas que circulavam: nem a da NR-28
> Anexo I (R$2.396,35 a R$6.708,08) nem a da Portaria MTE 1.131/2025
> (R$632,27 a R$12.645,30). As duas aparecem apenas em blogs, que se copiam
> entre si. Pior: surgiu um **terceiro** conjunto divergente (segurança do
> trabalho, R$693,11 a R$6.935,56, atribuído à Portaria MTP 667/2021) e uma
> atualização da NR-28 pela **Portaria MTE 104/2026** (29/01/2026) cujo texto
> não pôde ser lido — pode ser justamente a peça que reconcilia tudo.
> Enquanto um advogado não fechar o número, os anúncios falam de risco de
> autuação e de condenação **sem citar valor**. Citar cifra errada em anúncio
> de compliance é o pior erro possível: destrói a autoridade que é o próprio
> produto.

> **Cuidado à parte com a palavra-chave "lei anticorrupção 12.846 canal de
> denúncias" — reforçado em 01/08/2026.** Mantenha como palavra-chave de
> captura (tem volume de busca real e a landing `/base-legal` explica a lei
> como conteúdo informativo, sem prometer nada). Mas **não escreva título ou
> descrição que trate a Lei 12.846/2013 como obrigação da empresa
> anunciante** — ela mira programas de integridade de quem contrata com o
> poder público ou é investigada por corrupção, não a PME média que busca
> "canal de denúncias barato". Nenhum título/descrição deste grupo cita
> 12.846 hoje; se algum for adicionado depois, mantenha essa régua.

---

### Campanha 3 — Marca/Defensiva

#### 3.1 Marca FarolSeguro
**Página de destino:** `/` (quem busca a marca já decidiu conhecer o
produto; a home é a porta de entrada padrão).

| Palavra-chave | Correspondência |
|---|---|
| farolseguro | [farolseguro] |
| farol seguro | [farol seguro] |
| farolseguro | "farolseguro" |
| farolseguro canal de denúncias | "farolseguro canal de denúncias" |
| farolseguro.com.br | "farolseguro.com.br" |
| farol seguro app | "farol seguro app" |
| farolseguro preço | "farolseguro preço" |
| farolseguro login | "farolseguro login" |
| farolseguro reclame aqui | "farolseguro reclame aqui" |
| o que é farolseguro | "o que é farolseguro" |
| farolseguro funciona | "farolseguro funciona" |
| farolseguro compliance | "farolseguro compliance" |

---

### Campanha 4 — Concorrentes (Conquest)

#### 4.1 Concorrentes — Genérico/Comparação
**Página de destino:** `/` (seção comparativa da home — mostra preço lado a
lado sem precisar citar marca no anúncio).

| Palavra-chave | Correspondência |
|---|---|
| alternativa a canal de denúncias | "alternativa a canal de denúncias" |
| canal de denúncias comparativo | "canal de denúncias comparativo" |
| melhor alternativa canal de denúncias | "melhor alternativa canal de denúncias" |
| trocar de canal de denúncias | "trocar de canal de denúncias" |
| canal de denúncias sem demonstração | "canal de denúncias sem demonstração" |
| canal de denúncias sem contrato longo | "canal de denúncias sem contrato longo" |
| substituir canal de denúncias | "substituir canal de denúncias" |

#### 4.2 Concorrentes — Marca Específica
**Página de destino:** `/` (mesma seção comparativa; o anúncio nunca cita a
marca do concorrente, só a palavra-chave é de marca).

| Palavra-chave | Correspondência |
|---|---|
| contato seguro canal de denúncias | "contato seguro canal de denúncias" |
| contato seguro preço | "contato seguro preço" |
| clickcompliance | "clickcompliance" |
| clickcompliance preço | "clickcompliance preço" |
| safe space canal de denúncias | "safe space canal de denúncias" |
| e-ética | "e-ética" |
| e-ética preço | "e-ética preço" |
| ouvidor digital | "ouvidor digital" |
| aliant canal de denúncias | "aliant canal de denúncias" |
| compliasset | "compliasset" |

> Recomendo começar a Campanha 4 só com **correspondência de frase**, nunca
> ampla — o volume de cada marca é baixo e o custo de tráfego irrelevante
> (ex.: quem busca "e-ética" atrás de notícia sobre ética, não sobre o
> concorrente) é desproporcional ao ganho.

---

## 3. Lista de negativas

Esta é a seção que protege a verba — o ICP paga, o anti-ICP (trabalhador
vítima buscando onde denunciar o próprio empregador) tem volume alto e
converte zero. Aplicar em **nível de conta** (compartilhada, exceto onde
indicado "só na campanha X").

### 3.1 Vítima/Trabalhador buscando onde denunciar (CRÍTICO — maior risco de queima de verba)
```
"assédio no trabalho onde denunciar"
"como denunciar meu chefe"
"como denunciar minha empresa"
"como denunciar assédio moral"
"sofri assédio"
"fui assediada"
"fui assediado"
"onde denunciar assédio moral"
"denunciar empresa por"
"denunciar patrão"
"como agir em caso de assédio"
"é crime assédio moral"
"direitos do trabalhador assédio"
"o que fazer quando sofre assédio"
"denúncia trabalhista individual"
"como processar minha empresa"
"demissão por justa causa denúncia"
"assédio moral no trabalho o que fazer"
"vítima de assédio no trabalho"
"denunciar assédio sexual no trabalho anonimamente" (variação sem intenção comercial)
```

### 3.2 Órgão público / ouvidoria pública
```
"disque 100"
"disque 180"
"ouvidoria"
"ministério público"
"procon"
"delegacia da mulher"
"denúncia anônima polícia"
"disque denúncia"
"ouvidoria geral"
"ouvidoria do trabalho"
"canal de denúncias governo"
"canal de denúncias prefeitura"
"canal de denúncias tribunal"
"corregedoria"
"conselho tutelar"
```

### 3.3 Gratuito / ferramenta de código aberto
```
"grátis para sempre"
"canal de denúncias gratuito"
"software livre canal de denúncias"
"open source"
"código aberto"
"planilha canal de denúncias"
"modelo canal de denúncias word"
"template canal de denúncias grátis"
"formulário google forms denúncia"
```
> Nota: **não** negar "grátis" isolado nem "trial" — o produto tem 30 dias
> grátis de verdade e essa é uma arma de venda. Negar apenas combinações que
> sinalizam "sem intenção de pagar nunca" (ex.: "gratuito", "para sempre",
> "grátis permanente", "open source").

### 3.4 Emprego / vaga
```
"vaga de emprego"
"trabalhe conosco"
"como trabalhar em"
"emprego compliance"
"vaga analista compliance"
"currículo compliance"
"salário analista de compliance"
"concurso público"
"emprego CIPA"
"quero ser cipeiro"
```

### 3.5 Acadêmico
```
"tcc canal de denúncias"
"monografia compliance"
"artigo científico compliance"
"o que é compliance definição"
"resumo lei 14.457"
"apostila NR-1"
"curso NR-1"
"curso CIPA online"
"pós graduação compliance"
"trabalho faculdade canal de denúncias"
```

### 3.6 MEI / Pessoa Física
```
"MEI canal de denúncias"
"canal de denúncias autônomo"
"canal de denúncias pessoa física"
"denúncia anônima vizinho"
"denúncia anônima condomínio"
```

### 3.7 Marcas e termos irrelevantes (ambiguidade com "farol")
```
"farol de carro"
"farol de led"
"farol automotivo"
"farol náutico"
"farol de milha"
"farol alto"
"farol baixo"
"troca de farol"
"farol seguro trânsito" (campanha de trânsito não relacionada)
"seguro de carro"
"seguro auto"
"seguro de vida"
```

### 3.8 Genéricas de baixa intenção comercial
```
"o que é canal de denúncias" (definicional puro — considerar mover para
  campanha de conteúdo/blog no futuro, não Search comercial)
"história do compliance"
"exemplos de canal de denúncias" (só na Campanha 1, manter em Legal/Blog)
"canal de denúncias pdf"
"canal de denúncias apresentação"
```

### 3.9 Negativas cruzadas entre campanhas (evitar canibalização de leilão)
- Na **Campanha 1 (Produto/Comercial)**: negar em frase todos os termos de
  marca própria (`farolseguro`, `farol seguro`) — eles pertencem à Campanha 3.
- Na **Campanha 1 e 2**: negar em frase as marcas de concorrentes listadas na
  seção 2/4.2 — elas pertencem exclusivamente à Campanha 4.
- Na **Campanha 3 (Marca)**: negar termos genéricos sem "farolseguro"/"farol
  seguro" que porventura correspondam por proximidade do Google.
- Na **Campanha 4 (Concorrentes)**: negar `"reclame aqui"` combinado a cada
  marca isoladamente é redundante — a marca já é o termo, mas negue
  `"trabalhe na" [marca]` e `"vaga" [marca]` para não puxar tráfego de RH de
  candidatos do concorrente.

---

## 4. Anúncios responsivos de pesquisa (RSA) — prontos para colar

Banco mestre de títulos e descrições reaproveitados entre grupos (prática
padrão de RSA — os mesmos argumentos de venda valem para buscas diferentes,
o que muda é a combinação e os 2-4 títulos específicos do grupo). A
contagem de caracteres está entre parênteses; todos respeitam o limite do
Google (30 para título, 90 para descrição).

### 4.1 Grupo 1.1 — Canal de Denúncias (Genérico)
**Títulos (15):**
1. Canal de Denúncias com Preço (28)
2. Preço Público, Sem Surpresa (27)
3. A Partir de R$49/mês (20)
4. Não Pedimos Cartão de Crédito (29)
5. Ative em Minutos, Sem Projeto (29)
6. Sem Pedir Cartão de Crédito (27)
7. Anonimato Real, Verificável (27)
8. Relato em Menos de 2 Minutos (28)
9. Relatório Pronto pro Auditor (28)
10. Único que Mostra o Preço (24)
11. Chega de Agendar Demonstração (29)
12. Veja o Preço Sem Vendedor (25)
13. 0 Metadados de Identificação (28)
14. Protocolo e Chat por Caso (25)
15. FarolSeguro Oficial (19)

**Descrições (4):**
1. Canal de denúncias com preço público, sem cartão. Ative em minutos, sem projeto. (80)
2. 0 metadados de identificação, relato em 2 min, 30 dias grátis para testar. (74)
3. Anonimato verificável: não coletamos IP, navegador nem localização de quem denuncia. (84)
4. Concorrentes escondem o preço e pedem demonstração. Aqui você vê o valor na hora. (81)

### 4.2 Grupo 1.2 — Preço/Custo
**Títulos (15):**
1. Canal de Denúncias com Preço (28)
2. Preço Público, Sem Surpresa (27)
3. A Partir de R$49/mês (20)
4. Único que Mostra o Preço (24)
5. Outros Escondem o Preço (23)
6. Nós Mostramos o Preço (21)
7. Compare Antes de Contratar (26)
8. Veja o Preço Sem Vendedor (25)
9. Não Pedimos Cartão de Crédito (29)
10. Sem Pedir Cartão de Crédito (27)
11. Chega de Agendar Demonstração (29)
12. Feito para PME, Sem Burocracia (30)
13. Compliance sob Medida pra PME (29)
14. FarolSeguro Oficial (19)
15. Relatório Pronto pro Auditor (28)

**Descrições (4):**
1. A partir de R$49/mês por CNPJ. Teste 30 dias grátis, sem cartão e sem compromisso. (82)
2. Concorrentes escondem o preço e pedem demonstração. Aqui você vê o valor na hora. (81)
3. Compare com Contato Seguro, clickCompliance e outros. Veja o preço antes de decidir. (84)
4. FarolSeguro: canal de denúncias 100% brasileiro, com preço público e IA local. (78)

### 4.3 Grupo 1.3 — PME/Pequena Empresa
**Títulos (15):**
1. Feito para PME, Sem Burocracia (30)
2. Compliance sob Medida pra PME (29)
3. Canal para Empresa CLT (22)
4. Sem Projeto de Implantação (26)
5. Ative em Minutos, Sem Projeto (29)
6. A Partir de R$49/mês (20)
7. Não Pedimos Cartão de Crédito (29)
8. Sem Pedir Cartão de Crédito (27)
9. Preço Público, Sem Surpresa (27)
10. Relatório Pronto pro Auditor (28)
11. Chega de Agendar Demonstração (29)
12. Protocolo e Chat por Caso (25)
13. Único que Mostra o Preço (24)
14. FarolSeguro Oficial (19)
15. Veja o Preço Sem Vendedor (25)

**Descrições (4):**
1. Sem projeto de implantação: ative seu canal de denúncias sozinho, em poucos minutos. (84)
2. A partir de R$49/mês por CNPJ. Teste 30 dias grátis, sem cartão e sem compromisso. (82)
3. Canal de denúncias com preço público, sem cartão. Ative em minutos, sem projeto. (80)
4. FarolSeguro: canal de denúncias 100% brasileiro, com preço público e IA local. (78)

### 4.4 Grupo 1.4 — Anônimo/Confidencial
**Títulos (15):**
1. Anonimato Real, Verificável (27)
2. Não Coletamos IP nem Local (26)
3. IA Local, Nada Sai da Empresa (29)
4. Criptografia AES-256 (20)
5. E Se Cair na Mão de Quem? (25)
6. Investigado Não Vê o Caso (25)
7. Relato em Menos de 2 Minutos (28)
8. Sem 17 Campos pra Denunciar (27)
9. Protocolo e Chat por Caso (25)
10. Se For do RH, Ele Fica de Fora (30)
11. Não Pedimos Cartão de Crédito (29)
12. Único que Mostra o Preço (24)
13. FarolSeguro Oficial (19)
14. Chega de Agendar Demonstração (29)
15. A Partir de R$49/mês (20)

**Descrições (4):**
1. Anonimato verificável: não coletamos IP, navegador nem localização de quem denuncia. (84)
2. Relatório de conformidade pronto para o auditor. Criptografia AES-256 ponta a ponta. (84)
3. E se a denúncia cair na mão de quem está sendo denunciado? Aqui, ela nem chega até ele. (87)
4. IP, dispositivo e localização nunca são coletados. Protocolo e trilha de auditoria, sim. (88)

> Nenhum título ou descrição deste grupo cita WhatsApp — o termo é usado só
> como palavra-chave de captura, nunca como promessa no criativo. Os títulos
> 5 e 10 e a descrição 3 usam o gancho novo da home ("E se a denúncia cair na
> mão de quem está sendo denunciado?") — hoje o argumento emocional mais
> forte da página (ver "Atualizado em 01/08/2026" no topo do documento). A
> descrição 4 espelha a tabela da seção `#anonimato` nova.

### 4.5 Grupo 2.1 — NR-1 Riscos Psicossociais 2026
**Títulos (15):**
1. O Que a NR-1 Pede? (18)
2. Fiscalização NR-1 já Começou (28)
3. Sua Empresa se Enquadra? (24)
4. O Que a NR-1 Pede na Prática (28)
5. Teste em 3 Perguntas Grátis (27)
6. Prove o Que Sua Empresa Fez (27)
7. Sua Empresa Tem CIPA? Veja (26)
8. Diagnóstico em 3 Perguntas (26)
9. Canal de Denúncias com Preço (28)
10. A Partir de R$49/mês (20)
11. Ative em Minutos, Sem Projeto (29)
12. Relatório Pronto pro Auditor (28)
13. Não Pedimos Cartão de Crédito (29)
14. FarolSeguro Oficial (19)
15. Sem Projeto de Implantação (26)

**Descrições (4):**
1. NR-1 e Lei 14.457 pedem canal para receber denúncias. Veja se sua empresa se enquadra. (86)
2. Fiscalização de riscos psicossociais da NR-1 já começou. Veja o que a norma pede. (81)
3. Faça o diagnóstico gratuito em 3 perguntas e veja onde o seu caso se enquadra. (78)
4. Canal de denúncias com preço público, sem cartão. Ative em minutos, sem projeto. (80)

### 4.6 Grupo 2.2 — CIPA / Lei 14.457
**Títulos (15):**
1. Sua Empresa Tem CIPA? Veja (26)
2. O Que a NR-1 Pede? (18)
3. Teste em 3 Perguntas Grátis (27)
4. O Que a NR-1 Pede na Prática (28)
5. Canal para Empresa CLT (22)
6. Sua Empresa se Enquadra? (24)
7. Relatório Pronto pro Auditor (28)
8. Ative em Minutos, Sem Projeto (29)
9. A Partir de R$49/mês (20)
10. Canal de Denúncias com Preço (28)
11. Não Pedimos Cartão de Crédito (29)
12. Sem Projeto de Implantação (26)
13. Único que Mostra o Preço (24)
14. FarolSeguro Oficial (19)
15. Compliance sob Medida pra PME (29)

**Descrições (4):**
1. NR-1 e Lei 14.457 pedem canal para receber denúncias. Veja se sua empresa se enquadra. (86)
2. Faça o diagnóstico gratuito em 3 perguntas e veja onde o seu caso se enquadra. (78)
3. Sem projeto de implantação: ative seu canal de denúncias sozinho, em poucos minutos. (84)
4. A partir de R$49/mês por CNPJ. Teste 30 dias grátis, sem cartão e sem compromisso. (82)

### 4.7 Grupo 2.3 — Multas e Fiscalização
**Títulos (15):**
1. Multa da NR-1: Entenda (22)
2. Fiscalização NR-1 já Começou (28)
3. Prove o Que Sua Empresa Fez (27)
4. O Que a NR-1 Pede na Prática (28)
5. O Que a NR-1 Pede? (18)
6. Sua Empresa se Enquadra? (24)
7. Relatório Pronto pro Auditor (28)
8. Sua Empresa Tem CIPA? Veja (26)
9. Canal de Denúncias com Preço (28)
10. A Partir de R$49/mês (20)
11. Não Pedimos Cartão de Crédito (29)
12. Ative em Minutos, Sem Projeto (29)
13. FarolSeguro Oficial (19)
14. Teste em 3 Perguntas Grátis (27)
15. Único que Mostra o Preço (24)

**Descrições (4):**
1. Descumprir norma regulamentadora sujeita a empresa a autuação. Entenda o que muda. (82)
2. Fiscalização de riscos psicossociais da NR-1 já começou. Veja o que a norma pede. (81)
3. NR-1 e Lei 14.457 pedem canal para receber denúncias. Veja se sua empresa se enquadra. (86)
4. Relatório de conformidade pronto para o auditor. Criptografia AES-256 ponta a ponta. (84)

> **Corrigido em 01/08/2026:** a descrição 1 desta lista citava "R$12 mil" —
> um valor real de multa foi ao ar, violando a própria regra acima.
>
> **Corrigido em 04/08/2026:** o título 1 era "Multa NR-1: Veja os Valores".
> Prometia mostrar números que decidimos não publicar. Além do risco jurídico,
> é promessa que a landing não cumpre — e promessa não cumprida derruba o
> Índice de Qualidade, porque a plataforma mede justamente a coerência entre
> anúncio e página. Virou "Multa da NR-1: Entenda", que casa com a mesma busca
> e entrega o que a página realmente tem. Nenhum valor aparece em anúncio nem
> em landing: a única afirmação que fazemos sobre o tema é a de `/base-legal`
> — "sujeita a empresa a autuação e multas administrativas" —, sem número.

### 4.8 Grupo 3.1 — Marca FarolSeguro
**Títulos (15):**
1. FarolSeguro Oficial (19)
2. Site Oficial do FarolSeguro (27)
3. FarolSeguro: Canal de Denúncia (30)
4. Canal de Denúncias com Preço (28)
5. A Partir de R$49/mês (20)
6. Não Pedimos Cartão de Crédito (29)
7. Ative em Minutos, Sem Projeto (29)
8. Preço Público, Sem Surpresa (27)
9. Anonimato Real, Verificável (27)
10. Relatório Pronto pro Auditor (28)
11. Sem Pedir Cartão de Crédito (27)
12. Veja o Preço Sem Vendedor (25)
13. Protocolo e Chat por Caso (25)
14. Criptografia AES-256 (20)
15. Único que Mostra o Preço (24)

**Descrições (4):**
1. Site oficial do FarolSeguro. Veja planos, preços e ative seu canal em minutos. (78)
2. FarolSeguro: canal de denúncias 100% brasileiro, com preço público e IA local. (78)
3. Canal de denúncias com preço público, sem cartão. Ative em minutos, sem projeto. (80)
4. Anonimato verificável: não coletamos IP, navegador nem localização de quem denuncia. (84)

### 4.9 Grupo 4.1 — Concorrentes (Genérico/Comparação)
**Títulos (15):**
1. Compare Antes de Contratar (26)
2. Outros Escondem o Preço (23)
3. Nós Mostramos o Preço (21)
4. Chega de Agendar Demonstração (29)
5. Veja o Preço Sem Vendedor (25)
6. Único que Mostra o Preço (24)
7. Canal de Denúncias com Preço (28)
8. A Partir de R$49/mês (20)
9. Não Pedimos Cartão de Crédito (29)
10. Sem Pedir Cartão de Crédito (27)
11. Sem Projeto de Implantação (26)
12. Relatório Pronto pro Auditor (28)
13. Anonimato Real, Verificável (27)
14. FarolSeguro Oficial (19)
15. Feito para PME, Sem Burocracia (30)

**Descrições (4):**
1. Concorrentes escondem o preço e pedem demonstração. Aqui você vê o valor na hora. (81)
2. Compare com Contato Seguro, clickCompliance e outros. Veja o preço antes de decidir. (84)
3. A partir de R$49/mês por CNPJ. Teste 30 dias grátis, sem cartão e sem compromisso. (82)
4. FarolSeguro: canal de denúncias 100% brasileiro, com preço público e IA local. (78)

### 4.10 Grupo 4.2 — Concorrentes (Marca Específica)
Mesmo pool do grupo 4.1 (títulos e descrições 1-4 acima). Não citar a marca
do concorrente pesquisada em nenhum título ou descrição — o vínculo já é
feito pela palavra-chave, e citar a marca de terceiro no criativo é o
principal motivo de reprovação/risco jurídico nesse tipo de campanha.

---

## 5. Extensões

### 5.1 Sitelinks (mínimo 4; 8 opções abaixo — atualizado em 01/08/2026 com
duas novas. Use pelo menos 6 por campanha; em Concorrentes, remova Blog e
Diagnóstico para focar em conversão/comparação)

| Texto do link | Descrição linha 1 | Descrição linha 2 |
|---|---|---|
| Veja os Preços (14) | Preço público, sem pegadinha (28) | A partir de R$49 por mês (24) |
| Diagnóstico Grátis (18) | 3 perguntas, sem cadastro (25) | Veja se você é obrigado (23) |
| Base Legal Completa (19) | NR-1, CIPA, Lei 14.457 (22) | Guia jurídico completo (22) |
| Como Funciona (13) | Jornada guiada em 5 passos (26) | Veja antes de cadastrar (23) |
| Cadastre-se Grátis (18) | 30 dias, sem cartão de crédito (30) | Ative em minutos (16) |
| Blog e Guias (12) | Obrigatoriedade, NR-1, 2026 (27) | Conteúdo para RH e SESMT (24) |
| Anonimato Verificável (21) | O que nunca coletamos (21) | O que vira prova pro auditor (28) |
| Dúvidas de Pagamento (20) | Cartão não é obrigatório (24) | Cobrança só após o teste (24) |

Aponte: "Veja os Preços" → `/#precos`, "Diagnóstico Grátis" → `/diagnostico`,
"Base Legal Completa" → `/base-legal`, "Como Funciona" → `/demo`,
"Cadastre-se Grátis" → `/comecar`, "Blog e Guias" → `/blog`, **"Anonimato
Verificável" → `/#anonimato`** (seção nova da home, tabela "o que nunca é
coletado" x "o que fica registrado"), **"Dúvidas de Pagamento" → `/#faq`**
(a FAQ nova "Como funciona o pagamento? Precisa de cartão de crédito?"
responde de frente o medo real do comprador B2B de que só aceitemos cartão —
como as perguntas da FAQ não têm âncora própria, o sitelink leva ao início
da seção; a resposta certa está a um clique de distância).

Corrigido também acima: "30 dias, sem cartão (19)" virou "30 dias, sem
cartão de crédito (30)" pela mesma razão dos títulos de RSA (seção 4) — em
texto isolado e curto, "sem cartão" é ambíguo.

### 5.2 Frases de destaque (callouts) — usar todas nas 4 campanhas
```
Preço Público (13)
Sem Cartão de Crédito (21)
30 Dias Grátis (14)
Ativação em Minutos (19)
Anonimato Verificável (21)
IA Local na VPS (15)
Criptografia AES-256 (20)
Sem Implantação (15)
Relatório para Auditor (22)
Suporte em Português (20)
```

### 5.3 Snippets estruturados
**Cabeçalho: Recursos**
```
Protocolo por caso (18)
Chat com denunciante (20)
Relatório de conformidade (25)
Triagem de conflito (19)
Categorização de casos (22)
Criptografia AES-256 (20)
```

### 5.4 Outras extensões recomendadas
- **Extensão de preço** (se disponível para a categoria/conta): usar as 4
  faixas de `PRICE_TIERS` (1-19 → R$49/mês; 20-99 → R$99/mês; 100-499 →
  R$299/mês; 500-1999 → R$799/mês), cada uma linkando para `/comecar?faixa=`
  com o parâmetro correspondente, reduzindo fricção de pré-seleção.
- **Extensão de chamada:** não ativar — o produto é self-service, ativação
  em minutos sem contato humano, e não há atendimento telefônico 24h. Uma
  extensão de chamada pode gerar expectativa de suporte por telefone que o
  produto não oferece.
- **Extensão de formulário de lead nativo do Google:** não recomendo no
  início — o cadastro em `/comecar` tem validação de CNPJ na Receita e
  double opt-in por e-mail; um lead capturado dentro do próprio Google sem
  essa validação infla a base sem qualificar, e complica a atribuição de
  conversão real (assinatura paga) de volta ao clique.

---

## 6. Estratégia de lance

### Fase 0 — Sem histórico de conversão (semana 1 a ~3, ou até acumular
~30-50 conversões de cadastro por campanha, o que vier depois)
- **Usar Custo Por Clique Manual (CPC Manual) ou Maximizar Cliques com teto
  de CPC**, nunca lance automático baseado em conversão (tCPA, ROAS de meta,
  Maximizar Conversões) nesta fase.
- **Por quê isso importa:** lance automático de conversão precisa de sinal
  para aprender — sem dados, o algoritmo do Google não tem base para decidir
  quem é "parecido com quem converte". Ligar Maximizar Conversões no dia 1
  é deixar o algoritmo apostando às cegas com a verba do teste, e o
  aprendizado errado dos primeiros dias distorce a fase de otimização
  seguinte (é mais caro desaprender um viés ruim do que aprender do zero).
- Definir teto de CPC manual por grupo com base nas faixas da seção 8,
  começando no piso da faixa e ajustando após os primeiros ~100 cliques por
  grupo.

### Fase 1 — Conversão de cadastro rastreada, volume ainda baixo
(depois de configurar o rastreamento — ver Pendências, seção 10; a
referência cruzada estava com o número errado neste documento — corrigida
em 01/08/2026)
- Migrar para **Maximizar Conversões (sem meta de CPA)** por campanha,
  usando conversão = "cadastro completo em /comecar" (pós double opt-in, não
  o clique em enviar formulário — ver seção 10) como evento de otimização.
- Manter por pelo menos 2 semanas nessa fase, sem meta de CPA ainda, para
  o algoritmo aprender o padrão de quem converte antes de restringir.

### Fase 2 — Volume e histórico suficientes (geralmente 30+ conversões/mês
por campanha, referência do próprio Google para sair do aprendizado)
- Migrar para **tCPA (CPA alvo)**, definindo a meta com base no CPA real
  observado na Fase 1 (não no CPA "desejado" — arrancar de um alvo
  agressivo sem base derruba volume).
- Se e quando o **pagamento confirmado via webhook do Asaas** (gateway
  decidido em 01/08/2026 — ver `destravamentos-tecnicos.md` — e seção 10)
  também estiver instrumentado como conversão de valor, avaliar migração
  futura para tROAS — mas só depois de (a) ter volume real dessa conversão
  de *pagamento*, não de cadastro, e (b) a janela de conversão do Google Ads
  estar configurada para cobrir os ~30 dias de trial até a cobrança (ver
  seção 10, item novo sobre a janela de conversão). Sem as duas coisas, o
  pagamento aparece desatribuído e migrar para tROAS ensina o lance com dado
  sujo — pior do que não migrar.

---

## 7. Segmentações e exclusões

- **Localização:** Brasil, todas as regiões, sem restrição de raio — o
  produto é 100% remoto/self-service. Considerar segmentar lance por estado
  só depois de ter dados suficientes para ver diferença real de CPA por
  região (não presumir isso de início).
- **Idioma:** Português (a conta e o produto são pt-BR only).
- **Dispositivos:** iniciar sem exclusão, mas monitorar de perto — o
  cadastro em `/comecar` envolve preencher CNPJ, razão social, e-mail,
  telefone e aceite de termo, um formulário mais longo que tende a converter
  pior em mobile. Se, depois de volume suficiente, a taxa de conversão
  mobile for muito inferior à desktop, aplicar ajuste de lance negativo em
  mobile em vez de excluir por completo (a pesquisa costuma começar no
  celular mesmo quando o cadastro é concluído depois, em outro dispositivo).
- **Horário (dayparting):** o público é B2B (RH, SESMT, sócio de PME)
  pesquisando em horário comercial. Recomendo iniciar com exibição em
  horário comercial estendido (segunda a sexta, 7h-20h; sábado 8h-13h) e
  revisar com dados reais de conversão por hora depois de ~3 semanas — não
  cortar noite/fim de semana de forma definitiva sem checar primeiro.
- **Rede:** apenas Rede de Pesquisa. Não incluir Parceiros de Pesquisa nem
  Rede de Display nesta fase — são inventários com controle de qualidade e
  intenção muito diferentes, e diluiriam o aprendizado do que é intenção
  real de busca.
- **Públicos-alvo (camada observacional, não restritiva):** adicionar como
  observação (não como segmentação restritiva) os públicos de afinidade e
  no mercado mais próximos disponíveis no Planejador de Públicos-Alvo do
  Google para as categorias "Business & Compliance Software", "Recursos
  Humanos" e "Serviços Jurídicos/Profissionais" — usar só para ajuste de
  lance depois que houver dado (bid adjustment positivo em quem converte
  mais), nunca para bloquear tráfego fora desses públicos, porque é sinal
  fraco em B2B de nicho.
- **Exclusão de públicos:** excluir (nível de conta, quando disponível)
  públicos de "Candidatos a emprego" e "Estudantes universitários" — reduz
  sobreposição com o tráfego do anti-ICP acadêmico e de vaga já coberto
  pelas negativas da seção 3.4/3.5.

---

## 8. Estimativas de CPC e CPA

**Aviso obrigatório:** os números abaixo são **estimativas de mercado para
B2B compliance/SaaS no Brasil, não confirmadas no Planejador de
Palavras-Chave da conta real** (a conta ainda não tem histórico). Precisam
ser validadas com dado real do primeiro mês de veiculação antes de qualquer
decisão de orçamento maior. Trate como ponto de partida para dimensionar
teto de CPC manual (Fase 0 da seção 6), não como meta.

| Campanha/Grupo | CPC estimado (R$) — a validar | CPA estimado por cadastro (R$) — a validar |
|---|---|---|
| 1. Produto/Comercial | 4 a 12 | 80 a 250 |
| 2. Obrigação Legal | 3 a 9 | 120 a 350 (funil mais longo — a pessoa ainda está entendendo a obrigação) |
| 3. Marca | 1 a 4 | 20 a 60 |
| 4. Concorrentes | 6 a 18 | 150 a 400 (leilão mais competitivo, sem termo de marca própria como âncora de relevância) |

Observações sobre essas faixas:
- CPC de termos de nicho jurídico/compliance no Brasil costuma custar mais
  que termos de SaaS genérico por ter poucos anunciantes competindo por
  qualidade alta, mas o volume de buscas também é bem menor — o efeito
  líquido sobre CPA é incerto sem dado real.
- Quanto ao CPA de cadastro: como o cadastro em `/comecar` exige validação
  de CNPJ real e double opt-in por e-mail, é um evento de conversão mais
  "caro" de se obter do que um formulário simples de lead — mas também é
  mais qualificado, o que deve refletir num CAC final (cadastro → pagante)
  mais saudável do que sugeriria o CPA isolado.
- O CPA de "assinatura paga" (depois dos 30 dias grátis) não está estimado
  aqui de propósito — depende de uma taxa de conversão trial→pago que ainda
  não existe como dado da empresa; não inventar esse número.

---

## 9. Regras de otimização

Mesma disciplina usada em todas as campanhas de tráfego pago da operação —
nenhuma decisão de otimização antes de ter sinal de verdade.

1. **Não mexer em nada antes de 3 dias corridos OU ~R$300 gastos por
   campanha (o que vier depois).** Um dia ruim é ruído, não sinal.
   Otimização por impulso é o jeito mais rápido de queimar verba de teste
   sem aprender nada.

2. **Diagnóstico antes de decisão — sempre.** ROAS/CPA isolado não diz onde
   está o problema:
   - **CTR baixo** (abaixo de ~3-4% em Search para termos de intenção
     comercial/legal) → problema de **criativo** (título/hook não fala com
     a dor de quem busca). Ação: testar novos títulos, não mudar lance.
   - **Cliques altos, poucos cadastros iniciados em `/comecar`** → problema
     de **landing page** (a página não confirma a promessa do anúncio, ou
     tem fricção). Ação: revisar correspondência anúncio→página, não
     pausar a palavra-chave.
   - **Cadastros iniciados mas poucos completados** (lembrar: há double
     opt-in por e-mail em produção — pessoas abandonam entre clicar
     "cadastrar" e clicar no link do e-mail) → verificar antes de tudo se
     o problema é o **double opt-in** (fricção esperada e normal até certo
     ponto) antes de culpar a oferta.
   - **Cadastros completos mas sem conversão em pagante** (depois dos 30
     dias) → problema de **oferta ou preço/produto**, não de mídia — não
     adianta otimizar campanha para resolver isso.

3. **ROAS/CPA muito acima da faixa estimada (seção 8) com verba relevante
   já gasta (~R$300+): pausar o grupo ou campanha específica**, não a conta
   inteira — isolar o problema.

4. **Prejuízo consistente por 3 dias seguidos, sem sinal de melhora:
   desligar sem dó** o grupo/campanha responsável.

5. **CPA estável dentro ou abaixo da faixa estimada por 5 dias seguidos
   (não um pico isolado): candidato a escalar.** 3 conversões baratas ontem
   e nada hoje não é campanha escalável — é ruído com média boa.

6. **Escalar em incrementos de 20-30%, nunca dobrando o orçamento.**
   Aumento brusco reseta o aprendizado do algoritmo de lance (mais crítico
   ainda depois de migrar para Maximizar Conversões/tCPA na seção 6).
   Esperar **48-72h entre aumentos** para deixar o algoritmo reabsorver o
   novo teto antes do próximo passo.

7. **Não cortar palavra-chave individual por pouco gasto.** Dentro de um
   grupo de anúncios, o leilão distribui verba de forma desigual — palavras
   com pouco gasto podem não ter sido testadas de verdade, só ignoradas
   pelo algoritmo. Julgar só as que de fato receberam volume de clique
   relevante.

8. **Campanha que parou de performar raramente é a campanha — geralmente é
   fadiga de criativo.** Antes de pausar uma campanha inteira que já
   performava bem, subir títulos novos no RSA (o banco da seção 4 tem
   sobra para reposição) e checar se a queda também aparece nos
   concorrentes diretos do leilão (Google Ads > Insights de Leilão) antes
   de concluir que é saturação de público.

---

## 10. Pendências que travam a campanha

Nada abaixo bloqueia a criação da conta, mas todos bloqueiam a operação
correta — resolver antes ou nos primeiros dias de veiculação:

1. **Rastreamento de conversão configurado e testado, com hierarquia clara
   entre as duas conversões da conta — atualizado em 01/08/2026.** No curto
   prazo, a **conversão primária de otimização** continua sendo **cadastro
   completo (Company criada, pós double opt-in por e-mail)**, não o clique
   em "enviar" do formulário — senão o Fase 1/2 da seção 6 otimiza para
   gente que nunca confirmou o e-mail, o mesmo problema descrito no
   diagnóstico da seção 9, item 2. Quando o **webhook do Asaas** entrar no
   ar (gateway decidido em 01/08/2026 — `destravamentos-tecnicos.md`), sobe
   uma segunda conversão, esta de **negócio: pagamento confirmado**,
   disparada pelo webhook em si — nunca por um clique de botão no site (o
   checkout não fica todo dentro do domínio, e um clique em "assinar" não
   garante que o pagamento se confirmou). Até o webhook existir, cadastro é
   o teto do que dá para otimizar; depois, cadastro vira sinal de volume
   (topo de funil, mantém utilidade nas Fases 0/1 da seção 6) e pagamento
   vira o alvo de valor real (ver item 4 abaixo sobre a janela de conversão,
   que é a peça técnica que falta para essa segunda conversão funcionar). Se
   possível, configurar também uma conversão secundária de menor valor para
   "início de cadastro" (visibilidade do funil sem virar meta de
   otimização).
2. **Google Tag / GA4 (ou Tag Manager) instalado nas páginas de destino**
   (`/`, `/comecar`, `/diagnostico`, `/base-legal`, `/demo`) com os eventos
   acima disparando corretamente, inclusive depois do clique no link de
   confirmação do e-mail (evento pode precisar disparar fora da sessão
   original do clique do anúncio — validar como o double opt-in preserva ou
   não os parâmetros de UTM/gclid entre a visita inicial e a confirmação).
3. **Parâmetros de UTM/gclid sobrevivendo ao double opt-in.** Se o clique
   de confirmação do e-mail acontece em uma sessão nova (outro dispositivo,
   outro navegador, dias depois), o Google Ads pode não conseguir atribuir
   a conversão ao clique original sem um mecanismo de correlação (ex.:
   gravar o gclid no registro do cadastro no momento do clique inicial e
   disparar a conversão via medição offline/Conversões de Importação
   quando o double opt-in completar). **Isto precisa ser resolvido tecnicamente
   antes da Fase 1 da seção 6** — sem isso, a maior parte das conversões
   reais fica invisível para o Google Ads. **O mesmo mecanismo de
   correlação (gravar o gclid no momento do clique) é pré-requisito para o
   item 4 abaixo** — sem gclid gravado no cadastro, não há como o webhook do
   Asaas, dias ou semanas depois, disparar a conversão de pagamento
   amarrada ao clique certo.
4. **Janela de conversão do Google Ads estendida ao máximo, antes de o
   webhook do Asaas entrar no ar — novo em 01/08/2026.** O trial dura 30
   dias corridos (`TRIAL_DIAS_TOTAIS` em `src/lib/billing/assinatura.ts`): o pagamento
   confirmado só acontece **~30 dias depois do clique** que originou o
   cadastro — e o processo interno de aprovação do próprio cliente
   (financeiro, cadastro de fornecedor, conforme a FAQ de pagamento da
   home) pode alongar esse prazo ainda mais. A janela padrão de conversão do
   Google Ads costuma vir configurada bem abaixo disso. **Ação: ao criar a
   conversão "pagamento confirmado", configurar a janela de conversão no
   maior valor disponível na interface para o tipo de conversão em
   questão** (hoje a Google permite ir bem além de 30 dias para conversões
   de compra/importação — conferir o teto vigente no momento de configurar,
   não confiar no valor default). **Risco de não fazer isso:** o pagamento
   cai fora da janela de atribuição, a venda aparece **desatribuída**
   (nenhuma campanha recebe o crédito) e as regras de otimização da seção 9
   (pausar campanha com ROAS baixo, escalar a que performa) tomam decisão
   sobre um funil que *parece* não gerar valor nenhum — quando na verdade a
   conversão só chegou tarde demais para ser contada. Isso é o jeito mais
   silencioso de matar por engano uma campanha que na verdade funciona.
   **Implicação prática, ligada à seção 6:** só depois de haver volume real
   de conversões de *pagamento* — não de cadastro — é que faz sentido migrar
   o lance de Maximizar Conversões/tCPA (hoje otimizado por cadastro) para
   uma estratégia automática orientada a valor (tROAS). Tentar essa migração
   antes, com pagamento ainda invisível ou mal atribuído por causa da
   janela, ensina o algoritmo com dado errado — pior do que não migrar.
5. **Política de anunciante do Google Ads para o setor.** Compliance e
   canal de denúncias não é categoria restrita padrão, mas anúncios que
   citam obrigação legal e multa podem passar por revisão manual mais
   demorada — rodar as primeiras submissões com alguns dias de antecedência
   da data desejada de início, não no mesmo dia.
6. **Dados de faturamento/negócio da conta de Ads** (CNPJ do FarolSeguro,
   dados fiscais para nota fiscal, forma de pagamento) configurados antes
   do lançamento — item administrativo simples mas que trava a veiculação
   se deixado para a última hora.
7. **Página `/comecar?faixa=&ciclo=` testada com os parâmetros que os
   sitelinks de preço (seção 5.4) vão usar**, confirmando que a
   pré-seleção de faixa funciona a partir de link direto de anúncio (não só
   de clique interno do site).
8. **Confirmar internamente o texto final sobre multas** (seção 2.3) com
   validação jurídica antes de publicar qualquer anúncio ou landing que
   cite valores — os números de NR-28 e Portaria MTE 1.131/2025 estão
   marcados neste documento como "a validar juridicamente" e não devem
   virar afirmação categórica em página pública sem essa checagem.
9. **Decisão sobre extensão de preço** (seção 5.4): confirmar se a conta
   Google Ads tem essa extensão disponível para a categoria antes de
   planejar o layout dos anúncios em torno dela.

---

## Resumo (10 linhas)

Estruturei a conta em 4 campanhas por intenção — Produto/Comercial, Obrigação
Legal, Marca e Concorrentes — e não por produto, já que o FarolSeguro tem uma
oferta só. Produto/Comercial liga primeiro (maior proximidade de compra,
arma principal é o preço público + 30 dias grátis sem cartão), Marca liga
junto com orçamento simbólico, Obrigação Legal liga na mesma semana apontando
para `/diagnostico`, e Concorrentes só liga depois de haver dados de
conversão. Cada um dos 10 grupos de anúncios tem 9-13 palavras-chave com
correspondência definida, página de destino justificada, 15 títulos e 4
descrições prontos para colar com contagem de caracteres conferida. A lista
de negativas cobre 9 temas, com destaque para o anti-ICP crítico (vítima
buscando onde denunciar o próprio empregador, que não deve nunca ver esses
anúncios) e para a ambiguidade "farol" (carro, náutico). Defini sitelinks,
frases de destaque e snippets com contagem de caracteres, e expliquei por que
CPC manual/Maximizar Cliques precisa vir antes de qualquer lance automático,
já que não há histórico de conversão. Estimativas de CPC/CPA vêm marcadas
como não confirmadas, a validar no primeiro mês. As regras de otimização
replicam a disciplina de não mexer antes de 3 dias/R$300, diagnosticar antes
de agir (CTR = criativo, cliques sem cadastro = landing, cadastro sem
pagamento = oferta) e escalar em incrementos de 20-30% com 48-72h de
intervalo. A seção final lista as pendências técnicas reais que travam a
campanha, com destaque para o risco de o double opt-in por e-mail quebrar a
atribuição de conversão do Google Ads se não for tratado antes de ligar
lance automático.
