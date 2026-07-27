// Triagem de conflito de interesse: uma denúncia que menciona o NOME ou o
// SETOR de um avaliador não pode ser vista por ele — o investigado não pode
// ter acesso ao próprio caso. A checagem roda ANTES de o caso aparecer para
// a equipe (na criação do relato) e de novo quando um avaliador novo entra.
//
// Deliberadamente SEM IA: correspondência determinística e local (normaliza
// acentos/maiúsculas e compara por palavra inteira). Enviar o conteúdo do
// relato a um LLM externo quebraria a promessa de privacidade do produto.
// O critério é conservador: na dúvida (ex.: primeiro nome comum), bloqueia —
// falso positivo apenas restringe um avaliador; falso negativo expõe o caso.

export type ScreenableMember = {
  id: string;
  name: string;
  sector: string | null;
};

// Conectivos que não identificam ninguém sozinhos.
const STOPWORDS = new Set(["da", "de", "do", "das", "dos", "e", "d"]);

function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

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

// O texto menciona o membro? Comparação por palavra inteira sobre o texto
// normalizado (acentos e caixa ignorados).
export function textMentionsMember(
  texts: Array<string | null | undefined>,
  member: ScreenableMember,
): boolean {
  const hay = normalize(texts.filter(Boolean).join("\n"));
  if (!hay.trim()) return false;
  return memberTerms(member).some((term) =>
    new RegExp(
      `(^|[^\\p{L}\\p{N}])${escapeRegExp(term)}($|[^\\p{L}\\p{N}])`,
      "u",
    ).test(hay),
  );
}

// IDs dos membros impedidos de ver um relato com estes textos.
export function screenMembers(
  texts: Array<string | null | undefined>,
  members: ScreenableMember[],
): string[] {
  return members.filter((m) => textMentionsMember(texts, m)).map((m) => m.id);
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
