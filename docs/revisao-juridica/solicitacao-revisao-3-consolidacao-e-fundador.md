# Rascunho de e-mail — 3ª rodada de revisão jurídica (18/08/2026)

**Para:** [nome/e-mail do advogado ou escritório]
**Assunto:** FarolSeguro — 3ª rodada: consolidação dos documentos em v1, carta-compromisso do Programa Fundador, processo de reivindicação de conta e descarte de evidências de incidente

Olá, [nome].

Obrigado pelo parecer de 17 de agosto. Aplicamos tudo: o rol da cláusula 12.4
ficou exemplificativo, a 8.2 do DPA passou a citar a retenção de cinco anos do
registro de emissão, os prazos de retenção foram fixados como o senhor indicou
(cinco anos para aceite e trilha contratual e para faturamento/NFS-e; noventa
dias para avaliação não convertida; trinta dias para evidências de incidente),
o modelo de termo de recebimento de backup entrou no repositório e o relatório à
fiscalização ficou como o senhor o chancelou.

Esta terceira rodada tem quatro assuntos. Três já estavam na sua lista de
pendências; o primeiro é novo e é o mais importante, porque foi uma decisão
tomada **depois** do seu parecer e mexe no texto que o senhor havia revisado.

## 1. Consolidação de todos os documentos em "versão 1" (o ponto principal)

**O que foi feito, em 17 e 18 de agosto.** Durante o desenvolvimento, o Termo de
Adesão chegou à versão 11 — foram onze iterações em poucas semanas, quase todas
anteriores a existir qualquer cliente. Verificamos que **nenhuma empresa
contratante real chegou a aceitar qualquer dessas versões**: as três contas
cadastradas eram de teste, nossas. Diante disso, decidimos tratar todos os
documentos como **primeira versão**: o Termo passou a ser "v1, de 17/08/2026", e
o DPA, a Política de Privacidade e a Política de Retenção passaram a exibir a
mesma data, sem histórico anterior.

Três consequências práticas:

a) **O histórico público de versões saiu do ar.** Antes existia
   farolseguro.com.br/termos/historico, com o texto de cada versão anterior.
   Hoje o site publica apenas a versão vigente, e aquela rota redireciona para
   /termos. Os textos antigos continuam preservados no nosso repositório de
   código (versionado, com data e autoria de cada mudança), mas não são mais
   publicados.

b) **A cláusula 12.1 teve de ser reescrita**, porque prometia exatamente o
   histórico público que deixou de existir. A redação nova diz que toda versão
   recebe número e data de vigência e é publicada em farolseguro.com.br/termos,
   e que **a versão anteriormente aceita pela contratante fica registrada na
   conta dela e é fornecida mediante solicitação** ao contato da cláusula 11.1.
   As cláusulas 12.2 a 12.6 (aviso prévio de 30 dias, aceite expresso das
   mudanças materiais, rescisão sem ônus, registro do aceite) ficaram como o
   senhor as revisou.

c) **O aceite registrado das três contas de teste foi zerado.** Elas tinham
   aceitado versões (v7, v9) cujos textos não são mais publicados; em vez de
   presumir que o aceite antigo vale para a v1, o sistema vai pedir o aceite da
   v1 na próxima entrada de cada uma, e a trilha de auditoria registra o motivo.

**Perguntas:**

1. A consolidação é defensável? Isto é: sendo certo que nenhuma contratante real
   aceitou as versões anteriores, há algum problema em passarmos a apresentar o
   documento como primeira versão, de 17/08/2026?
2. A nova redação da 12.1 é suficiente? Fornecer a versão aceita **mediante
   solicitação**, com o texto preservado internamente, cumpre o dever de
   informação e de prova, ou o senhor recomenda publicar o histórico de novo?
3. Guardar os textos anteriores apenas no repositório de código (com data e
   autoria por mudança) é prova adequada, ou o senhor recomenda outra forma de
   arquivo?
4. Do primeiro cliente real em diante, a numeração recomeça em v2, v3 e assim
   por diante, com o rito da 12.2. Confirma que essa é a leitura correta?

## 2. Carta-compromisso do Programa Fundador (documento novo, em anexo)

Vamos oferecer às primeiras empresas uma condição de "fundador", registrada por
escrito antes da adesão. O documento em anexo é o modelo, ainda não usado com
ninguém. O núcleo dele:

- 90 dias sem cobrança (o teste padrão da plataforma é de 30);
- depois, **R$ 49,00/mês qualquer que seja a faixa de colaboradores** — a tabela
  pública vai de R$ 49 a R$ 799 conforme o porte;
- **sem reajuste por 24 meses**; do 25º mês em diante aplica-se apenas o reajuste
  anual do IPCA previsto na cláusula 6.1 do Termo, **incidente sobre os R$ 49**;
- a empresa **não retorna à tabela** mesmo crescendo de porte;
- contrapartida: uso real do canal e três conversas de feedback de até 30 minutos
  nos primeiros 90 dias; menção do nome como empresa fundadora **apenas se e
  quando ela autorizar**, e a recusa não afeta as demais condições;
