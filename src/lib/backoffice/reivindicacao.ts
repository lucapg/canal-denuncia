// Reivindicação de conta: congelamento dos relatos e transferência de
// titularidade, operados pelo BACKOFFICE (cláusula 4.4 do Termo, vigente em
// 17/09/2026; procedimento em docs/reivindicacao-de-conta.md).
//
// Por que existe: quando uma empresa reivindica uma conta aberta em seu nome
// por alguém sem poderes, o novo representante NÃO pode ver o conteúdo dos
// relatos anteriores — quem criou a conta pode ser denunciante ou denunciado
// (parecer de 18/08/2026).
//
// ONDE MORA A GARANTIA: na LEITURA (src/lib/caso/acesso.ts), comparando três
// carimbos que já existem — a data do vínculo, a data do relato e
// `Company.claimedAt`. Vínculo criado a partir do marco não abre relato
// anterior a ele, ponto. O congelamento gravado abaixo é defesa em
// profundidade: útil, porque é o mesmo campo pelo qual o painel já filtrava
// tudo, mas ele varre um conjunto que corre contra relatos chegando ao mesmo
// tempo. Duas versões desta ferramenta tentaram fazer da varredura a garantia,
// e as duas vazaram na fronteira (check de 18/08/2026, 5 execuções em 5).
//
// O QUE GARANTE O CONGELAMENTO É A DATA, NÃO A IDENTIDADE. `Company.claimedAt`
// marca a transferência; a partir dele, todo relato anterior fica fora do
// alcance de qualquer vínculo criado depois. A primeira versão desta ferramenta
// bloqueava só o `Admin.id` que recebia a conta, e o check de 18/08/2026 mostrou
// o furo em dois cliques: o titular é ADMIN, cria um segundo usuário em
// /admin/usuarios (que só é bloqueado se o relato CITAR o nome dele) e lê tudo
// por lá — ou se exclui, recadastra o próprio e-mail e volta com id novo, fora
// de qualquer blocklist. Identidade é fabricável por quem tem o painel; data de
// relato não é.
//
// O bloqueio em si continua sendo gravado em Report.screeningBlockedIds, que é
// por onde o painel já filtra listagem, dashboard, detalhe, anexos, actions do
// caso e relatório: assim nenhuma superfície de leitura precisou mudar.

import crypto from "crypto";
import { prisma } from "../db";
import { hashSecret } from "../auth/hash";

export type ResultadoTransferencia = {
  adminId: string;
  relatosCongelados: number;
  acessosRevogados: string[]; // e-mails, para a trilha
};

// UM statement para o lote inteiro, atômico no banco — sem ler-modificar-gravar
// no cliente.
//
// A versão anterior fazia findMany + update por relato, e isso é um
// read-modify-write sobre um campo que TEM OUTRO DONO: a triagem de conflito de
// interesse escreve na mesma coluna quando chega mensagem do denunciante
// (src/lib/caso/reports.ts). Enquanto tudo rodava dentro de uma transação, o
// isolamento escondia a corrida; ao tirar a varredura da transação — necessário,
// porque ela travava o canal do denunciante — a corrida virou perda real: em 25
// de 25 execuções o bloqueio da triagem se perdia e o avaliador ACUSADO abria a
// própria denúncia em texto claro (check de 19/08/2026).
//
// A cláusula 4.4 tem plano B (os marcos e a regra de leitura); a triagem NÃO
// tem — `isBlockedForAdmin` é a única trava dela. Por isso a escrita precisa ser
// atômica no banco, e não apenas ordenada no tempo.
//
// json_insert com '$[#]' acrescenta ao array sem reescrevê-lo; o NOT EXISTS
// sobre json_each mantém a idempotência. Amarra este trecho ao SQLite, que é o
// banco do produto (provider sqlite, sem @@map: os nomes crus valem).
async function congelarRelatosAte(
  companyId: string,
  ateInclusive: Date,
  adminId: string,
): Promise<number> {
  return prisma.$executeRaw`
    UPDATE Report
       SET screeningBlockedIds = json_insert(
             COALESCE(screeningBlockedIds, '[]'), '$[#]', ${adminId}
           )
     WHERE companyId = ${companyId}
       AND createdAt <= ${ateInclusive}
       AND NOT EXISTS (
         SELECT 1
           FROM json_each(COALESCE(Report.screeningBlockedIds, '[]'))
          WHERE value = ${adminId}
       )`;
}

