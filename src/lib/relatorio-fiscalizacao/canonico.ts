// JSON canônico (chaves ordenadas em todos os níveis, sem espaços) e SHA-256
// em hex. O conteudoHash impresso no PDF/CSV é sha256(jsonCanonico(snapshot)).
import { createHash } from "crypto";

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

function ordenar(valor: unknown): Json {
  if (valor === null || valor === undefined) return null;
  if (typeof valor === "number") {
    if (!Number.isFinite(valor)) throw new Error("JSON canônico: número não finito");
    return valor;
  }
  if (typeof valor === "boolean" || typeof valor === "string") return valor;
  if (valor instanceof Date) return valor.toISOString();
  if (Array.isArray(valor)) return valor.map(ordenar);
  if (typeof valor === "object") {
    const saida: { [k: string]: Json } = {};
    for (const k of Object.keys(valor as object).sort()) {
      const v = (valor as Record<string, unknown>)[k];
      if (v === undefined) continue;
      saida[k] = ordenar(v);
    }
    return saida;
  }
  throw new Error(`JSON canônico: tipo não suportado (${typeof valor})`);
}

export function jsonCanonico(valor: unknown): string {
  return JSON.stringify(ordenar(valor));
}

export function sha256Hex(dados: string | Uint8Array): string {
  const h = createHash("sha256");
  if (typeof dados === "string") h.update(dados, "utf8");
  else h.update(dados);
  return h.digest("hex");
}
