# Cinco peças de copy para a home — inspiradas no Querela

> Origem: análise do `querela.polsia.io` (landing de canal de denúncias em inglês
> para a Diretiva UE 2019/1937, do próprio Lucas), em 01/08/2026. São cinco
> elementos de copy que aquele site executa melhor do que a nossa home hoje,
> adaptados ao FarolSeguro, ao mercado brasileiro e ao que o nosso código
> realmente faz.
>
> **O que NÃO foi trazido de lá, de propósito:** esconder preço, trocar o
> self-service por "solicite um piloto", prometer atendimento humano por caso, e
> vocabulário criptográfico que o nosso código não sustenta. A justificativa está
> na última seção.

---

## Regra de ouro desta copy

Toda afirmação abaixo foi conferida contra o código em 01/08/2026. Nada aqui é
aspiracional. Em material de compliance, claim que não se comprova é passivo —
e o nosso diferencial inteiro depende de o anonimato ser verdade verificável.

**Fatos verificados (fonte no repositório):**

| Afirmação | Onde está no código |
|---|---|
| Não coletamos IP, navegador/dispositivo, localização nem identidade | `src/app/c/[slug]/page.tsx` (selo) e `ReportForm.tsx` |
| Criptografia AES-256-GCM em repouso | `src/lib/caso/crypto.ts`, usada em `attachments.ts` |
| Senha de acompanhamento = 3 palavras pt-BR + 2 dígitos | `src/lib/protocol.ts` (ex.: `brisa-farol-porto-42`) |
| Segredos guardados com Argon2 | `src/lib/auth/hash.ts` |
| Anexos: até 5 arquivos, 5 MB cada, retenção de 365 dias, cifrados | `src/lib/caso/attachments.ts` |
| Trilha de auditoria com autor, ação, detalhe e data | `prisma/schema.prisma`, model `AuditLog` |
| Triagem de conflito por nome ou setor citado no relato | `src/lib/caso/ai-triage-core.ts` |
| IA roda local (Ollama na rede interna da VPS) | infra; nenhum dado sai para terceiro |

**O que NÃO podemos afirmar** (o Querela afirma, nós não temos):
encadeamento criptográfico dos logs, retenção auditável de 7 anos, gestor de
caso humano designado, criptografia ponta a ponta no chat.

---

## Peça 1 — A tabela do anonimato (a mais importante)

**Onde entra:** home, seção nova logo depois dos diferenciais.

**O problema hoje:** nós já temos o selo "O que a gente não coleta" — mas ele
está em `/c/[slug]`, a página do **denunciante**. Quem decide a compra é o RH, o
SESMT ou o sócio, e essa pessoa **nunca vê esse selo**. Na home, o mesmo
argumento aparece encolhido num bullet do hero ("Não registramos IP"), que é a
versão mais fraca possível de um dos nossos dois maiores diferenciais.

**O que muda:** promover o selo para a home e acrescentar a segunda coluna. A
coluna do que *fica* registrado é o que converte a afirmação de slogan em
auditoria — e é justamente ela que responde a pergunta do comprador: "se não
guarda nada, o que eu mostro para o auditor?".

### Copy pronta

> **Anonimato que você pode conferir**
>
> A maioria dos canais promete anonimato em contrato. Aqui ele é uma
> consequência da arquitetura: o dado não deixa de ser mostrado — ele não chega
> a existir.

**Coluna A — O que nunca é coletado**

- Endereço IP
- Navegador e dispositivo
- Localização
- Referenciador (de onde a pessoa veio)
- Identidade — a menos que a própria pessoa escolha se identificar

**Coluna B — O que fica registrado**

- O protocolo do caso e a senha de acompanhamento, que só o denunciante possui
- Os fatos, datas e nomes que o denunciante decidiu escrever
- Os anexos que ele anexou, cifrados em repouso
- As mensagens trocadas no chat do caso
- A trilha de auditoria: quem fez o quê, e quando, do lado da empresa

**Fecho:**

> A coluna da esquerda é o que protege quem relata. A da direita é o que você
> apresenta à fiscalização. Nenhuma das duas depende de confiar na nossa palavra.

**Nota de implementação:** reaproveitar o componente do selo de
`src/app/c/[slug]/page.tsx` em vez de escrever outro — o texto da esquerda já
existe e está correto, só falta a coluna da direita e a moldura de duas colunas.
"Referenciador" só entra se for verdade que não é registrado; conferir antes.

---

## Peça 2 — Três números no hero

