// Explicabilidade da triagem de conflito (Report.screeningInfoEnc): histórico
// de POR QUE cada avaliador foi bloqueado — e do que o refino por IA local
// decidiu — para revisão humana futura (ainda sem UI). Estruturado como array
// de eventos que só acumula: nada aqui é apagado ou reescrito.
//
// O campo é CRIPTOGRAFADO com o mesmo AES-256-GCM dos demais campos sensíveis:
// os termos que casaram e os motivos da IA revelam trechos do relato.

import { prisma } from "../db";
import { encrypt, decryptNullable } from "./crypto";

export type ScreeningInfoEvent =
  // Bloqueio pela triagem por termos (camada 1, determinística).
  | {
      tipo: "bloqueio";
      adminId: string;
      origem: "criacao" | "mensagem" | "novo-avaliador";
      termos: string[]; // termos do avaliador que casaram no texto varrido
      em: string; // timestamp ISO
    }
  // Resultado do refino por IA local (camada 2). Registrado mesmo quando a
  // chamada falha ("erro"): a revisão humana precisa saber que o refino rodou
  // e por que o bloqueio ficou como estava.
  | {
      tipo: "refino-ia";
      adminId: string;
      veredito: "sim" | "nao" | "incerto" | "erro";
      motivo: string;
      liberado: boolean; // true somente quando o veredito "nao" removeu o bloqueio
      em: string; // timestamp ISO
    }
  // Restrição MANUAL feita por um avaliador com acesso ao caso (inclui
  // auto-recusa). Mesmo mecanismo da triagem (screeningBlockedIds) e mesmo
  // cofre criptografado para o motivo — que pode revelar suspeitas da
  // investigação e por isso NUNCA vai em claro para a trilha de auditoria.
  // Como a triagem, só adiciona: não existe desfazer (apenas o refino por IA
  // remove bloqueios, e ele nunca reavalia restrições manuais).
  | {
      tipo: "restricao-manual";
      adminId: string; // avaliador restringido
      porAdminId: string; // quem restringiu
      porNome: string; // nome de quem restringiu na época (rastreabilidade)
      motivo: string; // motivo obrigatório informado por quem restringiu
      em: string; // timestamp ISO
    };

export function parseScreeningInfo(
  enc: string | null | undefined,
): ScreeningInfoEvent[] {
  try {
    const json = decryptNullable(enc);
    if (!json) return [];
    const v = JSON.parse(json);
    return Array.isArray(v) ? (v as ScreeningInfoEvent[]) : [];
  } catch {
    // Histórico ilegível não pode derrubar a triagem em si — recomeça vazio.
    return [];
  }
}

// Acrescenta eventos ao histórico (leitura fresca + regravação). Isto É um
// read-modify-write, e a corrida existe: duas mensagens do denunciante
// processadas juntas (ou mensagem × refino por IA) podem perder um EVENTO.
// Perde-se explicabilidade, nunca trava de acesso — a lista de bloqueios tem
// escrita atômica própria (screening-lista.ts). O conserto de verdade seria
// uma tabela de eventos com INSERT por linha: este campo é criptografado
// (AES-GCM do histórico inteiro), então não existe append atômico no banco.
export async function appendScreeningEvents(
  reportId: string,
  events: ScreeningInfoEvent[],
): Promise<void> {
  if (events.length === 0) return;
  const report = await prisma.report.findUnique({
    where: { id: reportId },
    select: { screeningInfoEnc: true },
  });
  if (!report) return;
  const history = parseScreeningInfo(report.screeningInfoEnc);
  history.push(...events);
  await prisma.report.update({
    where: { id: reportId },
    data: { screeningInfoEnc: encrypt(JSON.stringify(history)) },
  });
}
