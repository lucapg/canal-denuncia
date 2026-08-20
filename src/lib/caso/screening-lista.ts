// Escrita da lista de bloqueios da triagem de conflito
// (Report.screeningBlockedIds): as duas primitivas abaixo são o ÚNICO caminho
// para gravá-la — junto com o congelamento da reivindicação
// (src/lib/backoffice/reivindicacao.ts), que mantém o próprio statement por
// operar em lote, por companyId + data. test/screening-lista-fonte.test.ts
// vigia os dois pontos.
//
// Por que um módulo só para isto: a lista tem VÁRIOS donos — triagem na
// criação do relato, mensagem do denunciante, restrição manual, re-triagem ao
// cadastrar usuário, refino por IA e o congelamento da cláusula 4.4 — e
// ler-modificar-gravar no cliente perdia escrita concorrente: duas mensagens
// citando pessoas diferentes, chegando juntas, e um dos bloqueios sumia — o
// avaliador ACUSADO abria a própria denúncia (medido em 12 de 30 execuções,
// check de 20/08/2026). `isBlockedForAdmin` é a ÚNICA trava da triagem:
// diferente da cláusula 4.4, aqui não há marco nem regra de leitura de reserva.
//
// Cada operação é UM statement atômico no banco: nenhum estado da lista vive
// no cliente, então não existe o que perder. O custo honesto é amarrar este
// trecho ao SQLite, que é o banco do produto (provider sqlite, sem @@map: os
// nomes crus de tabela e coluna valem).
//
// Este módulo importa APENAS ../db: ele entra no fecho de imports do canal do
// denunciante (src/app/c/** → caso/reports.ts), que test/anonimato-fonte.test.ts
// impede de alcançar leitores de IP e afins.

import { prisma } from "../db";

// Acrescenta cada id à lista — um statement idempotente por id (json_insert +
// NOT EXISTS sobre json_each). Devolve os ids que ESTA chamada inseriu de
// fato: 0 linhas afetadas significa que o id já estava lá (outro dono chegou
// antes) ou que o relato não existe — em ambos os casos, a inserção não foi
// nossa. Sequencial e fora de transação de propósito: cada statement é curto e
// atômico; segurar o lock de escrita do SQLite numa transação pararia o canal
// do denunciante (aprendido na reivindicação, 19/08/2026).
export async function bloquearAvaliadores(
  reportId: string,
  adminIds: string[],
): Promise<string[]> {
  const inseridos: string[] = [];
  for (const adminId of adminIds) {
    const n = await prisma.$executeRaw`
      UPDATE Report
         SET screeningBlockedIds = json_insert(
               COALESCE(screeningBlockedIds, '[]'), '$[#]', ${adminId}
             )
       WHERE id = ${reportId}
         AND NOT EXISTS (
           SELECT 1
             FROM json_each(COALESCE(Report.screeningBlockedIds, '[]'))
            WHERE value = ${adminId}
         )`;
    if (n === 1) inseridos.push(adminId);
  }
  return inseridos;
}

// Remove um id preservando os demais: a lista nova é reconstruída DENTRO do
// statement (json_group_array sobre json_each, correlacionado com a própria
// linha em atualização), então um bloqueio que outro dono acrescentou
// enquanto o refino pensava não é regravado para fora. Devolve false quando o
// id já não estava na lista (ou o relato não existe) — nada foi liberado
// agora.
export async function liberarAvaliador(
  reportId: string,
  adminId: string,
): Promise<boolean> {
  const n = await prisma.$executeRaw`
    UPDATE Report
       SET screeningBlockedIds = (
         SELECT json_group_array(je.value)
           FROM json_each(COALESCE(Report.screeningBlockedIds, '[]')) AS je
          WHERE je.value <> ${adminId}
       )
     WHERE id = ${reportId}
       AND EXISTS (
         SELECT 1
           FROM json_each(COALESCE(Report.screeningBlockedIds, '[]'))
          WHERE value = ${adminId}
       )`;
  return n === 1;
}
