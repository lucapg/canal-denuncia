# Copy sem parecer jurídico — o que dá para veicular por conta própria

> **Não sou advogado e este documento não é parecer jurídico.** Ele não elimina
> risco: reduz. A decisão de veicular sem consultar um profissional é do Lucas, e
> este texto existe para que essa decisão seja tomada sabendo exatamente onde
> está o risco que sobra.
>
> Escrito em 01/08/2026, a partir da pesquisa em `multas-pesquisa.md`.

---

## O princípio que resolve 90% do problema

Quase todo o risco jurídico da nossa copy vem de um único hábito: **interpretar a
lei em nome do cliente**. "Sua empresa é obrigada", "fique em conformidade",
"evite a multa" — são afirmações sobre a *situação jurídica de terceiro*, feitas
por quem não tem habilitação para fazê-las, e sobre normas cujo texto oficial nós
não conseguimos nem ler direito.

A saída é simples e não custa conversão:

> **Afirme o que o produto FAZ. Cite a lei de forma literal e com fonte. Nunca
> conclua pelo leitor se ele está obrigado ou em conformidade.**

Isso mantém intacta a força do argumento — o comprador continua entendendo o
risco dele — e tira de nós o papel de dizer qual é a situação legal da empresa
dele. Na prática, a pergunta converte melhor que a afirmação: "sua empresa já tem
esse procedimento?" é mais forte do que "sua empresa está irregular", porque a
primeira o leitor responde sozinho e a segunda ele contesta.

---

## As quatro regras que não podem ser quebradas

**1. Nenhum valor de multa.** Nenhum. Os três conjuntos de valores que circulam
são incompatíveis e nenhum foi confirmado em texto oficial (`multas-pesquisa.md`,
itens 9 a 13). Falar de "risco de autuação" sem cifra é seguro e quase tão
persuasivo.
**Atualização — parecer 4 (26/08/2026):** o advogado LIBERA mencionar multa
administrativa, inclusive valor, DESDE QUE acompanhada da ressalva de rodapé
obrigatória: *"Multas administrativas aplicáveis pela fiscalização do MTE por
infrações às NRs (art. 201 da CLT e NR-28)."*
**Atualização — parecer 5 (26/08/2026): a fonte chegou.** Enquadramento: NR-5,
gradação do Anexo II da NR-28 c/c Portaria MTP 667/2021 — **R$ 1.201,00 a
R$ 6.708,00 por infração** (médio/grande porte), NR-1 cumulada **R$ 7.200+**.
Duas redações aprovadas: a recomendada, SEM número ("Evite multas
administrativas e autos de infração..." + ressalva), e a com faixa ("autuações
fiscais a partir de R$ 1.200,00 por item descumprido" + ressalva de que os
valores variam por porte e grau). A Portaria tem atualização ANUAL — conferir
a vigente antes de cada campanha. E lembrar a dupla visita de ME/EPP (LC
123/2006, art. 55): não sugerir "multa na primeira visita" para o nosso
público PME.
**As DUAS outras condições do parecer 4, tão obrigatórias quanto a ressalva**
(check nº 8 pegou a régua registrando só uma): (a) **Regra de Ouro** — nunca
"blindagem total contra fiscalização", "isenção automática de multas" ou
"canal de denúncias obrigatório por lei"; (b) **vínculo proibido** — a multa é
risco do DESCUMPRIMENTO DAS NORMAS, nunca penalidade por não assinar o
FarolSeguro. O contraste que ensina: *"Multas de até R$ X: não deixe sua
empresa vulnerável na fiscalização da CIPA"* = PODE com ressalva; *"Evite
multas do MTE implementando o canal FarolSeguro"* = NÃO PODE (promessa de
resultado atrelada ao produto). As duas citam multa; o que reprova a segunda
é o vínculo com contratar.
**Onde cada opção cabe:** anúncio de Search NÃO tem rodapé — a Opção 2 (com
valor) só é executável em superfície com espaço para a ressalva (landing,
e-mail, PDF, display); em Search, só a Opção 1. E a faixa do parecer é de
médio/grande porte — para PME, o nosso público, use a Opção 1.
**A rede continua armada:** test/public-copy.test.ts segue bloqueando cifra de
multa em src/ — a liberação dos pareceres é para CRIATIVOS. O teste não se
afrouxa para acomodar anúncio; levar cifra a uma página do site é decisão
consciente do Lucas, com a ressalva visível na mesma página.

