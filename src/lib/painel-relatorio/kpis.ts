// KPIs do relatório de conformidade do PAINEL (/admin/relatorio) — funções
// puras sobre metadados de denúncias e da trilha de auditoria. Nada aqui lê
// o banco nem descriptografa: entram protocolo, categoria, status, datas e
// contagens; saem números. Não confundir com src/lib/relatorio-fiscalizacao/
// (relatório de verificação emitido PELA PLATAFORMA — módulo isolado).

import { CATEGORIES, STATUSES, statusLabel } from "../constants";

// Metadados de uma denúncia visível a quem gera o relatório. `messages` traz
// no máximo a PRIMEIRA mensagem do admin (consulta com take: 1) — é ela que
// define o tempo de primeira resposta.
export type DenunciaDoRelatorio = {
  id: string;
  protocol: string;
  category: string;
  status: string;
  channelId: string | null;
  isAnonymous: boolean;
  createdAt: Date;
  messages: { createdAt: Date }[];
};

// Evento da trilha já filtrado pela triagem — em ORDEM CRONOLÓGICA ASCENDENTE
// (o tempo até conclusão pega o primeiro STATUS_CHANGED de cada protocolo).
export type EventoDaTrilha = {
  action: string;
  detail: string | null;
  createdAt: Date;
  report: { protocol: string } | null;
};

export type Unidade = { id: string; name: string };

export type Contagem = { label: string; value: string; count: number };

const CONCLUIDA_LABEL = statusLabel("CONCLUIDA");

// Todos os status, na ordem de STATUSES, inclusive os zerados.
export function contarPorStatus(reports: DenunciaDoRelatorio[]): Contagem[] {
  return STATUSES.map((s) => ({
    label: s.label,
    value: s.value,
    count: reports.filter((r) => r.status === s.value).length,
  }));
}

// Só as categorias com pelo menos uma denúncia, na ordem de CATEGORIES.
export function contarPorCategoria(reports: DenunciaDoRelatorio[]): Contagem[] {
  return CATEGORIES.map((c) => ({
    label: c.label,
    value: c.value,
    count: reports.filter((r) => r.category === c.value).length,
  })).filter((c) => c.count > 0);
}

// Contagem por unidade (canal). Denúncias sem channelId (anteriores ao
// backfill — não deve haver) contam na unidade principal, a mais antiga
// (primeira da lista, ordenada por createdAt asc na consulta).
export function contarPorUnidade(
  reports: DenunciaDoRelatorio[],
  channels: Unidade[],
): { id: string; label: string; count: number }[] {
  return channels.map((c, idx) => ({
    id: c.id,
    label: c.name,
    count: reports.filter(
      (r) => r.channelId === c.id || (idx === 0 && r.channelId === null),
    ).length,
  }));
}

// Percentual inteiro arredondado; sem total, 0.
export function percentual(n: number, total: number): number {
  return total > 0 ? Math.round((n / total) * 100) : 0;
}

function media(valores: number[]): number | null {
  return valores.length > 0
    ? valores.reduce((a, b) => a + b, 0) / valores.length
    : null;
}

// Tempo médio de primeira resposta (ms): Report.createdAt → primeira Message
// do ADMIN. Denúncias sem resposta ficam fora; diferenças negativas (relógio)
// também. Sem nenhuma resposta, null ("—" na tela).
export function tempoMedioPrimeiraResposta(
  reports: DenunciaDoRelatorio[],
): number | null {
  const duracoes = reports
    .filter((r) => r.messages.length > 0)
    .map((r) => r.messages[0].createdAt.getTime() - r.createdAt.getTime())
    .filter((ms) => ms >= 0);
  return media(duracoes);
}

// Tempo médio até conclusão (ms): Report.createdAt → PRIMEIRO STATUS_CHANGED
// cujo destino é "Concluída" (o detail gravado é "De → Para"; conta quando,
// sem espaços nas pontas, termina com o rótulo do status CONCLUIDA). Só
// protocolos presentes em `reports` (visíveis) entram; sem conclusão, null.
export function tempoMedioConclusao(
  reports: DenunciaDoRelatorio[],
  audits: EventoDaTrilha[],
): number | null {
  const reportCreatedAt = new Map(
    reports.map((r) => [r.protocol, r.createdAt]),
  );
  const firstConclusionAt = new Map<string, Date>();
  for (const a of audits) {
    if (
      a.action === "STATUS_CHANGED" &&
      a.report?.protocol &&
      a.detail &&
      a.detail.trim().endsWith(CONCLUIDA_LABEL) &&
      !firstConclusionAt.has(a.report.protocol)
    ) {
      firstConclusionAt.set(a.report.protocol, a.createdAt);
    }
  }
  const duracoes: number[] = [];
  for (const [protocol, concludedAt] of firstConclusionAt) {
    const created = reportCreatedAt.get(protocol);
    if (created) {
      const ms = concludedAt.getTime() - created.getTime();
      if (ms >= 0) duracoes.push(ms);
    }
  }
  return media(duracoes);
}

export type ResumoExecutivo = {
  total: number;
  anonimas: number;
  identificadas: number;
  pctAnonimas: number;
  pctIdentificadas: number;
  tempoMedioPrimeiraResposta: number | null;
  tempoMedioConclusao: number | null;
  porStatus: Contagem[];
  porCategoria: Contagem[];
  // Início do período coberto: a denúncia mais antiga (lista em ordem asc).
  inicioPeriodo: Date | null;
};

// Bloco "Resumo executivo" da página, de uma vez. `reports` em ordem
// cronológica ascendente (a primeira abre o período).
export function resumoExecutivo(
  reports: DenunciaDoRelatorio[],
  audits: EventoDaTrilha[],
): ResumoExecutivo {
  const total = reports.length;
  const anonimas = reports.filter((r) => r.isAnonymous).length;
  const identificadas = total - anonimas;
  return {
    total,
    anonimas,
    identificadas,
    pctAnonimas: percentual(anonimas, total),
    pctIdentificadas: percentual(identificadas, total),
    tempoMedioPrimeiraResposta: tempoMedioPrimeiraResposta(reports),
    tempoMedioConclusao: tempoMedioConclusao(reports, audits),
    porStatus: contarPorStatus(reports),
    porCategoria: contarPorCategoria(reports),
    inicioPeriodo: total > 0 ? reports[0].createdAt : null,
  };
}