// Marca a conta como reivindicada AGORA e congela, para `adminId`, tudo o que a
// transação enxerga. Usada quando o acesso do representante já existe (conta
// transferida antes desta ferramenta, ou pessoa que já estava na conta).
//
// Gravar o marco aqui é obrigatório: sem ele, este caminho congelaria o titular
// e deixaria `claimedAt` nulo — e aí o hook de criação de usuário voltaria a ser
// no-op, devolvendo o bypass inteiro (o titular cria um segundo login e lê tudo).
// O check de 18/08/2026 provou isso com o painel real.
//
// Reivindicação repetida é monotonicamente mais restritiva PARA A VARREDURA (o
// marco novo é sempre posterior) e, para a regra de leitura, quem já foi
// congelado carrega o próprio `Admin.frozenUntil` — que não depende de
// comparação com o marco da empresa e por isso não se solta quando ele avança.
export async function marcarReivindicacaoECongelar(
  companyId: string,
  adminId: string,
): Promise<number> {
  // TRANSAÇÃO CURTA: só os marcos. A varredura roda depois, FORA dela.
  //
  // O motivo é a invariante mais forte do produto: o canal do denunciante nunca
  // é bloqueado. A varredura faz um UPDATE por relato e, numa conta grande,
  // segura o lock de escrita do SQLite por centenas de milissegundos — tempo em
  // que uma denúncia chegando fica esperando, e o timeout padrão do Prisma (5s)
  // pode até derrubar a operação inteira. Foi o CI que mostrou isso: o teste de
  // concorrência estourou o timeout no runner (19/08/2026).
  //
  // Tirar a varredura da transação não enfraquece a garantia, porque a garantia
  // é a regra de LEITURA (src/lib/caso/acesso.ts), que depende só dos marcos
  // gravados aqui. A lista em screeningBlockedIds é defesa em profundidade: se
  // a varredura falhar no meio, nada vaza.
  const marco = await prisma.$transaction(async (tx) => {
    const marco = new Date();
    await tx.company.update({
      where: { id: companyId },
      data: { claimedAt: marco },
    });
    // O vínculo alvo é ANTERIOR ao marco (ele já existia), então a regra de
    // leitura da empresa não o alcançaria: o congelamento dele vai no próprio
    // vínculo. É a diferença entre este caminho e a transferência, onde o
    // titular nasce depois do marco.
    // updateMany, e com companyId no where: não falha se o alvo não existir
    // (o marco da empresa já foi gravado, que é o que importa) e não deixa
    // congelar vínculo de outra conta por id trocado.
    await tx.admin.updateMany({
      where: { id: adminId, companyId },
      data: { frozenUntil: marco },
    });
    return marco;
  });

  return congelarRelatosAte(companyId, marco, adminId);
}

// Congela, para um vínculo RECÉM-CRIADO, tudo o que existia antes da conta ser
// reivindicada. É o que fecha o bypass: chamada em toda criação de usuário do
// painel (src/app/admin/usuarios/actions.ts), inclusive quando quem cria é o
// próprio titular que recebeu a conta. Sem reivindicação registrada, no-op.
export async function congelarRelatosAnterioresAoMarco(
  companyId: string,
  adminId: string,
): Promise<number> {
  return congelarAnterioresAoMarco(companyId, adminId);
}