**2. Nenhum caso de tribunal citado por nome, número ou valor.** Dos 10
levantados, 3 têm número confirmado e nenhum foi lido no site oficial (o TST
respondeu 403). Citar processo errado em material comercial é o tipo de erro que
não se desfaz.
**Atualização — parecer 5 (26/08/2026):** a faixa AGREGADA "R$ 5 mil a
R$ 150 mil", sem citar processo, foi aprovada nominalmente (frase 6). A
proibição continua para caso NOMEADO, número de processo ou valor individual.

**3. Nada de Lei 12.846/2013 para PME.** É lei sobre atos contra a administração
pública. Associá-la à falta de canal trabalhista é confusão comum de blog, e
repeti-la nos marca como quem não domina o assunto — justamente no mercado onde
autoridade é o produto. Só mencionar quando o cliente contrata com o poder
público, e aí no contexto correto de programa de integridade.

**4. Nunca dizer que a NR-1 exige "canal de denúncias".** A norma exige
"procedimentos para recebimento e acompanhamento de denúncias". Nem a Lei 14.457/2022 usa: o art. 23, II fala em "fixação de
procedimentos para recebimento e acompanhamento de denúncias" — a palavra
"canal" não aparece na lei (conferido no Planalto em 23/08/2026, check nº 6).
"Canal de denúncias" é o termo de mercado para o meio de cumprir as duas
normas. Essa distinção é pequena no texto e enorme na
credibilidade: quem conhece a norma percebe o erro na hora.

---

## O que o teste automatizado cobre — e o que não cobre

`test/public-copy.test.ts` varre todas as páginas públicas (71 arquivos em
18/08/2026, incluindo os documentos legais e o `layout.tsx`) e falha se alguma
das frases já removidas voltar, inclusive com outra flexão ou partida por
`<span>`. Ele também exige que as ressalvas continuem na página — o rodapé do
blog, a nota do diagnóstico, a prop `note` do `SiteFooter`.

**Ele não substitui a leitura humana.** Em duas baterias com 22 frases novas da
mesma família ("Sua PME dentro da lei", "Fuja das penalidades do MTE", "Coloque
a casa em ordem antes do auditor chegar"), o teste pegou **zero**; um check
independente mediu 2 em 40. Regex reconhece a frase que já foi escrita; não
reconhece a intenção de concluir pelo leitor. Copy nova passa por esta régua,
não pelo teste — e quem citar "o teste está verde" como aprovação de uma peça
nova está usando o controle para o que ele não faz.

**Decisão do Lucas (18/08/2026): parar de investir no teste.** Ele fica como
trava de reincidência, e ponto. Copy nova se aprova aqui, na leitura da régua,
não no verde da suíte.

Se um dia isso não bastar, o caminho não é alongar a lista de padrões: é
inverter o ônus — alertar em termo-gatilho (`conformidade`, `obrigad*`, `multa`,
`penalidade`, `exige`, `NR-1` perto de `canal`) e exigir que cada ocorrência
permitida seja justificada. Quem escreve passa a defender o que usou, em vez de
adivinhar o que está proibido.

---

> **A consulta está INTEIRAMENTE respondida** — parecer 4
> (`docs/revisao-juridica/parecer-4-2026-08-26.md`: regra de ouro, tabela de 12
> vereditos com redações aprovadas) + parecer 5, o follow-up
> (`parecer-5-2026-08-26.md`: nossas frases 3, 5, 6 e 7 marcadas
> nominalmente, interrogativas SEM "conformidade" aprovadas — e que também
> passam no test/public-copy.test.ts — e multa com fonte e faixa). A produção
> de criativos roda 100% sobre texto validado. As reescritas abaixo seguem
> valendo, agora com os vereditos anotados em cada frase.

## As 12 frases da consulta, em versão que dispensa parecer

Cada linha traz a frase original, o veredito e a reescrita segura.

### Frase 1 — Lei 14.457/2022

❌ "A Lei 14.457/2022 exige que empresas com CIPA tenham canal de denúncias."
⚠️ Corrigido em 23/08/2026 (check nº 6): o escopo *"empresas com CIPA"* está
no próprio caput do art. 23 — a conclusão jurídica é outra: QUEM precisa
constituir CIPA (NR-5, dimensionamento por estabelecimento e grau de risco).
E "canal de denúncias" não é palavra da lei: o art. 23, II fala em "fixação
de procedimentos" (texto do Planalto, 0 ocorrências de "canal").

✅ **Reescrita:** "A Lei 14.457/2022 determina que as empresas com CIPA fixem procedimentos
para recebimento e acompanhamento de denúncias, com anonimato garantido, como parte das medidas
contra o assédio. [Leia o texto do art. 23]"
*Com link para o texto oficial. Deixe o leitor concluir se se aplica a ele.*

### Frase 2 — NR-1

❌ "A NR-1 exige canal de denúncias."
✅ **Reescrita:** "O item 1.4.1.1 da NR-1 trata de procedimentos para recebimento
e acompanhamento de denúncias, com anonimato garantido. O FarolSeguro é uma forma
de operar esse procedimento."
*"É uma forma de operar" é fato sobre o produto. "Cumpre a norma" seria conclusão
jurídica.*

### Frase 3 — Data da fiscalização

⚠️ "Desde 26/05/2026 a fiscalização deixou de ser orientadora e passou a ser
punitiva." — a data tem convergência forte de fontes, mas o texto da Portaria
765/2025 não foi lido, e "punitiva" é qualificação nossa.

✅ **Reescrita:** "A exigência de considerar riscos psicossociais no
gerenciamento de riscos passou a valer em 26 de maio de 2026."
*Factual, datado, sem qualificar o regime de fiscalização.*
**Parecer 5 (26/08/2026): NÃO PODE na forma original** — "punitiva" genérica é
excesso alarmista, e a fiscalização orientadora (dupla visita) PERSISTE para
ME/EPP (LC 123/2006, art. 55) — nosso público. **Redação aprovada do
advogado:** "Com o término do período de transição da NR-1 (Portaria MTE nº
1.419/2024), a fiscalização do trabalho passou a exigir formalmente o
gerenciamento de riscos psicossociais no PGR."

