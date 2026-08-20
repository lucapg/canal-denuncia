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
//
// NÃO "otimize" com um SELECT prévio para pular ids já presentes: o id visto
// no SELECT pode ser removido pelo refino antes do nosso UPDATE, e o pulo
// perderia exatamente a inserção que fecharia a janela — é a corrida que este
// módulo existe para eliminar. O custo de 1 lock por id já-presente é aceito
// e conhecido (achado 3.8 do check de 20/08/2026).
//
// O WHERE exige que a coluna seja um ARRAY: sobre JSON válido de outro tipo
// ({...}, 42), json_insert com '$[#]' devolve o valor INALTERADO e ainda
// contaria 1 linha afetada — o retorno diria "inseri" sem inserir, o chamador
// gravaria trilha e evento de um bloqueio que não existe, e isBlockedForAdmin
// seguiria false (check de 20/08/2026, achado 3.3). Coluna que não é array é
// corrupção externa: nenhum escritor do produto grava isso — por isso vira
// erro RUIDOSO, não silêncio (a leitura, parseBlockedIds, trata lixo como
// lista vazia, ou seja, ACESSO ABERTO; a última coisa que a escrita pode
// fazer é fingir que bloqueou). JSON malformado lança no próprio statement
// ("malformed JSON", do json_type/json_each).
export async function bloquearAvaliadores(
  reportId: string,
  adminIds: string[],
): Promise<string[]> {
  const inseridos: string[] = [];
  let colunaConferida = false;
  for (const adminId of adminIds) {
    const n = await prisma.$executeRaw`
      UPDATE Report
         SET screeningBlockedIds = json_insert(
               COALESCE(screeningBlockedIds, '[]'), '$[#]', ${adminId}
             )
       WHERE id = ${reportId}
         AND json_type(COALESCE(screeningBlockedIds, '[]')) = 'array'
         AND NOT EXISTS (
           SELECT 1
             FROM json_each(COALESCE(Report.screeningBlockedIds, '[]'))
            WHERE value = ${adminId}
         )`;
    if (n === 1) {
      inseridos.push(adminId);
      continue;
    }
    // 0 linhas tem três causas: id já na lista (fluxo normal), relato
    // inexistente (fluxo normal) ou coluna que não é array (corrupção — o
    // caso que NÃO pode passar em silêncio). Uma conferência por chamada
    // basta: a doença é da coluna, não do id.
    if (!colunaConferida) {
      colunaConferida = true;
      const linhas = await prisma.$queryRaw<{ t: string }[]>`
        SELECT json_type(COALESCE(screeningBlockedIds, '[]')) AS t
          FROM Report
         WHERE id = ${reportId}`;
      const tipo = linhas[0]?.t;
      if (tipo !== undefined && tipo !== "array") {
        throw new Error(
          `screeningBlockedIds do relato ${reportId} não é um array JSON (${tipo}) — bloqueio NÃO gravado; a coluna precisa de reparo manual.`,
        );
      }
    }
  }
  return inseridos;
}

// Remove um id preservando os demais: a lista nova é reconstruída DENTRO do
// statement (json_group_array sobre json_each, correlacionado com a própria
// linha em atualização), então um bloqueio de OUTRO id acrescentado enquanto
// o refino pensava não é regravado para fora. Para o MESMO id a primitiva não
// distingue origem — a política "restrição manual não se desfaz" mora na
// guarda dupla do chamador (src/lib/caso/ai-triage.ts), porque a origem vive
// em campo criptografado que o banco não lê. Devolve false quando o id já não
// estava na lista (ou o relato não existe) — nada foi liberado agora.
//
// O json_type no WHERE protege coluna corrompida: sem ele, um OBJETO que
// contenha o id como valor casaria no EXISTS e o json_group_array o
// transformaria num array dos demais valores — remoção viraria reescrita de
// lixo em formato válido. Coluna doente aqui é no-op (false), não erro: o
// fluxo de remoção não tem nada a "deixar de gravar".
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
       AND json_type(COALESCE(screeningBlockedIds, '[]')) = 'array'
       AND EXISTS (
         SELECT 1
           FROM json_each(COALESCE(Report.screeningBlockedIds, '[]'))
          WHERE value = ${adminId}
       )`;
  return n === 1;
}
