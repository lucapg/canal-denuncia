# Reivindicação de conta — procedimento operacional

O que fazer quando uma empresa reivindica uma conta criada em seu nome por
alguém sem poderes. A obrigação está na **cláusula 4.4 do Termo** (v2, vigente
em 17/09/2026) e a promessa pública em `farolseguro.com.br/reivindicar`; a
redação das duas veio do parecer de 18/08/2026
(`docs/revisao-juridica/parecer-3-2026-08-18.md`).

> **O produto ainda não automatiza a parte mais delicada.** Congelar o acesso
> aos relatos preexistentes e transferir a titularidade são, hoje, passos
> manuais. Pior: o caminho mais natural — criar um usuário para o novo
> representante e entregar o painel — **entrega todo o conteúdo anterior a ele**,
> que é exatamente o que a cláusula proíbe. Enquanto não houver ferramenta, é
> este documento que impede o erro. Ver "O que falta no produto", no fim.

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

1. **Antes de dar qualquer acesso**, congele os relatos preexistentes. Hoje isso
   é feito caso a caso, pela restrição de avaliador
   (`/admin/denuncias/<id>` → restringir), e depende de um ADMIN da conta — por
   isso o passo 2 abaixo vem depois, nunca antes.
2. Emita o **relatório de verificação** da conta (`/backoffice/empresas/<id>` →
   emissão, solicitante EMPRESA). Ele contém contagens, datas, status e
   transições — **nenhum conteúdo de relato**. É o que a nova gestão recebe.
3. Só então crie o acesso do novo representante e entregue o relatório junto de
   uma explicação: os relatos anteriores existem, estão preservados e sob
   guarda cifrada, e o acesso ao mérito depende de decisão da empresa —
   normalmente com notificação aos colaboradores envolvidos.
4. Registre tudo na trilha: o que foi congelado, o que foi entregue e quando.

**O que nunca fazer:** entregar o painel com os casos abertos ao novo
representante "para ele mesmo ver o que tem". Quem criou a conta pode ser
denunciante ou denunciado, e quem relatou confiou naquele canal.

## 5. O que falta no produto (pendência, prazo 17/09/2026)

A cláusula 4.4 passa a vigorar em 17/09. Até lá, o backoffice deveria ganhar:

- **Congelar conta** — um botão que marque todos os casos existentes como
  restritos para qualquer usuário novo, sem depender de restrição caso a caso
  feita pelo ADMIN da empresa. As peças existem (`screeningBlockedIds` em
  `src/lib/caso/reports.ts`); falta o comando no backoffice.
- **Transferir titularidade** — criar o ADMIN do novo representante e revogar o
  anterior a partir do backoffice. Hoje só o próprio ADMIN da empresa cria
  usuários (`src/app/admin/usuarios/actions.ts`), o que é justamente quem se
  quer substituir.
- **Trilha específica** — eventos `CONTA_REIVINDICADA`, `CONTA_CONGELADA` e
  `TITULARIDADE_TRANSFERIDA`, para a diligência ficar demonstrável.

Enquanto isso não existir, a promessa é cumprida por procedimento — e o
procedimento é este documento.