// Mesma regra, com o cliente que quem chama passar. Já foi usada dentro da
// transação da criação do vínculo, quando o congelamento ERA a garantia e a
// atomicidade importava; hoje a garantia é a regra de leitura (o vínculo novo
// nasce com criadoEm > marco e por isso não alcança o passado), então a
// varredura roda fora — pelo mesmo motivo das outras duas: ela faz um UPDATE
// por relato e não pode segurar o lock de escrita enquanto uma denúncia entra.
export async function congelarAnterioresAoMarco(
  companyId: string,
  adminId: string,
): Promise<number> {
  const empresa = await prisma.company.findUnique({
    where: { id: companyId },
    select: { claimedAt: true },
  });
  if (!empresa?.claimedAt) return 0;
  return congelarRelatosAte(companyId, empresa.claimedAt, adminId);
}

// Transfere a conta ao representante legal comprovado. Tudo numa transação: o
// vínculo, o marco da reivindicação, o congelamento do que já existe e — se
// `revogarAtuais` — a remoção dos acessos anteriores (sessões e tokens somem
// por cascata; notas, mensagens e trilha guardam nome e tipo do autor, não a
// chave estrangeira, e sobrevivem).
//
// A transação importa por dois motivos: a ordem (marco e congelamento antes de
// o acesso ser utilizável) e a falha parcial — sem ela, um processo que caísse
// no meio deixaria um ADMIN com acesso ao que ainda não tinha sido congelado.
export async function transferirTitularidade(params: {
  companyId: string;
  nome: string;
  email: string;
  revogarAtuais: boolean;
}): Promise<ResultadoTransferencia> {
  const { companyId, nome, email, revogarAtuais } = params;

  // Credencial unificada por e-mail: se a pessoa já atende outra empresa, o
  // hash atual dela passa a valer aqui também (mesma regra de /admin/usuarios).
  // É também o ramo em que ela JÁ SABE a senha — outro motivo para o marco e o
  // congelamento estarem na mesma transação que o create.
  const vinculoExistente = await prisma.admin.findFirst({
    where: { email },
    orderBy: { createdAt: "desc" },
    select: { passwordHash: true },
  });
  const passwordHash =
    vinculoExistente?.passwordHash ??
    (await hashSecret(crypto.randomBytes(32).toString("hex")));

  const resultado = await prisma.$transaction(async (tx) => {
    // UM instante, usado nos três lugares: frozenUntil do vínculo, claimedAt da
    // empresa e o filtro da varredura. Com dois `new Date()` diferentes,
    // frozenUntil ficava ANTES de claimedAt e a janela entre eles caía só na
    // varredura — o mecanismo que este módulo declara não confiável.
    const marco = new Date();
    const novo = await tx.admin.create({
      data: {
        companyId,
        email,
        name: nome,
        role: "ADMIN",
        passwordHash,
        // Carimbo NO PRÓPRIO VÍNCULO, e não só na empresa. Sem ele, uma
        // segunda reivindicação (disputa, operador refazendo, e-mail digitado
        // errado) faz `claimedAt` avançar, o `criadoEm` deste titular passa a
        // ser MENOR que o novo marco, a regra da empresa deixa de alcançá-lo e
        // ele volta a ler todo o passado — em texto claro, sem sinal na tela
        // (check de 18/08/2026). Como é incondicional, também dispensa a
        // comparação entre o relógio do processo e o carimbo do motor.
        frozenUntil: marco,
      },
      select: { id: true },
    });

    await tx.company.update({
      where: { id: companyId },
      data: { claimedAt: marco },
    });

    let acessosRevogados: string[] = [];
    if (revogarAtuais) {
      const antigos = await tx.admin.findMany({
        where: { companyId, id: { not: novo.id } },
        select: { id: true, email: true },
      });
      acessosRevogados = antigos.map((a) => a.email);
      if (antigos.length > 0) {
        await tx.admin.deleteMany({
          where: { id: { in: antigos.map((a) => a.id) } },
        });
      }
    }

    return { adminId: novo.id, marco, acessosRevogados };
  });

  // FORA da transação: a varredura é defesa em profundidade e faz um UPDATE por
  // relato — dentro dela, seguraria o lock de escrita enquanto uma denúncia
  // tenta entrar. O canal do denunciante não pode esperar por operação
  // administrativa; e a garantia não depende disto, e sim dos marcos gravados
  // acima (ver o cabeçalho do módulo).
  const relatosCongelados = await congelarRelatosAte(
    companyId,
    resultado.marco,
    resultado.adminId,
  );

  return {
    adminId: resultado.adminId,
    relatosCongelados,
    acessosRevogados: resultado.acessosRevogados,
  };
}