**Onde entra:** hero da home, substituindo ou complementando os três bullets
atuais ("Não registramos IP · Protocolo e chat com a empresa · Relato em menos
de 2 minutos").

**O problema hoje:** os três bullets são frases. Frase se lê e se esquece;
número ancora. O Querela usa `0 / 1 / 7 anos` como espinha narrativa e funciona.

**Cuidado:** o número tem que ser verdadeiro e favorável. Nossa retenção de
anexos é de 1 ano — não usar como âncora, porque comparada aos 7 anos do
concorrente ela enfraquece em vez de fortalecer.

### Variante A — foco em confiança (recomendada)

| Número | Rótulo | Apoio |
|---|---|---|
| **0** | metadados de identificação coletados | IP, navegador, dispositivo e localização não são registrados |
| **2 min** | do relato ao protocolo | Formulário curto e guiado, sem os 17 campos dos canais tradicionais |
| **30 dias** | grátis, sem cartão | O canal em produção antes de qualquer pagamento |

### Variante B — foco em objeção comercial

| Número | Rótulo | Apoio |
|---|---|---|
| **0** | metadados de identificação coletados | O anonimato é arquitetura, não cláusula de contrato |
| **0** | reuniões para saber o preço | O valor está publicado nesta página |
| **R$ 49** | por mês, a partir de | Preço por faixa de colaboradores, cobrado por CNPJ |

**Recomendação:** a Variante A no hero (fala com o medo) e a Variante B na seção
de preços (fala com a objeção). Não usar as duas no mesmo bloco — perde força.

---

## Peça 3 — Amarrar o fluxo ao que o auditor espera ver

**Onde entra:** seção "Como funciona", na linha de apoio abaixo do título.

**O problema hoje:** a linha atual é *"Uma sequência simples para quem denuncia e
para quem apura."* Ela descreve, mas não justifica. O comprador não está atrás de
simplicidade — está atrás de não ser autuado.

**O que muda:** dizer explicitamente que aquele fluxo é o que se espera ver
documentado. Uma frase, e o enquadramento inteiro da seção muda.

### Copy pronta

> **Do relato à resposta, em três passos**
>
> É a mesma sequência que a fiscalização espera encontrar documentada: o relato
> recebido, o tratamento registrado e a resposta devolvida a quem denunciou.
> Cada passo gera evidência datada, sem ninguém precisar montar planilha depois.

**Ressalva jurídica obrigatória:** não escrever que "a NR-1 exige estes três
passos" — a norma exige "procedimentos para recebimento e acompanhamento de
denúncias", sem prescrever o desenho. Dizer que a nossa sequência **atende** o
que a norma pede é correto; dizer que ela **é** o que a norma determina é
overclaim. Ver `consulta-advogado.md`, seção 6, frase 2.

---

## Peça 4 — A triagem de conflito dita pelo medo real

**Onde entra:** card "Investigado não vê o próprio caso", nos diferenciais.

**O problema hoje:** o texto atual é tecnicamente correto e emocionalmente
morno — fala em "avaliador", "permissões configuradas à mão". Ninguém tem medo
de permissão mal configurada. As pessoas têm medo de que a denúncia caia na mão
exata de quem elas estão denunciando.

**O que muda:** nomear as duas situações que o funcionário de fato teme.

### O que a triagem faz de verdade (conferido em 01/08/2026)

`src/lib/caso/screening.ts` monta os termos de bloqueio a partir de **duas coisas, e
só duas**: o **nome** do avaliador (completo e cada nome próprio com 3+ letras) e
o **setor** dele (completo e cada palavra com 2+ letras). Não existe no sistema
nenhuma noção de hierarquia — o `GESTOR` do `schema.prisma` é papel no painel,
não chefia organizacional.

**Portanto:**

- ❌ **"Nunca o gestor direto de quem relatou" é impossível e não pode ser dito.**
  O denunciante é anônimo: o sistema não sabe quem ele é, logo não tem como saber
  quem é o gestor dele. Prometer isso seria vender o que o produto não faz — e
  num produto cujo argumento central é anonimato verificável, é o pior lugar
  possível para exagerar.
- ✅ **"O RH não vê quando o relato é sobre o RH" pode ser dito, com precisão.**
  Funciona por setor: se o relato menciona o RH e o avaliador é do setor de RH, o
  bloqueio dispara. A condição é o relato citar o setor — então a frase precisa
  dizer "quando o relato menciona", não "sempre que for sobre".

Dois fatos que a copy antiga desperdiçava e que são argumento de venda forte:

1. **A camada de termos é conservadora por projeto** — na dúvida, bloqueia. O
   comentário do código é explícito: falso positivo só restringe um avaliador;
   falso negativo expõe o caso.
2. **O refino por IA só remove bloqueio, nunca cria** — e roda local, via Ollama
   no próprio servidor. "Incerto", falha ou timeout mantêm o bloqueio
   (fail-conservative).

### Copy pronta (corrigida)

> **E se a denúncia cair na mão de quem está sendo denunciado?**
>
> Aqui ela não chega. Quando o relato menciona o nome ou o setor de alguém do
> comitê, o caso fica invisível para essa pessoa — antes de aparecer na tela
> dela. Se o relato é sobre o RH, quem é do RH fica de fora.
>
> Na dúvida, o sistema bloqueia. Um avaliador a menos num caso é um problema
> pequeno; o investigado lendo a própria denúncia é um problema que não tem
> conserto.
>
> Nos canais tradicionais isso depende de alguém ter configurado a permissão
> certa antes de o caso existir. Aqui é automático, e pelo conteúdo do relato.

**Nota:** a última linha do bloco anterior ("a checagem roda de novo quando entra
avaliador novo e quando o denunciante manda mensagem nova") é verdadeira e pode
virar uma linha de apoio, se houver espaço.

---

## Peça 5 — Mostrar um caso, não só indicadores

**Onde entra:** seção "Por dentro do painel", ao lado do mockup atual.

**O problema hoje:** nosso mockup mostra KPIs, gráfico de barras e três linhas de
protocolo. É competente e frio. O Querela mostra um trecho do relato — e é isso
que faz o comprador entender o que ele vai receber às sete da manhã de uma
terça-feira.

**Por que importa:** é prova de **produto**, que substitui parcialmente a prova
social que não temos. E é honesta, desde que marcada como fictícia.

### Copy pronta (cartão de caso)

> `Caso M4C5-KLJ5` · **Recebida** · há 14 minutos
> Categoria: Assédio moral · Prioridade: Alta
>
> **Trecho do relato**
> "Há meses o gerente da unidade faz comentários sobre a aparência de duas
> colegas na frente da equipe. Quando alguém reage, ele diz que foi brincadeira.
> Ninguém quer reclamar com medo da escala do mês seguinte. Não quero me
> identificar agora, mas queria saber que alguém leu."
>
> Anexos: 1 · Acompanhamento por protocolo e senha
> ⊗ Triagem de conflito executada — 1 avaliador impedido neste caso
>
> *Exemplo ilustrativo. Nenhum caso real é exibido — os relatos são cifrados e
> nem o FarolSeguro tem acesso ao conteúdo de um canal de cliente.*

**Regras inegociáveis:**
1. A marcação de "exemplo ilustrativo" fica **dentro** do cartão, não em nota de
   rodapé escondida.
2. Nunca usar relato real, nem de cliente, nem anonimizado.
3. Manter o formato de protocolo que o sistema gera de verdade
   (`src/lib/protocol.ts`) — inventar formato quebra a coerência com a `/demo`.

---

## O que deliberadamente NÃO trouxemos do Querela

| Elemento dele | Por que não |
|---|---|
| Preço oculto, "solicite um piloto" | É exatamente o que a nossa home ataca no comparativo. Preço público é o nosso diferencial mais barato e mais defensável — abrir mão dele é entregar a única coisa que nenhum concorrente copiou ainda |
| Gestor de caso humano designado | É consultoria com casca de SaaS. Nosso modelo é entregar a ferramenta e a empresa responder — é o que permite cobrar R$ 49 a R$ 799 com custo marginal quase zero |
| Funil por e-mail, sem self-service | CPA altíssimo e conversão não mensurável na sessão. Incompatível com verba de R$ 1.500–2.000/mês em Search |
| "Cryptographically chained provenance", "end-to-end encrypted" | Não temos encadeamento criptográfico de log nem E2E no chat. Claim técnico não sustentado, em produto de compliance, é passivo |
| Retenção de 7 anos como âncora | Nossa retenção de anexos é de 1 ano. Usar o número nos enfraquece |

---

## Ordem sugerida de implementação

| # | Peça | Esforço | Por que nessa ordem |
|---|---|---|---|
| 1 | Tabela do anonimato | Baixo (componente já existe) | Maior impacto, menor custo — reforça o diferencial que sustenta o preço |
| 2 | Números no hero | Baixo | Melhora a primeira dobra, onde o tráfego pago cai |
| 3 | Cartão de caso | Médio | Prova de produto, cobre parte do buraco de prova social |
| 4 | Triagem pelo medo real | Baixo | Depende de conferir a regra implementada antes |
| 5 | Amarração ao auditor | Trivial | Uma frase, mas espera o parecer sobre overclaim |

**Dependência:** as peças 3 e 5 tocam afirmações legais. A peça 5 só sobe depois
do retorno da `consulta-advogado.md`. As peças 1, 2 e 4 podem subir antes — não
fazem afirmação jurídica nova.
