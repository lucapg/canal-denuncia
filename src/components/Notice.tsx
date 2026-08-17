import type { CSSProperties, ReactNode } from "react";

// Aviso em bloco (.notice / .notice-warn de src/styles/base.css). Só existem
// esses dois visuais hoje; `role` entra quando o aviso é resultado de ação
// ("status"/"alert") e `style` para o espaçamento local de cada tela.
export function Notice({
  tipo = "info",
  role,
  style,
  children,
}: {
  tipo?: "info" | "warn";
  role?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div
      className={tipo === "warn" ? "notice notice-warn" : "notice"}
      role={role}
      style={style}
    >
      {children}
    </div>
  );
}
