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
  // de entrada do produto, e o leitor que mais importa não está na
  // interface: é o REMETENTE de todo e-mail transacional (email/brevo.ts —
  // confirmação de cadastro, senha, convite, aviso de termos) e o
  // destinatário do alerta interno de cadastro novo (email/index.ts). O
  // envio é best-effort: com um remetente não validado no Brevo, tudo isso
  // falha em silêncio, sem tela quebrada nem teste vermelho — validar o
  // remetente ANTES de trocar. Leitores visíveis em ~14 arquivos (rode
  // `grep -rn BRAND.contactEmail src/ scripts/`): FAQ, CtaFinal, rodapé,
  // Termo cl. 4.4 (a 9.2 fala em "o suporte", que é este endereço), as
  // políticas e o PDF do programa fundador. A caixa tem prazo CONTRATUAL:
  // é por ela que a contratante pede a cópia de segurança cifrada na janela
  // de 30 dias do Termo 9.3 (retencao.tsx) — perder um e-mail ali pode
  // custar o direito de exportação de quem está saindo.
  contactEmail: "contato@farolseguro.com.br",
  // E-mail dedicado do Encarregado de Dados (LGPD) — canal de privacidade.
  // Decisão do Lucas: o encarregado é a FUNÇÃO ("Encarregado de Dados —
  // FarolSeguro"), não uma pessoa nomeada, até formalizar. Caixa real,
  // confirmada pelo Lucas em 23/08/2026. Tem prazo legal: confirmação e
  // acesso ao titular em até 15 dias (LGPD art. 19, II) — o art. 18 lista os
  // direitos, e o seu §1º é a petição à ANPD — e comunicações da ANPD.
  // Leitores: rode `grep -rn BRAND.privacyEmail src/` (política, DPA,
  // retenção) — e src/app/verificar/VerificarShell.tsx, página PÚBLICA sem
  // login para onde vai quem recebeu um relatório cujo código não confere:
  // por esta caixa também chega alerta de documento possivelmente forjado.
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