- cancelamento livre, sem multa; cancelando, a condição se encerra e uma nova
  contratação segue a tabela vigente;
- cláusula final dizendo que, havendo divergência quanto a preço e reajuste nos
  primeiros 24 meses, **prevalece a carta** sobre o Termo de Adesão.

**Perguntas:**

a) A carta prevalece mesmo sobre o Termo de Adesão no ponto de preço e reajuste,
   como a cláusula 7 dela afirma? Ou o correto é formalizá-la como **aditivo ao
   Termo**, afastando expressamente a cláusula 6.1 no período?
b) Havia uma versão anterior que prometia o preço "travado enquanto a assinatura
   ficar ativa". Trocamos por 24 meses justamente para não criar obrigação
   perpétua sem reajuste. A promessa de que a empresa **nunca volta à tabela**
   (item 4 da carta), essa sim sem prazo, cria algum risco parecido? Como o
   senhor a redigiria?
c) A contrapartida (usar o canal e participar de três conversas) deve ser
   redigida como **obrigação exigível** — com alguma consequência se não
   cumprida — ou é melhor mantê-la como expectativa declarada, sem sanção?
d) A autorização para citar o nome da empresa como fundadora precisa de redação
   específica (LGPD, direito de imagem/marca), ou a forma atual — opcional,
   revogável, sem efeito sobre o preço — basta?
e) Alguma outra cláusula que o senhor consideraria indispensável nesse tipo de
   carta comercial pré-contratual?

## 3. Processo de reivindicação de conta (/reivindicar) — pendência dos dois pareceres

A plataforma exige CNPJ ativo na Receita e confirmação por e-mail no cadastro, e
quem cadastra declara ser representante autorizado. Ainda assim, alguém sem
autorização — um funcionário agindo por conta própria, por exemplo — pode criar
um canal em nome de uma empresa. A página farolseguro.com.br/reivindicar diz que
a empresa titular do CNPJ pode reivindicar a conta e que, comprovada a
titularidade, suspendemos o acesso de quem criou e transferimos ou encerramos a
conta. **O processo em si nunca foi validado juridicamente** — é a pendência que
ficou aberta nos dois pareceres.

**Perguntas:**

a) Que prova de representação devemos exigir (contrato social, procuração,
   e-CNPJ, e-mail com domínio da empresa)? Qual o mínimo defensável?
b) Devemos comunicar quem criou a conta e dar prazo de manifestação antes de
   suspender? Qual prazo?
c) **O ponto mais delicado:** o que fazer com as denúncias já recebidas naquele
   canal. Elas são anônimas, foram feitas por trabalhadores confiando naquele
   canal, e podem envolver justamente quem criou a conta. Transferir para o novo
   representante, encerrar sem transferir, ou manter só metadados? Qual desses
   caminhos protege melhor o denunciante e a plataforma?
d) Deve haver uma cláusula sobre isso no Termo de Adesão, ou basta a política
   publicada na página?

## 4. Descarte das evidências de incidente de segurança

O senhor fixou trinta dias após o encerramento do registro perante a ANPD ou o
comitê de crise, mantido o relatório consolidado na trilha de governança. Falta
escrever isso no nosso plano de resposta a incidentes.

**Perguntas:**

a) Como definir com precisão o "encerramento do registro" quando não houve
   comunicação à ANPD — por exemplo, incidente sem risco relevante, tratado
   internamente? Vale a data do encerramento interno documentado?
b) O relatório consolidado que fica na trilha deve ser guardado por quanto tempo?
   Cinco anos, como o resto da trilha contratual?

## 5. Um ponto menor, sobre prospecção

Vamos começar a abordar empresas por e-mail (B2B, contato profissional, sem
mala direta): mensagem individualizada, identificação completa do remetente,
opção de descadastro na própria mensagem e nenhum anexo no primeiro contato. Os
textos descrevem o que a norma prevê e não afirmam que a empresa destinatária
está irregular ou obrigada. Há algo além disso que o senhor recomende — base
legal a declarar, prazo de guarda dos contatos, texto de opt-out?

---

**Anexos:**

1. Termo de Adesão v1, de 17/08/2026 (texto integral, com a 12.1 nova).
2. Carta-compromisso do Programa Fundador (modelo, ainda não utilizado).
3. Plano de resposta a incidentes (para a seção 4).
4. Texto atual da página de reivindicação de conta (para a seção 3).

Fico à disposição para qualquer esclarecimento.

[nome], [telefone]
FarolSeguro — Digital Logic Desenvolvimento de Software Ltda
CNPJ 68.375.028/0001-47

---

## Notas internas (não enviar)

- Falta preencher: nome e e-mail do advogado, e o telefone do Lucas.
- A seção 1 é a que mais importa: é a única mudança de texto **posterior** ao
  parecer de 17/08 na parte que o advogado revisou.
- A seção 2 trata de documento que ainda não foi usado com ninguém — se a
  resposta demorar, nada trava, desde que nenhuma carta seja assinada antes.
- Origem das pendências 3 e 4: seção "Pendências que seguem em aberto" de
  `docs/revisao-juridica/parecer-2-2026-08-17.md`.
