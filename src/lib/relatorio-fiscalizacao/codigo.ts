// Código público de verificação: FS-XXXXX-XXXXX-XXXXX-XXXXX — 20 caracteres
// do alfabeto sem ambiguidade de src/lib/protocol.ts (32 símbolos → 100
// bits), gerados por CSPRNG. Não enumerável: a rota /verificar pode ser
// pública sem anti-bot (só leitura + rate limit por origem).
import { ALPHABET, randomChars } from "@/lib/protocol";

const TAMANHO = 20;
const PREFIXO = "FS";
const REGEX_CORPO = new RegExp(`^[${ALPHABET}]{${TAMANHO}}$`);
export const REGEX_CODIGO = new RegExp(
  `^${PREFIXO}-[${ALPHABET}]{5}-[${ALPHABET}]{5}-[${ALPHABET}]{5}-[${ALPHABET}]{5}$`,
);

function formatar(corpo: string): string {
  return `${PREFIXO}-${corpo.slice(0, 5)}-${corpo.slice(5, 10)}-${corpo.slice(10, 15)}-${corpo.slice(15, 20)}`;
}

export function gerarCodigo(): string {
  return formatar(randomChars(TAMANHO));
}

// Aceita o que um humano digita: maiúsculas/minúsculas, com ou sem hífens,
// espaços, com ou sem o prefixo "FS". Devolve o código canônico
// ("FS-…") ou null se não for um código bem formado. Também troca 0→O e 1→I
// (o alfabeto não os contém; são erros de leitura comuns).
export function normalizarCodigo(input: string): string | null {
  if (typeof input !== "string") return null;
  let s = input.toUpperCase().replace(/[\s\-_.]/g, "");
  if (s.startsWith(PREFIXO)) s = s.slice(PREFIXO.length);
  s = s.replace(/0/g, "O").replace(/1/g, "I");
  if (!REGEX_CORPO.test(s)) return null;
  return formatar(s);
}

export function codigoValido(codigo: string): boolean {
  return REGEX_CODIGO.test(codigo);
}
