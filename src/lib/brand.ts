// Marca do produto: FarolSeguro (domínio farolseguro.com.br). Troque aqui para
// renomear em toda a interface (nav, rodapé, títulos, e-mails de contato). Um único ponto.
export const BRAND = {
  name: "FarolSeguro",
  domain: "farolseguro.com.br",
  // Frase de efeito curta usada no hero e em metadados.
  tagline: "Canal de denúncias sem projeto de implantação, pronto assim que você contrata.",
  // Descrição de uma linha para o rodapé/legenda.
  descriptor: "Canal de denúncias para pequenas e médias empresas.",
  // E-mail de contato comercial (placeholder — troque pelo real).
  contactEmail: "contato@farolseguro.com.br",
} as const;

// Marco legal com data — a fiscalização da NR-1 (riscos psicossociais) passou a
// valer nesta data. Centralizado para uso na landing.
export const NR1_ENFORCEMENT_DATE = new Date("2026-05-26T00:00:00-03:00");

// Mapeia um status de denúncia para a classe visual do badge (só apresentação).
export function statusBadgeClass(status: string): string {
  const map: Record<string, string> = {
    RECEBIDA: "badge-recebida",
    EM_ANALISE: "badge-analise",
    EM_INVESTIGACAO: "badge-investigacao",
    CONCLUIDA: "badge-concluida",
    ARQUIVADA: "badge-arquivada",
  };
  return map[status] ?? "";
}