// Cria um vínculo do painel já respeitando a reivindicação: o congelamento do
// que é anterior ao marco acontece na MESMA transação da criação. É o
// chokepoint que /admin/usuarios usa — e o motivo de ele existir é que criar e
// congelar em transações separadas deixa, na falha do segundo passo, um ADMIN
// permanentemente descongelado que a retentativa não conserta (o guard de
// e-mail duplicado recusa recriar).
export async function criarVinculoRespeitandoReivindicacao(dados: {
  companyId: string;
  email: string;
  nome: string;
  role: string;
  sector: string | null;
  passwordHash: string;
}): Promise<{ adminId: string; congelados: number }> {
  // frozenUntil TAMBÉM aqui, e não só nos dois caminhos do backoffice. Sem ele,
  // numa segunda reivindicação o `criadoEm` deste vínculo passa a ser menor que
  // o novo claimedAt, marcoDoAvaliador devolve null e a regra de leitura desliga
  // inteira para quem foi criado pelo painel — deixando a lista de bloqueados
  // como única trava da própria 4.4 (check de 19/08/2026).
  const empresaDoVinculo = await prisma.company.findUnique({
    where: { id: dados.companyId },
    select: { claimedAt: true },
  });
  const criado = await prisma.admin.create({
    data: {
      companyId: dados.companyId,
      email: dados.email,
      name: dados.nome,
      role: dados.role,
      sector: dados.sector,
      passwordHash: dados.passwordHash,
      frozenUntil: empresaDoVinculo?.claimedAt ?? null,
    },
    select: { id: true },
  });

  // Fora de transação, como nas outras duas operações. Não há janela: o vínculo
  // acabou de nascer, ninguém tem sessão com ele, e a regra de leitura já o
  // bloqueia pelo `criadoEm` antes mesmo desta varredura terminar.
  const congelados = await congelarAnterioresAoMarco(
    dados.companyId,
    criado.id,
  );
  return { adminId: criado.id, congelados };
}

// Escopo da re-triagem de conflito ao cadastrar avaliador: numa conta
// reivindicada, ela NÃO varre o que é anterior ao marco. Aqueles relatos já
// estão fora do alcance de qualquer vínculo novo, e a varredura decifra o
// conteúdo e publica "N caso(s) existente(s)" na trilha — o que transformava o
// cadastro de usuário em consulta ao corpo congelado, respondida em números
// (check de 19/08/2026).
//
// Devolve o pedaço do `where` do Prisma; função pura para ter teste próprio.
export function escopoDaRetriagem(claimedAt: Date | null | undefined): {
  createdAt?: { gt: Date };
} {
  return claimedAt ? { createdAt: { gt: claimedAt } } : {};
}

// A versão que o painel usa: consulta o marco da empresa e devolve o escopo
// pronto. Existe para o teste medir o EFEITO — com a versão que recebe a data
// por parâmetro, trocar o argumento por `null` no call-site reabria o oráculo
// e a suíte continuava verde (check de 19/08/2026).
export async function escopoDaRetriagemDaEmpresa(companyId: string): Promise<{
  createdAt?: { gt: Date };
}> {
  const empresa = await prisma.company.findUnique({
    where: { id: companyId },
    select: { claimedAt: true },
  });
  return escopoDaRetriagem(empresa?.claimedAt);
}
