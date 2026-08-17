import { BRAND } from "@/lib/brand";

// Casca comum dos e-mails: a saudação ("Olá, Fulano!") e a assinatura
// ("— Equipe FarolSeguro") se repetem em quase todos os templates. O HTML
// resultante é IDÊNTICO ao das versões inline anteriores — o recuo de 4 espaços
// e as quebras vêm dos template literals originais e são preservados de
// propósito (é texto que já chegou a clientes).
const RECUO = "    ";

// Escapa o mínimo para inserir texto do usuário no corpo HTML do e-mail.
export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export type Layout = {
  // Nome de quem recebe; vira "<p>Olá, {nome}!</p>" (escapado). Sem saudação
  // quando ausente (ex.: alerta interno de cadastro novo).
  saudacao?: string;
  // Miolo do e-mail, já em HTML, com o recuo de 4 espaços nas linhas seguintes.
  corpo: string;
  // Assinatura final. Padrão: "— Equipe FarolSeguro"; `null` remove.
  rodape?: string | null;
};

export function layoutEmail({ saudacao, corpo, rodape }: Layout): string {
  const assinatura =
    rodape === null ? null : (rodape ?? `<p>— Equipe ${BRAND.name}</p>`);
  const blocos = [
    saudacao === undefined ? null : `<p>Olá, ${esc(saudacao)}!</p>`,
    corpo,
    assinatura,
  ].filter((bloco): bloco is string => bloco !== null);
  return `\n${RECUO}${blocos.join(`\n${RECUO}`)}\n  `;
}

// Um e-mail pronto para o transporte: assunto + corpo HTML. O destinatário e o
// rótulo de log ficam com a API pública (index.ts).
export type EmailMontado = { subject: string; html: string };
