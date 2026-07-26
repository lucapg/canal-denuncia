import type { CSSProperties } from "react";

// Logo do FarolSeguro: farol geométrico com facho de luz âmbar. A torre usa
// currentColor para funcionar em fundo claro (tinta) e escuro (branco).
const AMBER = "#f6a821";

export function BrandGlyph({
  size = 18,
  style,
}: {
  size?: number;
  style?: CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      style={{ flex: "0 0 auto", ...style }}
    >
      {/* fachos de luz */}
      <path d="M13 8.6 2 4.6v8Z" fill={AMBER} opacity="0.75" />
      <path d="M19 8.6 30 4.6v8Z" fill={AMBER} opacity="0.75" />
      {/* luz da lanterna */}
      <circle cx="16" cy="8.6" r="2.9" fill={AMBER} />
      {/* lanterna */}
      <path d="M13.4 12.4h5.2v2.2h-5.2Z" fill="currentColor" />
      {/* torre */}
      <path d="M13.6 14.6h4.8L20.6 27h-9.2Z" fill="currentColor" />
      {/* listra âmbar da torre */}
      <path d="M12.6 19.8h6.8l.5 2.2h-7.8Z" fill={AMBER} />
      {/* base */}
      <rect x="8.6" y="27" width="14.8" height="3" rx="1.5" fill="currentColor" />
    </svg>
  );
}

// Wordmark: "Farol" herda a cor do contexto; "Seguro" fica no âmbar do facho,
// como se estivesse iluminado pelo farol.
export function BrandName() {
  return (
    <span className="brand-name">
      Farol
      <span className="brand-seguro">Seguro</span>
    </span>
  );
}

export function BrandMark({ glyphSize = 18 }: { glyphSize?: number }) {
  return (
    <>
      <BrandGlyph size={glyphSize} />
      <BrandName />
    </>
  );
}
