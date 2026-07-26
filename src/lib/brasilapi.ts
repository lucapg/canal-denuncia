// Consulta de CNPJ na BrasilAPI (dados públicos da Receita Federal).
// Usada para autopreencher a razão social no cadastro e conferir, no submit,
// que o CNPJ existe. A consulta é best-effort: se a API estiver fora do ar
// ou limitando requisições, o cadastro NÃO pode ser bloqueado (fail-open).

import { isValidCnpj } from "./cnpj";

const BRASILAPI_CNPJ_URL = "https://brasilapi.com.br/api/cnpj/v1";
const LOOKUP_TIMEOUT_MS = 6000;

export type CnpjLookup =
  | {
      // CNPJ localizado na base da Receita.
      found: true;
      razaoSocial: string;
      nomeFantasia: string | null;
      // Ex.: "ATIVA", "BAIXADA", "SUSPENSA". Pode vir vazio da API.
      situacao: string | null;
      // Porte oficial: "MICRO EMPRESA" | "EMPRESA DE PEQUENO PORTE" | "DEMAIS".
      // Guardado no cadastro como sinal de auditoria contra headcount declarado.
      porte: string | null;
      capitalSocial: number | null;
    }
  | {
      // A API respondeu e afirmou que o CNPJ não existe (404).
      found: false;
    }
  | null; // Indisponível: erro de rede, timeout, 429 ou resposta inesperada.

// Cache em memória (como o ratelimit): guarda só respostas definitivas
// (encontrado/não encontrado), nunca erros — um 429 da BrasilAPI não pode
// ficar "grudado" impedindo consultas até expirar.
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
type CacheEntry = { value: Exclude<CnpjLookup, null>; expiresAt: number };
const cache = new Map<string, CacheEntry>();

// Consulta um CNPJ na BrasilAPI. Devolve null quando não foi possível
// consultar — quem chama decide o que fazer (o cadastro segue em frente).
export async function lookupCnpj(raw: string): Promise<CnpjLookup> {
  if (!isValidCnpj(raw)) return { found: false };
  const digits = raw.replace(/\D+/g, "");

  const cached = cache.get(digits);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  try {
    const res = await fetch(`${BRASILAPI_CNPJ_URL}/${digits}`, {
      signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
      // O cache é o nosso, acima — o data cache do Next poderia reter erros.
      cache: "no-store",
      // Sem User-Agent o WAF da BrasilAPI devolve 403 para o fetch do Node.
      headers: {
        "User-Agent": "canal-denuncia/1.0 (cadastro; consulta de CNPJ)",
        Accept: "application/json",
      },
    });

    if (res.status === 404) {
      const value = { found: false as const };
      cache.set(digits, { value, expiresAt: Date.now() + CACHE_TTL_MS });
      return value;
    }
    if (!res.ok) return null;

    const body = (await res.json()) as {
      razao_social?: string;
      nome_fantasia?: string;
      descricao_situacao_cadastral?: string;
      porte?: string;
      capital_social?: number;
    };
    if (!body.razao_social) return null;

    const value = {
      found: true as const,
      razaoSocial: body.razao_social,
      nomeFantasia: body.nome_fantasia?.trim() || null,
      situacao: body.descricao_situacao_cadastral?.trim() || null,
      porte: body.porte?.trim() || null,
      capitalSocial:
        typeof body.capital_social === "number" ? body.capital_social : null,
    };
    cache.set(digits, { value, expiresAt: Date.now() + CACHE_TTL_MS });
    return value;
  } catch {
    return null;
  }
}
