// navigator.clipboard só existe em contexto seguro (HTTPS ou localhost); em
// acesso via rede local (http://IP:porta) é undefined, então caímos no
// fallback com execCommand. O iOS/Safari exige seleção real via Range +
// contentEditable no elemento para o execCommand('copy') funcionar.
export async function copyText(value: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // segue para o fallback
    }
  }

  try {
    const ta = document.createElement("textarea");
    ta.value = value;
    ta.contentEditable = "true";
    ta.readOnly = true; // evita abrir o teclado virtual
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.left = "-9999px";
    ta.style.fontSize = "12pt"; // evita zoom automático no iOS
    document.body.appendChild(ta);

    const range = document.createRange();
    range.selectNodeContents(ta);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    ta.setSelectionRange(0, value.length);

    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    sel?.removeAllRanges();
    return ok;
  } catch {
    return false;
  }
}
