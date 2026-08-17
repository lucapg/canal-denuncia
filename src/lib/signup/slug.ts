import crypto from "crypto";

// Alfabeto do sufixo aleatório do slug: a-z0-9 sem caracteres ambíguos
// (0/o e 1/l foram removidos) para leitura e ditado humanos.
const SLUG_SUFFIX_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

// Tamanho padrão do sufixo aleatório. Com 30 símbolos possíveis, 6 caracteres
// dão ~30^6 ≈ 7,3 × 10^8 combinações — inviável de adivinhar por tentativa.
const SLUG_SUFFIX_LENGTH = 6;

// Escolhe `n` caracteres de `alphabet` usando bytes criptográficos, rejeitando
// os valores que cairiam fora de um múltiplo do tamanho do alfabeto para não
// introduzir viés (modulo bias).
function randomFromAlphabet(alphabet: string, n: number): string {
  const max = Math.floor(256 / alphabet.length) * alphabet.length;
  let out = "";
  while (out.length < n) {
    const bytes = crypto.randomBytes(n - out.length);
    for (const b of bytes) {
      if (b < max) out += alphabet[b % alphabet.length];
      if (out.length === n) break;
    }
  }
  return out;
}

// Transforma o nome da empresa em kebab-case: remove acentos, baixa a caixa,
// troca tudo que não for a-z0-9 por hífen e colapsa hífens repetidos.
export function slugifyName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove marcas de acentuação
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

// Gera o slug público (não óbvio) de uma empresa: kebab-case do nome + sufixo
// aleatório. Ex.: "Metalúrgica Aço Forte" -> "metalurgica-aco-forte-x7k2m9".
// O sufixo evita que o link do canal seja adivinhado a partir do nome.
export function generateCompanySlug(
  name: string,
  suffixLength: number = SLUG_SUFFIX_LENGTH,
): string {
  const base = slugifyName(name) || "empresa";
  const suffix = randomFromAlphabet(SLUG_SUFFIX_ALPHABET, suffixLength);
  return `${base}-${suffix}`;
}

// Alfabetos legíveis (sem O/0, I/l/1) para a senha inicial do administrador.
const PWD_UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const PWD_LOWER = "abcdefghijkmnpqrstuvwxyz";
const PWD_DIGITS = "23456789";
const PWD_SYMBOLS = "!@#$%&*+=?";

// Gera uma senha inicial forte e legível para o primeiro admin. Garante ao
// menos um caractere de cada classe (maiúscula, minúscula, dígito e símbolo)
// e embaralha o resultado. O gestor deve trocá-la no primeiro acesso.
export function generateInitialPassword(length: number = 14): string {
  const classes = [PWD_UPPER, PWD_LOWER, PWD_DIGITS, PWD_SYMBOLS];
  const all = classes.join("");

  const chars: string[] = classes.map((c) => randomFromAlphabet(c, 1));
  while (chars.length < length) chars.push(randomFromAlphabet(all, 1));

  // Embaralhamento Fisher–Yates com bytes criptográficos.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomBytes(1)[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}
