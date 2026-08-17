// Textos históricos do Termo de Adesão por versão (v5..v10). A versão
// vigente (CURRENT_TERMS_VERSION) não tem arquivo aqui: é /termos.

import { TERMO_V5 } from "./v5";
import { TERMO_V6 } from "./v6";
import { TERMO_V7 } from "./v7";
import { TERMO_V8 } from "./v8";
import { TERMO_V9 } from "./v9";
import { TERMO_V10 } from "./v10";

export const TERMOS_HISTORICOS: Readonly<Record<string, string>> = {
  v5: TERMO_V5,
  v6: TERMO_V6,
  v7: TERMO_V7,
  v8: TERMO_V8,
  v9: TERMO_V9,
  v10: TERMO_V10,
};

export function termoHistorico(version: string): string | null {
  return Object.prototype.hasOwnProperty.call(TERMOS_HISTORICOS, version)
    ? TERMOS_HISTORICOS[version]
    : null;
}