### Frase 4 — "Sua empresa pode estar irregular"

❌ **Não usar.** É afirmação sobre a situação jurídica do leitor, feita sem
conhecer a empresa dele e sem habilitação para tanto. É a frase de maior risco da
lista inteira.

✅ **Reescrita:** "Sua empresa já tem um canal onde um funcionário consegue
relatar sem se identificar — e provar depois que o relato foi tratado?"
*Converte melhor e não conclui nada pelo leitor.*

### Frase 5 — Canal que não é divulgado

❌ ~~Não usar como afirmação jurídica~~ — vinha de jurisprudência não
confirmada. **Parecer 5 (26/08/2026): PODE, na forma original** —
"juridicamente impecável": o *paper compliance* é agravante de culpa patronal
por negligência (art. 932, III do CCB e art. 23, § 1º da Lei 14.457/2022).
Liberada para criativos como está.

✅ **Reescrita, como argumento de produto (segue disponível):** "Um canal que ninguém conhece não é
usado, e canal sem uso não gera registro nenhum. Por isso o painel entrega o link
e o QR code prontos para divulgar."

### Frase 6 — Faixa de condenações

❌ ~~Não usar~~ — os valores vinham de casos não confirmados.
**Parecer 5 (26/08/2026): PODE, na forma original** (agregado, sem citar
processo): "retrata a realidade jurisprudencial dos TRTs e do TST sem prometer
resultado". Liberada para criativos como está.

### Frase 7 — "O que protege é provar que apurou"

⚠️ É interpretação jurídica, ainda que bem fundamentada nos casos levantados.

✅ **Reescrita, como descrição do produto:** "Cada movimentação do caso fica
registrada com autor, ação e data. Se um dia for preciso demonstrar o que a
empresa fez depois de receber o relato, o registro existe."
*Diz o que o sistema faz. Não afirma o efeito jurídico disso.*
**Parecer 5 (26/08/2026): NÃO PODE na forma original** — categórica, soa como
promessa de blindagem processual (o resultado depende do conjunto
fático-probatório, art. 818 da CLT). **Redação aprovada do advogado, liberada
para criativos:** "Na Justiça do Trabalho, comprovar que a denúncia foi
formalmente recebida e apurada é elemento indispensável para a defesa da
empresa."

### Frases 8 e 12 — Lei 12.846/2013

