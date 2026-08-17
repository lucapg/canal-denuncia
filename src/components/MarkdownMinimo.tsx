import { Fragment, type ReactNode } from "react";

// Renderizador MÍNIMO de markdown para textos próprios e estáticos (as versões
// antigas do Termo de Adesão em src/content/termos/). Cobre só o que esses
// textos usam — "## " → h2, "### " → h3, "**x**" → strong, parágrafos (linhas
// consecutivas viram um parágrafo), listas "- " e "a) " — e nada mais: sem
// HTML cru, sem links automáticos, sem lib. Tudo passa como texto React
// (escapado). A linha "# " (título) é ignorada: a página desenha o próprio h1.

type Block =
  | { kind: "h2" | "h3"; text: string }
  | { kind: "p"; text: string }
  | { kind: "ul"; items: string[] };

const ALPHA_ITEM = /^[a-z]\)\s+/;

function parseBlocks(md: string): Block[] {
  const raw = md.replace(/\r\n/g, "\n").split(/\n{2,}/);
  const blocks: Block[] = [];
  for (const chunk of raw) {
    const lines = chunk
      .split("\n")
      .map((l) => l.trimEnd())
      .filter((l) => l.trim().length > 0);
    if (lines.length === 0) continue;
    const first = lines[0];
    if (first.startsWith("# ")) continue;
    if (first.startsWith("## ")) {
      blocks.push({ kind: "h2", text: lines.join(" ").slice(3).trim() });
      continue;
    }
    if (first.startsWith("### ")) {
      blocks.push({ kind: "h3", text: lines.join(" ").slice(4).trim() });
      continue;
    }
    if (lines.every((l) => l.startsWith("- "))) {
      blocks.push({ kind: "ul", items: lines.map((l) => l.slice(2).trim()) });
      continue;
    }
    if (ALPHA_ITEM.test(first)) {
      // Item "a) …" (pode quebrar em várias linhas). Itens consecutivos, ainda
      // que separados por linha em branco, fundem-se numa lista só.
      const text = lines.join(" ").trim();
      const prev = blocks[blocks.length - 1];
      if (prev && prev.kind === "ul" && ALPHA_ITEM.test(prev.items[0] ?? "")) {
        prev.items.push(text);
      } else {
        blocks.push({ kind: "ul", items: [text] });
      }
      continue;
    }
    blocks.push({ kind: "p", text: lines.join(" ").trim() });
  }
  return blocks;
}

// "**negrito**" → <strong>; o resto é texto puro.
function inline(text: string): ReactNode[] {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return parts
    .map((part, i): ReactNode =>
      i % 2 === 1 ? (
        <strong key={i}>{part}</strong>
      ) : part ? (
        <Fragment key={i}>{part}</Fragment>
      ) : null,
    )
    .filter((n) => n != null);
}

export function MarkdownMinimo({ source }: { source: string }) {
  const blocks = parseBlocks(source);
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.kind) {
          case "h2":
            return <h2 key={i}>{inline(b.text)}</h2>;
          case "h3":
            return <h3 key={i}>{inline(b.text)}</h3>;
          case "ul":
            return (
              <ul key={i}>
                {b.items.map((it, j) => (
                  <li key={j}>{inline(it)}</li>
                ))}
              </ul>
            );
          default:
            return <p key={i}>{inline(b.text)}</p>;
        }
      })}
    </>
  );
}
