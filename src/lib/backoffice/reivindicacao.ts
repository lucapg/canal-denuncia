// Reivindicação de conta: congelamento dos relatos e transferência de
// titularidade, operados pelo BACKOFFICE (cláusula 4.4 do Termo, vigente em
// 17/09/2026; procedimento em docs/reivindicacao-de-conta.md).
//
// Por que existe: quando uma empresa reivindica uma conta aberta em seu nome
// por alguém sem poderes, o novo representante NÃO pode ver o conteúdo dos
// relatos anteriores — quem criou a conta pode ser denunciante ou denunciado
// (parecer de 18/08/2026). Sem estas funções, o caminho natural do operador
// (criar um usuário e entregar o painel) faz exatamente o contrário.
//
// O congelamento reusa o mecanismo da triagem de conflito
// (Report.screeningBlockedIds): o painel já filtra listagem, dashboard,
// detalhe e anexos por ele. A diferença é o critério — aqui bloqueia TODOS os
// relatos existentes, não só os que citam a pessoa.

import crypto from "crypto";
import { prisma } from "../db";
import { parseBlockedIds } from "../caso/screening";
import { hashSecret } from "../auth/hash";

export type ResultadoTransferencia = {
  adminId: string;
  relatosCongelados: number;
  acessosRevogados: string[]; // e-mails, para a trilha
};

// Bloqueia o acesso de `adminId` a todos os relatos que a empresa já tem.
// Idempotente: rodar de novo não duplica nada e devolve 0 se tudo já estava
// congelado. Só toca relatos existentes — os que chegarem depois da
// transferência são da nova gestão e não são congelados.
export async function congelarRelatosExistentes(
  companyId: string,
  adminId: string,
): Promise<number> {
  const relatos = await prisma.report.findMany({
    where: { companyId },
    select: { id: true, screeningBlockedIds: true },
  });

  let congelados = 0;
  for (const r of relatos) {
    const bloqueados = parseBlockedIds(r.screeningBlockedIds);
    if (bloqueados.includes(adminId)) continue;
    bloqueados.push(adminId);
    await prisma.report.update({
      where: { id: r.id },
      data: { screeningBlockedIds: JSON.stringify(bloqueados) },
    });
    congelados++;
  }
  return congelados;
}

// Transfere a conta ao representante legal comprovado: cria o vínculo de
// ADMIN, congela os relatos anteriores para ele e — se `revogarAtuais` —
// remove os vínculos existentes (sessões e tokens somem por cascata; a trilha
// de auditoria da empresa não é tocada, porque guarda nome e tipo do autor,
// não a chave estrangeira).
//
// A ORDEM não é negociável: congelar antes de qualquer acesso existir. Se a
// criação do vínculo desse acesso antes do congelamento, haveria uma janela em
// que o novo representante enxergaria tudo.
export async function transferirTitularidade(params: {
  companyId: string;
  nome: string;
  email: string;
  revogarAtuais: boolean;
}): Promise<ResultadoTransferencia> {
  const { companyId, nome, email, revogarAtuais } = params;

  // Credencial unificada por e-mail: se a pessoa já atende outra empresa, o
  // hash atual dela passa a valer aqui também (mesma regra de /admin/usuarios).
  const vinculoExistente = await prisma.admin.findFirst({
    where: { email },
    orderBy: { createdAt: "desc" },
    select: { passwordHash: true },
  });
  const senhaInutilizavel = crypto.randomBytes(32).toString("hex");

  const novo = await prisma.admin.create({
    data: {
      companyId,
      email,
      name: nome,
      role: "ADMIN",
      passwordHash:
        vinculoExistente?.passwordHash ?? (await hashSecret(senhaInutilizavel)),
    },
    select: { id: true },
  });

  const relatosCongelados = await congelarRelatosExistentes(companyId, novo.id);

  let acessosRevogados: string[] = [];
  if (revogarAtuais) {
    const antigos = await prisma.admin.findMany({
      where: { companyId, id: { not: novo.id } },
      select: { id: true, email: true },
    });
    acessosRevogados = antigos.map((a) => a.email);
    if (antigos.length > 0) {
      await prisma.admin.deleteMany({
        where: { id: { in: antigos.map((a) => a.id) } },
      });
    }
  }

  return { adminId: novo.id, relatosCongelados, acessosRevogados };
}
