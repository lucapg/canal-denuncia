# Rascunho de e-mail — 2ª rodada de revisão jurídica (textos novos após o parecer de 16/08/2026)

**Para:** [nome/e-mail do advogado ou escritório]
**Assunto:** FarolSeguro — 2ª rodada: cláusula 12 do Termo (v10), DPA A8.6, Política de Retenção e textos operacionais

Olá, [nome].

Obrigado pelo parecer de 16 de agosto. Implementamos tudo o que foi recomendado:
o Termo passou a v9 com as suas cláusulas revisadas, o DPA foi publicado com link
permanente, o prazo de incidentes ficou alinhado à Resolução CD/ANPD nº 15/2024
(48 horas úteis da operadora para a controladora, para que ela cumpra os 3 dias
úteis), o rodapé do site ganhou a ressalva sobre Lei 14.457/2022 e NR-1, e o
relatório estatístico à fiscalização foi construído exatamente com os limites que
o senhor fixou — só metadados, sem qualquer texto livre.

Desde então redigimos textos novos, que ainda **não passaram pela sua revisão**, e
é sobre eles que peço esta segunda rodada. Todos já estão publicados (o produto
está em operação), mas estão marcados internamente como pendentes de validação.

## 1. Termo de Adesão v10 — cláusula 12, "Alterações deste Termo" (a mais importante)

Foi a única alteração de texto desde a v9. Motivo: o Termo não dizia como ele
próprio poderia mudar, e queremos poder atualizá-lo sem insegurança para os dois
lados. A redação que usamos distingue alterações não materiais (valem pela
continuidade do uso, após aviso de 30 dias) de materiais — preço, obrigações
essenciais, papéis de tratamento de dados, limitação de responsabilidade, foro —
que dependem de **aceite expresso do administrador no painel**, com registro de
data, hora e versão; até o aceite, permanece aplicável a versão anteriormente
aceita, e a contratante pode rescindir sem ônus até a data de vigência.

Perguntas objetivas:

a) A redação da cláusula 12 (texto integral no anexo e em farolseguro.com.br/termos)
   é válida e suficiente para contratação de adesão entre empresas? Algum item
   precisa de ajuste para não ser tido por abusivo ou surpreendente (arts. 423 e
   424 do Código Civil)?
b) A distinção entre alteração material e não material está bem construída? O rol
   da 12.4 é adequado ou deve ser fechado/ampliado?
c) **Ponto que nos incomoda:** a própria v10 entrou em vigor sem os 30 dias de
   antecedência que a 12.2 promete — ela é a cláusula que cria a regra e não
   agrava obrigação alguma da contratante. Isso é defensável ou convém alguma
   ressalva/regra de transição no texto?
d) A implementação corresponde à cláusula? Hoje o painel mostra um aviso quando há
   versão nova; quando a mudança é material, o administrador é levado a uma página
   de aceite antes de seguir usando o painel; o gestor (perfil sem poderes de
   administração) não é bloqueado; o aceite fica na trilha de auditoria da conta e
   aparece na página de assinatura. Publicamos também o histórico com o texto
   integral de todas as versões que já vigoraram (farolseguro.com.br/termos/historico).

## 2. DPA — cláusula A8.6 (nova): retenção do registro de emissão de relatórios

Como o relatório de verificação à fiscalização passou a existir de fato,
acrescentamos ao DPA a cláusula que trata do que fica guardado de cada emissão
(código público, período, data, solicitante, destinatário, total de casos, hashes
de integridade e o documento entregue, que só contém metadados) e por quanto tempo:
**5 anos da emissão, mesmo após o fim do contrato**, como evidência do que foi
disponibilizado, sem ser alcançado pela eliminação geral prevista em A8.3.

Perguntas: o prazo de 5 anos é adequado (e qual seria a base — prescrição, prova
de cumprimento de obrigação legal)? A redação basta para justificar a conservação
depois do encerramento? Deve constar também do Termo, e não só do DPA?

## 3. Política de Retenção e Descarte de Dados (documento novo)

