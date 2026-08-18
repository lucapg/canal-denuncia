// Reivindicação de conta: congelamento dos relatos e transferência de
// titularidade, operados pelo BACKOFFICE (cláusula 4.4 do Termo, vigente em
// 17/09/2026; procedimento em docs/reivindicacao-de-conta.md).
//
// Por que existe: quando uma empresa reivindica uma conta aberta em seu nome
// por alguém sem poderes, o novo representante NÃO pode ver o conteúdo dos
// relatos anteriores — quem criou a conta pode ser denunciante ou denunciado
// (parecer de 18/08/2026).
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
import { parseBlockedIds } from "../caso/screening";
import { hashSecret } from "../auth/hash";
import type { Prisma as PrismaTypes } from "@prisma/client";

export type ResultadoTransferencia = {
  adminId: string;
  relatosCongelados: number;
  acessosRevogados: string[]; // e-mails, para a trilha
};

type Tx = PrismaTypes.TransactionClient;

// Bloqueia `adminId` nos relatos indicados por `where`, dentro da transação
// recebida. Ler e escrever no MESMO contexto transacional é o que evita perder
// o congelamento para uma escrita concorrente do mesmo campo JSON — a triagem
// de uma mensagem nova do denunciante escreve nele o tempo todo.
async function bloquearEm(
  tx: Tx,
  where: PrismaTypes.ReportWhereInput,
  adminId: string,
): Promise<number> {
  const relatos = await tx.report.findMany({
    where,
    select: { id: true, screeningBlockedIds: true },
  });
  let congelados = 0;
  for (const r of relatos) {
    const bloqueados = parseBlockedIds(r.screeningBlockedIds);
    if (bloqueados.includes(adminId)) continue;
    bloqueados.push(adminId);
    await tx.report.update({
      where: { id: r.id },
      data: { screeningBlockedIds: JSON.stringify(bloqueados) },
    });
    congelados++;
  }
  return congelados;
}

// Congela, para `adminId`, todos os relatos que a empresa já tem. Idempotente.
export async function congelarRelatosExistentes(
  companyId: string,
  adminId: string,
): Promise<number> {
  return prisma.$transaction((tx) => bloquearEm(tx, { companyId }, adminId));
}

// Congela, para um vínculo RECÉM-CRIADO, tudo o que existia antes da conta ser
// reivindicada. É o que fecha o bypass: chamada em toda criação de usuário do
// painel (src/app/admin/usuarios/actions.ts), inclusive quando quem cria é o
// próprio titular que recebeu a conta. Sem reivindicação registrada, no-op.
export async function congelarRelatosAnterioresAoMarco(
  companyId: string,
  adminId: string,
): Promise<number> {
  const empresa = await prisma.company.findUnique({
    where: { id: companyId },
    select: { claimedAt: true },
  });
  if (!empresa?.claimedAt) return 0;
  return prisma.$transaction((tx) =>
    bloquearEm(
      tx,
      { companyId, createdAt: { lte: empresa.claimedAt! } },
      adminId,
    ),
  );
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
  agora?: Date;
}): Promise<ResultadoTransferencia> {
  const { companyId, nome, email, revogarAtuais } = params;
  const agora = params.agora ?? new Date();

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

  return prisma.$transaction(async (tx) => {
    const novo = await tx.admin.create({
      data: { companyId, email, name: nome, role: "ADMIN", passwordHash },
      select: { id: true },
    });

    await tx.company.update({
      where: { id: companyId },
      data: { claimedAt: agora },
    });

    // `lte`, não `lt`: relato e transferência podem cair no mesmo
    // milissegundo, e nesse empate a escolha segura é congelar. Errar para o
    // lado de esconder um relato da nova gestão é reversível — o contrário,
    // não.
    const relatosCongelados = await bloquearEm(
      tx,
      { companyId, createdAt: { lte: agora } },
      novo.id,
    );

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

    return { adminId: novo.id, relatosCongelados, acessosRevogados };
  });
}
