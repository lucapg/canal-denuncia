// Marca do produto: FarolSeguro (domínio farolseguro.com.br). Troque aqui para
// renomear em toda a interface (nav, rodapé, títulos, e-mails de contato). Um único ponto.
export const BRAND = {
  name: "FarolSeguro",
  domain: "farolseguro.com.br",
  // Frase de efeito curta usada no hero e em metadados.
  tagline: "Canal de denúncias que a sua empresa ativa em minutos, com 30 dias grátis.",
  // Descrição de uma linha para o rodapé/legenda.
  descriptor: "Canal de denúncias para empresas de qualquer porte.",
  // E-mail de contato comercial e de suporte. Caixa real, confirmada pelo
  // Lucas em 22/08/2026 — e o ÚNICO canal de atendimento declarado no site
  // (FAQ "Como é o atendimento?": por e-mail, inclusive para marcar
  // videoconferência; sem telefone). Quem muda este endereço muda a porta
  // de entrada do produto: a FAQ, o CtaFinal, o rodapé, o Termo (cl. 4.4 e
  // 9) e as políticas leem daqui.
  contactEmail: "contato@farolseguro.com.br",
  // E-mail dedicado do Encarregado de Dados (LGPD) — canal de privacidade,
  // citado na política e no DPA. Decisão do Lucas: o encarregado é a FUNÇÃO
  // ("Encarregado de Dados — FarolSeguro"), não uma pessoa nomeada, até
  // formalizar. PENDÊNCIA OPERACIONAL: esta caixa ainda precisa ser criada
  // na hospedagem de e-mail antes do lançamento.
  privacyEmail: "lgpd@farolseguro.com.br",
  // Pessoa jurídica operadora do produto. FarolSeguro é marca da software
  // house Digital LPG (nome fantasia). Dados do cartão CNPJ de 04/08/2026:
  // Sociedade Empresária Limitada, porte ME, sede em Curitiba/PR, situação
  // ATIVA, CNAE principal 62.02-3-00.
  legalName: "Digital Logic Desenvolvimento de Software Ltda",
  legalCnpj: "68.375.028/0001-47",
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
