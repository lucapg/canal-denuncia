// Restrição MANUAL de avaliador — o miolo de domínio da server action
// restrictEvaluator (src/app/admin/denuncias/[id]/actions.ts), extraído para
// ser testável sem sessão. Usa o MESMO mecanismo da triagem automática
// (Report.screeningBlockedIds), então lista, dashboard, relatório, trilha e
// acesso ao caso respeitam a restrição sem código novo. Só ADICIONA — não há
// desfazer manual; apenas o refino por IA remove bloqueios, e ele NUNCA pode
// remover este (a decisão humana prevalece).
//
// A ORDEM das escritas abaixo é parte da segurança, não estilo: o evento
// restricao-manual entra no histórico ANTES da escrita na lista, e SEMPRE —
// mesmo quando o alvo já estava bloqueado por outra origem (triagem por
// termos, congelamento da 4.4). É este evento que a guarda dupla do refino
// (src/lib/caso/ai-triage.ts) lê para não desfazer decisão humana, e o par
// fecha as intercalações possíveis: ou o refino vê o evento e recusa a
// liberação, ou a escrita da lista — posterior ao evento — reinsere o id que
// o refino tirou. Registrar a REAFIRMAÇÃO (alvo já na lista) é o que dá
// origem manual a um bloqueio que nasceu da triagem: sem esse registro, o
// refino liberaria o avaliador como se nenhum humano tivesse decidido nada.
// Janela residual conhecida: o próprio histórico é read-modify-write e pode
// perder um evento sob corrida (pendência declarada em screening-info.ts).

import { prisma } from "../db";
import { auditarComoAdmin } from "../audit";
import { parseBlockedIds } from "./screening";
import { bloquearAvaliadores } from "./screening-lista";
import { appendScreeningEvents } from "./screening-info";

export type RestricaoManual = {
  reportId: string;
  companyId: string;
  // Avaliador restringido (auto-recusa permitida: alvo == quem restringe).
  alvo: { id: string; name: string };
  // Quem restringiu — vai ao cofre criptografado e à trilha de auditoria.
  por: { id: string; name: string };
  // Obrigatório e CRIPTOGRAFADO no mesmo cofre da triagem (screeningInfoEnc):
  // o motivo pode revelar suspeitas da investigação e nunca vai em claro.
  motivo: string;
};

export type ResultadoRestricao = {
  // false = o alvo já estava na lista (reafirmação registrada, trilha não).
  inseriu: boolean;
  // true = a restrição fechou o quadro: todos os avaliadores atuais impedidos.
  standby: boolean;
};

export async function restringirAvaliador(
  r: RestricaoManual,
): Promise<ResultadoRestricao> {
  // 1º) O evento manual, SEMPRE — antes da lista (ver cabeçalho).
  await appendScreeningEvents(r.reportId, [
    {
      tipo: "restricao-manual",
      adminId: r.alvo.id,
      porAdminId: r.por.id,
      porNome: r.por.name,
      motivo: r.motivo,
      em: new Date().toISOString(),
    },
  ]);

  // 2º) A lista, pelo statement atômico: quem decide se o alvo já estava
  // restrito é o banco — o snapshot que a action carregava pode estar
  // defasado por escrita concorrente de outro dono da lista.
  const inseriu =
    (await bloquearAvaliadores(r.reportId, [r.alvo.id])).length > 0;

  // O stand-by é decidido sobre a lista FRESCA do banco (pós-escrita): a
  // triagem de uma mensagem ou outra restrição pode ter completado o quadro
  // enquanto esta operação rodava.
  const [members, relatoAtual] = await Promise.all([
    prisma.admin.findMany({
      where: { companyId: r.companyId },
      select: { id: true },
    }),
    prisma.report.findUnique({
      where: { id: r.reportId },
      select: { screeningBlockedIds: true },
    }),
  ]);
  const blockedNow = parseBlockedIds(relatoAtual?.screeningBlockedIds);
  const standby =
    members.length > 0 && members.every((m) => blockedNow.includes(m.id));

  // 3º) Trilha SÓ quando inseriu: reafirmação não gera linha nova (a
  // auditoria fala do impedimento, que já existia). Auditoria com reportId
  // preenchido: a trilha do relatório filtra por caso bloqueado, então o
  // restrito NUNCA vê este evento (nem que foi restrito, nem por quem). Se a
  // restrição esgotar os avaliadores, o caso entra no MESMO stand-by da
  // triagem (o alerta em /admin/usuarios conta bloqueios por
  // screeningBlockedIds, seja qual for a origem).
  if (inseriu) {
    await auditarComoAdmin(
      { id: r.por.id, name: r.por.name, companyId: r.companyId },
      "RESTRICAO_MANUAL",
      standby
        ? `Avaliador(a) ${r.alvo.name} restringido(a) manualmente deste caso. Todos os avaliadores atuais estão impedidos — caso em stand-by até haver avaliador sem conflito (cadastre um usuário de outro setor).`
        : `Avaliador(a) ${r.alvo.name} restringido(a) manualmente deste caso por possível conflito de interesse.`,
      r.reportId,
    );
  }

  return { inseriu, standby };
}
