import type { CSSProperties } from "react";

// Utilidades de cor para a personalização do canal. A cor de destaque da
// empresa sobrescreve as variáveis CSS do tema (--beacon e derivadas) via
// style inline no wrapper da página pública — sem CSS dinâmico nem <style>.

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function hexToRgb(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

// Escurece uma cor hex multiplicando os canais (fator < 1). Usada para derivar
// o tom de hover (--beacon-600) a partir da cor escolhida pelo gestor.
export function darkenHex(hex: string, factor = 0.82): string {
  const [r, g, b] = hexToRgb(hex).map((c) =>
    Math.max(0, Math.min(255, Math.round(c * factor))),
  );
  const to2 = (n: number) => n.toString(16).padStart(2, "0");
  return `#${to2(r)}${to2(g)}${to2(b)}`;
}

// Monta o style inline que aplica a cor de destaque da empresa nas páginas
// públicas do canal. Sobrescrevemos:
//  - --beacon: fundo do botão de envio (.btn-beacon) e borda do hero;
//  - --beacon-600: hover do botão e borda de foco dos inputs;
//  - --shadow-beacon: brilho do botão (o padrão é laranja fixo e destoaria).
// O texto do botão continua var(--ink) (escuro fixo), como no tema padrão.
export function accentStyle(
  accentColor: string | null | undefined,
): CSSProperties | undefined {
  if (!accentColor || !HEX_RE.test(accentColor)) return undefined;
  const [r, g, b] = hexToRgb(accentColor);
  return {
    ["--beacon" as string]: accentColor,
    ["--beacon-600" as string]: darkenHex(accentColor),
    ["--shadow-beacon" as string]: `0 14px 40px -16px rgba(${r}, ${g}, ${b}, 0.55)`,
  } as CSSProperties;
}
