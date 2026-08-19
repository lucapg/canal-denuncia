# Reivindicação de conta — procedimento operacional

O que fazer quando uma empresa reivindica uma conta criada em seu nome por
alguém sem poderes. A obrigação está na **cláusula 4.4 do Termo** (v2, vigente
em 17/09/2026) e a promessa pública em `farolseguro.com.br/reivindicar`; a
redação das duas veio do parecer de 18/08/2026
(`docs/revisao-juridica/parecer-3-2026-08-18.md`).

> **A ferramenta existe desde 18/08/2026**, no card "Reivindicação de conta" de
> `/backoffice/empresas/<id>`: transferir por ali congela todos os relatos
> anteriores ANTES de o acesso existir. O que este documento continua guardando
> é o que a ferramenta não decide por você — a documentação exigida, o
> contraditório de 5 dias úteis e a conversa com a nova gestão.
>
> Depois que a conta é marcada como reivindicada, **todo vínculo criado
> daí em diante** — inclusive pelo próprio titular, em `/admin/usuarios` —
> nasce sem alcance ao que é anterior à transferência. Foi assim que o bypass
> foi fechado: o critério é a data do relato, não a identidade de quem acessa.

## 1. Receber e conferir (até 2 dias úteis para a primeira resposta)

Documentação **cumulativa**, conforme a 4.4:

- [ ] contrato social consolidado ou estatuto social registrado, com a última
      alteração;
- [ ] documento de identificação do administrador legal **ou** procuração com
      poderes específicos, quando quem assina não for administrador;
- [ ] validação de titularidade: e-mail no domínio oficial da empresa **ou**
      documento assinado com e-CNPJ (ICP-Brasil).

Confira o CNPJ na Receita (`/api/cnpj` faz a consulta) e guarde tudo — a
documentação recebida é prova da diligência.

## 2. Contraditório (5 dias úteis)

- [ ] Notificar quem criou a conta pelo e-mail do cadastro, dando **5 dias
      úteis** para se manifestar. Diga o que foi alegado, sem expor documentos
      de terceiros.
- [ ] Havendo fundada suspeita de fraude ou risco à segurança,
      **suspender cautelarmente**: `/backoffice/empresas/<id>` → "Suspender".
      Isso bloqueia o painel e **não** derruba o canal público — o denunciante
      continua conseguindo relatar e acompanhar, sempre.
- [ ] Registrar a notificação e a resposta (ou o silêncio) na trilha.

## 3. Decidir

Confirmada a legitimidade, a empresa titular escolhe **transferir** ou
**encerrar** a conta. Encerrando, siga a Política de Retenção — nada de exclusão
manual fora dela.

## 4. Transferir sem entregar o conteúdo anterior

Esta é a parte que não pode ser feita "no automático". A ordem importa:

1. **`/backoffice/empresas/<id>` → card "Reivindicação de conta" → Transferir
   titularidade.** Informe nome e e-mail do representante comprovado e mantenha
   "Revogar acessos atuais" marcado. A ação faz, nesta ordem: cria o vínculo de
   ADMIN, **congela todos os relatos existentes** para ele e remove os acessos
   anteriores (as sessões abertas caem junto). Nada disso depende de você
   lembrar da ordem certa — ela está no código, com teste.
2. Emita o **relatório de verificação** da conta (`/backoffice/empresas/<id>` →
   emissão, solicitante EMPRESA). Ele contém contagens, datas, status e
   transições — **nenhum conteúdo de relato**. É o que a nova gestão recebe, e é
   como a cláusula 4.4 cumpre a entrega da "trilha de auditoria e metadados
   consolidados": pelo documento emitido no backoffice, não pelo painel, onde os
   casos anteriores permanecem congelados.
3. Avise o novo representante: a senha se define por "Esqueci minha senha"; os
   relatos anteriores existem, estão preservados sob guarda cifrada, e o acesso
   ao mérito depende de decisão da empresa — normalmente com notificação aos
   colaboradores envolvidos. Relatos que chegarem DEPOIS da transferência são
   da nova gestão e aparecem normalmente.
4. Confira a trilha: `TITULARIDADE_TRANSFERIDA` registra quantos relatos foram
   congelados e de quem o acesso foi revogado.

