// E-mail mascarado para exibição na UI (ex.: "l•••@digitallpg.com"): mostra
// só o primeiro caractere da parte local e o domínio inteiro — o suficiente
// para a pessoa reconhecer a caixa sem expor o endereço a quem olha a tela.
export function maskEmail(email: string): string {
  const at = email.indexOf("@");
  if (at <= 0) return "•••";
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  return `${local[0]}•••@${domain}`;
}