❌ **Remover do material dirigido a PME.** Ver regra 3.

### Frase 9 — Lei 14.133/2021 (licitações)

✅ **Pode ser usada**, de forma descritiva: "A Lei 14.133/2021 prevê a existência
de programa de integridade como critério de desempate em licitações. Um canal de
denúncias é um dos componentes desse programa."
*Descreve o que a lei prevê, sem prometer resultado em certame.*

### Frase 10 — Multa por trabalhador exposto

❌ **Não usar.** A multiplicação por trabalhador não foi confirmada para SST.

### Frase 11 — Estatística da ACFE

✅ **Pode ser usada**, com atribuição completa: "Segundo o Report to the Nations
da ACFE, cerca de 43% das fraudes corporativas são descobertas por denúncias."
*Estatística de terceiro, com fonte nomeada. O risco é da fonte, não nosso — e a
ACFE é referência reconhecida.*

---

## O disclaimer que deve existir no site

Curto, no rodapé das páginas que falam de lei (`/base-legal`, `/diagnostico`,
blog):

> O FarolSeguro é uma ferramenta de canal de denúncias e não presta consultoria
> jurídica. As referências legais desta página são informativas e remetem ao
> texto oficial das normas. A avaliação de quais obrigações se aplicam à sua
> empresa deve ser feita com apoio jurídico próprio.

**Isto importa especialmente para o `/diagnostico`**, que hoje entrega quatro
veredictos — incluindo "obrigada" e "dispensada". Emitir veredito sobre a
situação legal de uma empresa é a parte mais exposta do site. Duas mudanças
baratas resolvem quase tudo:

1. Trocar o rótulo do resultado de "sua empresa é obrigada" para algo como **"o
   seu caso se encaixa nas situações previstas em..."**, seguido das normas.
2. Colocar o disclaimer **na tela do resultado**, não só no rodapé.

O quiz continua funcionando como isca de topo de funil — só para de dar veredito
jurídico em nome do usuário.

---

## O risco que sobra, dito com todas as letras

Mesmo seguindo tudo acima, sobram três exposições que só um advogado fecha:

1. **Se a fiscalização entender que o produto não atende ao que a norma pede**, e
   um cliente disser que comprou por causa do nosso material, existe discussão
   sobre a informação prestada. O disclaimer ajuda; não elimina.
2. **A alínea "c" do item 1.4.1.1** (capacitação a cada 12 meses) não é coberta
   pelo produto, e o canal não substitui o PGR. Qualquer copy que sugira
   conformidade integral com a NR-1 é falsa hoje.
3. ~~**A numeração dos itens da NR-1 sobre riscos psicossociais** não foi
   confirmada.~~ **Corrigido em 03/08/2026:** este item estava errado. Escrevi
   a partir de `multas-pesquisa.md`, sem cruzar com `docs/nr1-ancoras-legais.md`
   — que leu o PDF oficial da NR-01 no gov.br em 22/07/2026 e ancora 1.4.1.1,
   1.5.3.1.4, 1.5.3.2.1 e 1.8.1/1.8.4/1.8.5, além das Portarias MTP 4.219/2022,
   MTE 1.419/2024 e MTE 765/2025. **Esses números podem ser citados.** O que
   segue valendo é não inventar item que não esteja naquele documento.

**Minha recomendação, para constar:** a consulta jurídica continua valendo a
pena, e não pelo receio de processo — pelo ganho comercial. Com os números de
multa confirmados e dois ou três casos citáveis com segurança, o material fica
substancialmente mais forte do que esta versão conservadora. O que este documento
entrega é a possibilidade de **começar a anunciar antes disso**, sem inventar
nada.

---

## Resumo operacional

| Pode veicular hoje, sem advogado | Só depois de parecer |
|---|---|
| Tudo que descreve o que o produto faz | Qualquer valor de multa |
| Citação literal de lei, com link à fonte | Casos de tribunal, por nome ou número |
| A data de 26/05/2026, sem qualificar o regime | "Sua empresa está irregular" |
| Lei 14.133/2021 de forma descritiva | Lei 12.846/2013 para PME |
| Estatística da ACFE, com atribuição | "Cumpre a NR-1" / "fica em conformidade" |
| Perguntas ao leitor no lugar de vereditos | Numeração de itens da NR-1 além do 1.4.1.1 |