O senhor listou este documento entre os obrigatórios para o lançamento; ele foi
criado e está em farolseguro.com.br/retencao, com uma tabela por tipo de dado
(relatos, mensagens, anexos, identificação opcional, cadastro da empresa e
usuários, trilha de auditoria, backups, registros técnicos, e-mails transacionais,
dados após o encerramento, período de avaliação não convertido, sessões e tokens).

Os prazos foram definidos por nós e queremos sua validação, em especial:
- eliminação em até 30 dias após o prazo de 30 dias de exportação previsto na
  cláusula 9.3 do Termo;
- período de avaliação não convertido: eliminação após 90 dias sem contratação;
- evidências de incidente: descarte em até 30 dias após o encerramento do registro;
- **pendência que ficou do seu parecer:** por quanto tempo devemos conservar o
  registro do aceite do Termo e os dados de faturamento após o encerramento do
  contrato? Hoje o texto diz "pelo tempo necessário a obrigações fiscais e à
  defesa em eventual litígio" — gostaríamos de um prazo concreto.

## 4. Política de Privacidade — seções 5 e 6 (trechos novos)

Na seção 5 (compartilhamento) passamos a informar que, a pedido de órgão
fiscalizador ou da própria empresa contratante e nos termos da cláusula 8 do
Termo, podemos emitir relatório de verificação com metadados, sem conteúdo de
relatos. Na seção 6, incluímos a retenção de 5 anos do registro de emissão.
Pedimos a conferência dessas duas passagens à luz da LGPD (bases legais e dever
de informação ao titular).

## 5. Textos operacionais que fazem afirmação jurídica

Não são cláusulas, mas são o que o cliente lê e podem ser usados contra nós.
Estão transcritos no anexo:

- **e-mail de aviso de nova versão do Termo** (informa vigência, o que mudou, se
  exige aceite, e o direito de rescindir sem ônus até a vigência);
- **página de aceite no painel** (declaração de que a pessoa é representante
  autorizada; texto sobre não aceitar e pedir cancelamento);
- **e-mails de troca de senha** (confirmação por link e aviso de alteração).

Pergunta: alguma dessas mensagens promete mais do que deve, ou deveria conter
ressalva que hoje não contém?

## 6. Itens do seu parecer que continuam pendentes

- modelo do **termo de recebimento** da cópia de segurança entregue no
  encerramento (DPA, A8.4) — o senhor indicou criar por demanda;
- cláusulas do DPA ainda marcadas para revisão: **A4.1-d** (suboperador de
  backup no exterior), **A8.4** e **A9.1** (transferência internacional);
- confirmação de que o desenho do relatório à fiscalização, já em produção,
  corresponde ao que foi aprovado: apenas metadados e indicadores, protocolos
  anonimizados por função criptográfica, código público de verificação em
  farolseguro.com.br/verificar, emissão registrada na trilha e visível à empresa,
  e bloqueio técnico (não apenas procedimental) de qualquer campo de texto livre.

## Materiais

- Termo de Adesão v10 (anexo e em farolseguro.com.br/termos);
- Contrato-modelo com Anexo I — DPA, incluindo A8.6 (anexo);
- Política de Retenção e Descarte (anexo e em farolseguro.com.br/retencao);
- Textos operacionais — e-mails e página de aceite (anexo);
- Política de Privacidade: farolseguro.com.br/privacidade;
- Histórico de versões do Termo: farolseguro.com.br/termos/historico.

Por favor, informe escopo, prazo e honorários desta segunda rodada. Se preferir,
podemos marcar uma conversa de 30 minutos antes, para o senhor entender como o
aceite e o relatório funcionam no produto.

Atenciosamente,

Lucas Pereira Guimarães
Digital Logic Desenvolvimento de Software Ltda. — Digital LPG
FarolSeguro
CNPJ 68.375.028/0001-47
[telefone]
contato@farolseguro.com.br

---

## Observação interna

Não enviar sem preencher destinatário e telefone. Anexos gerados a partir de
`docs/termo-de-adesao.md`, `docs/contrato-modelo-saas.md`, `docs/politica-retencao.md`
(só a parte pública, sem o anexo interno) e um extrato dos textos operacionais.
