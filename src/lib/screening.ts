// Triagem de conflito de interesse: uma denúncia que menciona o NOME ou o
// SETOR de um avaliador não pode ser vista por ele — o investigado não pode
// ter acesso ao próprio caso. A checagem roda ANTES de o caso aparecer para a
// equipe (na criação do relato), quando o denunciante manda mensagem nova no
// acompanhamento e de novo quando um avaliador novo entra.
//
// A arquitetura tem DUAS camadas:
//
// 1) Termos (este arquivo): correspondência determinística e local (normaliza
//    acentos/maiúsculas e compara por palavra inteira). O critério é
//    conservador: na dúvida (ex.: primeiro nome comum), bloqueia — falso
//    positivo apenas restringe um avaliador; falso negativo expõe o caso.
//    Esta camada roda síncrona e SÓ ADICIONA bloqueios.
//
// 2) Refino por IA LOCAL (src/lib/ai-triage.ts, opcional): depois que o
//    bloqueio já está gravado, um modelo rodando via Ollama na própria
//    máquina reavalia cada bloqueio e SÓ O REMOVE quando responde "não" com
//    clareza — "sim", "incerto" ou qualquer falha mantém o estado conservador
//    desta camada (fail-conservative).
//
// Privacidade: o conteúdo do relato NUNCA vai a um LLM externo — a camada 2 é
// HTTP para o Ollama em localhost, nada sai do servidor. Sem a env
// OLLAMA_TRIAGE_MODEL, só a camada 1 existe.

// normalize/escapeRegExp moraram para src/lib/ai-triage-core.ts (núcleo puro
// carregável por Node no benchmark) — a camada 1 e a extração de snippets da
// camada 2 continuam usando EXATAMENTE a mesma normalização, agora definida
// num lugar só. Reexportados aqui para os consumidores existentes.
import { normalize, escapeRegExp } from "./ai-triage-core";
export { normalize, escapeRegExp };

export type ScreenableMember = {
  id: string;
  name: string;
  sector: string | null;
};

// Conectivos que não identificam ninguém sozinhos.
const STOPWORDS = new Set(["da", "de", "do", "das", "dos", "e", "d"]);

// Termos que denunciam o membro: nome completo + cada nome próprio (>= 3
// letras), setor completo + cada palavra do setor (>= 2 letras, ex.: "TI").
function memberTerms(member: ScreenableMember): string[] {
  const out = new Set<string>();
  const name = normalize(member.name).trim();
  if (name) {
    out.add(name);
    for (const tok of name.split(/\s+/)) {
      if (tok.length >= 3 && !STOPWORDS.has(tok)) out.add(tok);
    }
  }
  if (member.sector) {
    const sector = normalize(member.sector).trim();
    if (sector) {
      out.add(sector);
      for (const tok of sector.split(/\s+/)) {
        if (tok.length >= 2 && !STOPWORDS.has(tok)) out.add(tok);
      }
    }
  }
  return [...out];
}

// Quais termos do membro aparecem no texto? Comparação por palavra inteira
// sobre o texto normalizado (acentos e caixa ignorados). A lista de termos
// casados alimenta o prompt do refino por IA e a explicabilidade
// (Report.screeningInfoEnc) — por isso não devolvemos só um booleano.
export function memberMatchedTerms(
  texts: Array<string | null | undefined>,
  member: ScreenableMember,
): string[] {
  const hay = normalize(texts.filter(Boolean).join("\n"));
  if (!hay.trim()) return [];
  return memberTerms(member).filter((term) =>
    new RegExp(
      `(^|[^\\p{L}\\p{N}])${escapeRegExp(term)}($|[^\\p{L}\\p{N}])`,
      "u",
    ).test(hay),
  );
}

// O texto cita o PRIMEIRO NOME do membro? Usado pela sugestão de restrição
// manual quando um AVALIADOR escreve mensagem/nota citando um colega — caso
// que a triagem automática nunca varre (ela só olha textos do denunciante).
// Mesma normalização e comparação por palavra inteira da triagem; primeiro
// nome com < 3 letras ou stopword não identifica ninguém e é ignorado.
export function textMentionsFirstName(
  texts: Array<string | null | undefined>,
  member: { name: string },
): boolean {
  const first = normalize(member.name).trim().split(/\s+/)[0] ?? "";
  if (first.length < 3 || STOPWORDS.has(first)) return false;
  const hay = normalize(texts.filter(Boolean).join("\n"));
  if (!hay.trim()) return false;
  return new RegExp(
    `(^|[^\\p{L}\\p{N}])${escapeRegExp(first)}($|[^\\p{L}\\p{N}])`,
    "u",
  ).test(hay);
}

// O texto menciona o membro?
export function textMentionsMember(
  texts: Array<string | null | undefined>,
  member: ScreenableMember,
): boolean {
  return memberMatchedTerms(texts, member).length > 0;
}

export type ScreenedMember = {
  member: ScreenableMember;
  terms: string[]; // termos que casaram (para IA e explicabilidade)
};

// Membros mencionados nestes textos, com os termos que os denunciaram.
export function screenMembersDetailed(
  texts: Array<string | null | undefined>,
  members: ScreenableMember[],
): ScreenedMember[] {
  return members
    .map((m) => ({ member: m, terms: memberMatchedTerms(texts, m) }))
    .filter((s) => s.terms.length > 0);
}

// IDs dos membros impedidos de ver um relato com estes textos.
export function screenMembers(
  texts: Array<string | null | undefined>,
  members: ScreenableMember[],
): string[] {
  return screenMembersDetailed(texts, members).map((s) => s.member.id);
}

export function parseBlockedIds(json: string | null | undefined): string[] {
  if (!json) return [];
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function isBlockedForAdmin(
  json: string | null | undefined,
  adminId: string,
): boolean {
  return parseBlockedIds(json).includes(adminId);
}
