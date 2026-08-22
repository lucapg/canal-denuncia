// Explicabilidade da triagem de conflito: histórico de POR QUE cada avaliador
// foi bloqueado — e do que o refino por IA local decidiu — para revisão humana
// futura (ainda sem UI) e, desde 20/08/2026, insumo de SEGURANÇA: a guarda
// dupla do refino (src/lib/caso/ai-triage.ts) lê este histórico para decidir
// se mantém a trava de acesso quando há restrição manual.
//
// ONDE MORA: eventos novos são LINHAS da tabela ScreeningEvent, uma por
// evento, gravadas por INSERT e nunca reescritas — INSERTs concorrentes não
// se perdem, e foi isso que matou o read-modify-write que este módulo fazia
// sobre Report.screeningInfoEnc (a corrida apagava evento; desde que a guarda
// passou a depender do histórico, perder o evento restricao-manual custava a
// própria trava — check de 20/08/2026, 30/30 com 5 ms de latência injetada).
// O histórico anterior à tabela permanece IMUTÁVEL no campo legado
// Report.screeningInfoEnc — ninguém mais escreve nele; a leitura combina os
// dois (lerEventosDeTriagem). Sem backfill de propósito: migrar exigiria
// decifrar o histórico inteiro de todos os relatos, e isso é ferramenta de
// backoffice com o próprio check, não efeito colateral de um deploy.
//
// LER O HISTÓRICO É PRIVILÉGIO DESTE MÓDULO e da guarda do refino, e sempre
// dos DOIS lados: test/screening-historico-fonte.test.ts falha se um terceiro
// arquivo consultar a tabela ou o campo legado, e falha se lerEventosDeTriagem
// (ou temRestricaoManual) deixar de consultar um dos dois.
//
// O conteúdo continua CRIPTOGRAFADO com o mesmo AES-256-GCM: cada linha
// carrega o EVENTO INTEIRO cifrado em payloadEnc (termos e motivos revelam
// trechos do relato e suspeitas da investigação). Em claro, só as projeções
// de consulta (type, adminId) — mesmos ids que screeningBlockedIds já expõe.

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

// Uma linha ilegível não pode derrubar a leitura do histórico — mesma
// postura do parser do legado: pula e segue.
function parsePayload(enc: string): ScreeningInfoEvent | null {
  try {
    const json = decryptNullable(enc);
    if (!json) return null;
    const v = JSON.parse(json) as ScreeningInfoEvent;
    return v && typeof v === "object" && "tipo" in v ? v : null;
  } catch {
    return null;
  }
}

// Acrescenta eventos ao histórico: um INSERT por evento (createMany), via
// ORM. Nada é lido nem regravado — escritas concorrentes não se perdem, que
// é a propriedade da qual a guarda do refino depende. Mudança de
// comportamento assumida: relato inexistente antes era silêncio (findUnique
// null → return) e agora lança na FK. Todos os chamadores carregaram o
// relato instantes antes; o único que convive com sumiço tardio é o refino,
// que tem try/catch próprio e mantém os bloqueios como estão.
export async function appendScreeningEvents(
  reportId: string,
  events: ScreeningInfoEvent[],
): Promise<void> {
  if (events.length === 0) return;
  await prisma.screeningEvent.createMany({
    data: events.map((e) => ({
      reportId,
      type: e.tipo,
      adminId: e.adminId,
      payloadEnc: encrypt(JSON.stringify(e)),
      createdAt: new Date(e.em),
    })),
  });
}

// O histórico completo de um caso: o legado (Report.screeningInfoEnc, array
// cifrado de uma era em que este módulo regravava o campo) + as linhas da
// tabela, em ordem cronológica. Empate de instante mantém o legado primeiro —
// por construção ele é sempre anterior à tabela.
export async function lerEventosDeTriagem(
  reportId: string,
): Promise<ScreeningInfoEvent[]> {
  const [report, linhas] = await Promise.all([
    prisma.report.findUnique({
      where: { id: reportId },
      select: { screeningInfoEnc: true },
    }),
    prisma.screeningEvent.findMany({
      where: { reportId },
      select: { payloadEnc: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const legado = parseScreeningInfo(report?.screeningInfoEnc);
  const novos = linhas
    .map((l) => parsePayload(l.payloadEnc))
    .filter((e): e is ScreeningInfoEvent => e !== null);
  return [...legado, ...novos].sort((a, b) => a.em.localeCompare(b.em));
}
