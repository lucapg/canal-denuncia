// Protocolo anonimizado: HMAC-SHA256 do protocolo real com uma chave própria,
// derivada por HKDF da APP_ENCRYPTION_KEY com info fixa. Truncado a 10 hex
// (40 bits) e formatado "AB12-CD34-EF".
//
// Propriedades: estável entre emissões (o auditor cruza dois relatórios da
// mesma empresa ou de épocas diferentes), independente da empresa (HMAC
// global), irreversível sem a chave (o protocolo tem 60 bits — sem a chave
// não há força bruta útil; com a chave o atacante já teria o banco). Não
// importa src/lib/crypto.ts de propósito: este arquivo não sabe decifrar
// nada, só deriva uma chave de HMAC.
import { createHmac, hkdfSync } from "crypto";

const HKDF_SALT = "farolseguro-relatorio-fiscalizacao";
const HKDF_INFO = "relatorio-fiscalizacao/protocolo";
const HEX_CHARS = 10;

let chaveCache: Buffer | null = null;
let chaveOrigem: string | null = null;

function chaveHmac(): Buffer {
  const hex = process.env.APP_ENCRYPTION_KEY?.trim();
  if (!hex || !/^[0-9a-fA-F]{64}$/.test(hex)) {
    throw new Error(
      "APP_ENCRYPTION_KEY ausente ou inválida: o relatório à fiscalização precisa dela para anonimizar protocolos",
    );
  }
  if (chaveCache && chaveOrigem === hex) return chaveCache;
  chaveCache = Buffer.from(
    hkdfSync("sha256", Buffer.from(hex, "hex"), HKDF_SALT, HKDF_INFO, 32),
  );
  chaveOrigem = hex;
  return chaveCache;
}

export const REGEX_CODIGO_ANONIMIZADO = /^[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{2}$/;

export function protocoloAnonimizado(protocol: string): string {
  const normalizado = protocol.trim().toUpperCase();
  const mac = createHmac("sha256", chaveHmac())
    .update(normalizado, "utf8")
    .digest("hex")
    .toUpperCase()
    .slice(0, HEX_CHARS);
  return `${mac.slice(0, 4)}-${mac.slice(4, 8)}-${mac.slice(8, 10)}`;
}
