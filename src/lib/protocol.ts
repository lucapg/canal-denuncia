import crypto from "crypto";

// Alfabeto sem caracteres ambiguos (0/O, 1/I) para leitura humana. 32
// símbolos = 5 bits por caractere. Exportado para o código de verificação do
// relatório à fiscalização (src/lib/relatorio-fiscalizacao/codigo.ts).
export const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// n caracteres aleatórios do alfabeto (CSPRNG). 256 % 32 == 0: o módulo não
// introduz viés.
export function randomChars(n: number): string {
  const bytes = crypto.randomBytes(n);
  let out = "";
  for (let i = 0; i < n; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

// Protocolo no formato XXXX-XXXX-XXXX.
export function generateProtocol(): string {
  return `${randomChars(4)}-${randomChars(4)}-${randomChars(4)}`;
}

// Lista própria de 256 palavras pt-BR para a senha de acompanhamento:
// curtas (4–6 letras), sem acento na grafia oficial (fáceis de anotar e
// digitar) e emocionalmente neutras — nada de termos sensíveis ou negativos,
// o contexto de quem anota é delicado. Exatamente 256 entradas (2^8): cada
// byte aleatório indexa uma palavra sem viés (validado em tempo de carga).
const WORDS = [
  "areia", "brisa", "chuva", "campo", "costa", "duna", "fonte", "folha",
  "galho", "grama", "ilha", "lago", "lagoa", "mata", "monte", "morro",
  "neve", "nuvem", "onda", "pedra", "praia", "rocha", "serra", "terra",
  "trilha", "vale", "vento", "bosque", "selva", "riacho", "bruma", "geada",
  "aurora", "poente", "outono", "gelo", "calor", "capim", "relva", "musgo",
  "hera", "vinha", "cacho", "seixo", "argila", "barro", "raiz", "tronco",
  "broto", "muda", "fruto", "favo", "cera", "cedro", "pinho", "bambu",
  "tulipa", "jasmim", "flor", "rosa", "verde", "astro", "luar", "cometa",
  "noite", "tarde", "tempo", "hora", "solar", "lunar", "arara", "atum",
  "bicho", "cavalo", "coelho", "coruja", "foca", "grilo", "lebre", "lontra",
  "pato", "peixe", "pomba", "potro", "tatu", "tigre", "touro", "urso",
  "zebra", "baleia", "tucano", "pardal", "siri", "lula", "polvo", "concha",
  "coral", "sereia", "ovelha", "pena", "ninho", "amora", "banana", "caju",
  "cacau", "figo", "fruta", "goiaba", "manga", "milho", "pera", "pinha",
  "trigo", "arroz", "aveia", "canela", "cravo", "doce", "bolo", "broa",
  "queijo", "leite", "suco", "mate", "polpa", "casca", "caldo", "sopa",
  "salsa", "louro", "erva", "soja", "massa", "pipoca", "cocada", "beiju",
  "melado", "banco", "barco", "vela", "remo", "leme", "proa", "popa",
  "farol", "porto", "cais", "ponte", "torre", "muro", "casa", "teto",
  "porta", "chave", "janela", "sino", "arco", "mesa", "rede", "cesto",
  "jarra", "copo", "prato", "panela", "colher", "garfo", "funil", "balde",
  "corda", "livro", "papel", "caneta", "tinta", "letra", "mapa", "globo",
  "disco", "flauta", "viola", "tambor", "samba", "ritmo", "coro", "banda",
  "piano", "harpa", "lira", "baixo", "bumbo", "hino", "naipe", "xadrez",
  "trunfo", "pipa", "peteca", "circo", "palco", "teatro", "museu", "jardim",
  "horta", "roda", "trem", "navio", "canoa", "bote", "rota", "rumo",
  "norte", "oeste", "leste", "atalho", "vereda", "espuma", "mastro", "pesca",
  "boia", "golfo", "canal", "delta", "recife", "atol", "balsa", "bonde",
  "lancha", "selo", "carta", "postal", "recado", "mural", "cartaz", "lousa",
  "pires", "ducha", "pente", "escova", "antena", "sinal", "novelo", "agulha",
  "linha", "dedal", "tear", "moeda", "cofre", "bolsa", "cone", "cubo",
  "viga", "trave", "portal", "sala", "sacada", "escada", "degrau", "piso",
] as const;

if ((WORDS.length as number) !== 256) {
  throw new Error("WORDS deve ter exatamente 256 palavras (2^8).");
}

// Senha de acompanhamento: passphrase fácil de anotar e digitar —
// 3 palavras curtas em português + 2 dígitos (ex.: "brisa-farol-porto-42").
//
// Entropia: 3 × log2(256) + log2(100) = 24 + 6,64 ≈ 30,6 bits só na senha.
// O acesso ao acompanhamento exige protocolo E senha juntos: o protocolo tem
// 12 caracteres de alfabeto 32 (60 bits), então o par soma ≈ 90 bits —
// muito acima do alvo de ~40 bits para o conjunto. Mesmo que um atacante
// conheça um protocolo válido, o rate limit do acompanhamento
// (15 tentativas/min por canal — src/app/c/[slug]/acompanhar/actions.ts)
// torna a busca online inviável (≈ 2^29,6 tentativas em média ≈ séculos);
// offline, a senha só existe como hash argon2 (src/lib/hash.ts).
export function generateAccessPassword(): string {
  const idx = crypto.randomBytes(3); // 1 byte = 1 índice, sem módulo/viés
  const digits = crypto.randomInt(100).toString().padStart(2, "0");
  return `${WORDS[idx[0]]}-${WORDS[idx[1]]}-${WORDS[idx[2]]}-${digits}`;
}

export function normalizeProtocol(input: string): string {
  return input.trim().toUpperCase();
}