**Se o acesso do novo representante já existia** (transferência feita antes
desta ferramenta, ou pessoa que já estava na conta), use no mesmo card
"Congelar relatos para um usuário existente": ele congela o que existe para
aquele usuário **e marca a conta como reivindicada**, que é o que faz os
próximos vínculos já nascerem bloqueados. A diferença para a transferência é
só não criar acesso novo nem revogar os atuais.

**O que nunca fazer:** entregar o painel com os casos abertos ao novo
representante "para ele mesmo ver o que tem". Quem criou a conta pode ser
denunciante ou denunciado, e quem relatou confiou naquele canal.

## 5. Como funciona por dentro

`src/lib/backoffice/reivindicacao.ts`, com teste em `test/reivindicacao.test.ts`:

- **A garantia mora na LEITURA.** `src/lib/caso/acesso.ts` compara três carimbos
  que já existem — a data do vínculo, a data do relato e `Company.claimedAt` — e
  nega o acesso quando o vínculo nasceu a partir do marco e o relato é anterior a
  ele. Não há corrida: nada depende de uma varredura ter terminado. O
  congelamento gravado em `screeningBlockedIds` continua sendo feito como defesa
  em profundidade, mas duas versões desta ferramenta tentaram fazer dele a
  garantia e as duas vazaram na fronteira, com relato chegando durante a
  operação.
- **O marco é `Company.claimedAt`**, gravado na transferência. Congelar por
  DATA, e não por identidade, é o que impede o contorno: o titular recebe papel
  ADMIN, pode criar usuários em `/admin/usuarios`, e um bloqueio por
  `Admin.id` acabaria em dois cliques — cria outro usuário, lê por ele. Pior:
  bastaria excluir-se e recadastrar o próprio e-mail para voltar com id novo,
  fora de qualquer lista. Data de relato não é fabricável pelo painel.
- **`transferirTitularidade(...)`** faz tudo numa transação: cria o vínculo,
  grava o marco, congela todos os relatos anteriores a ele e — se pedido —
  remove os acessos atuais. A transação cobre a ordem e a falha parcial: sem
  ela, um processo que caísse no meio deixaria um ADMIN com acesso ao que ainda
  não fora congelado.
- **`congelarRelatosAnterioresAoMarco(...)`** roda em TODA criação de usuário do
  painel (`src/app/admin/usuarios/actions.ts`), inclusive quando quem cria é o
  próprio titular. Sem reivindicação registrada, é no-op.
- **Superfícies cobertas pela regra de leitura:** detalhe e as cinco actions do
  caso (`casoAcessivel`), dashboard, lista, anexos, o relatório do painel
  (página, CSV e impressão) e o download das emissões à fiscalização. O banner
  de casos em stand-by também deixa de contar o que é anterior ao marco — ele
  entregaria o volume exato de relatos congelados.
- O bloqueio continua sendo gravado em `Report.screeningBlockedIds` como defesa
  em profundidade, mas **não é ele que garante**: um relato cuja lista tenha sido
  perdida (corrida, refino por IA) continua invisível, porque a decisão é
  tomada na leitura. Há teste para isso.
- **Dois marcos, e vale o mais restritivo:** `Company.claimedAt` alcança quem
  nasceu depois da transferência; `Admin.frozenUntil` alcança o vínculo que já
  existia — o caso do botão avulso, em que o marco da empresa seria no-op por
  construção.
- Trilha: `TITULARIDADE_TRANSFERIDA` e `CONTA_CONGELADA`, visíveis no histórico
  da empresa no backoffice.

**O que ainda é manual, de propósito:** conferir a documentação, conduzir o
contraditório e decidir entre transferir e encerrar. São julgamentos, não
cliques.

**Se a operação falhar com erro de banco, repita.** A gravação dos marcos é uma
transação curta; se uma denúncia estiver sendo gravada no mesmo instante, o
SQLite pode recusar uma das duas. Nada fica pela metade — ou os marcos foram
gravados, ou não foram — e repetir resolve. O canal do denunciante tem
precedência de propósito: a varredura de congelamento roda fora da transação
justamente para não fazer uma denúncia esperar por operação administrativa.

**Dívida conhecida:** a lista gravada em `Report.screeningBlockedIds` divide o
campo com a triagem de conflito e com o refino por IA, que remove ids — e o
campo não guarda a origem de cada bloqueio. Como a garantia da cláusula 4.4
passou a ser aplicada na leitura, um id removido de lá por engano não abre o
conteúdo; o efeito seria só perder a defesa em profundidade. Se o refino por IA
for ligado com volume, ainda vale separar as duas semânticas.
