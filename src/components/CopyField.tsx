"use client";

import { useEffect, useRef, useState } from "react";
import { copyText } from "@/lib/copy";

// Em contexto sem HTTPS (acesso via IP na rede local) o navegador bloqueia a
// cópia programática — especialmente o iOS. Nesse caso o clique seleciona o
// valor inteiro e orientamos o uso do "Copiar" nativo do celular.
export function CopyField({ label, value }: { label: string; value: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "selected">("idle");
  const [insecure, setInsecure] = useState(false);
  const valueRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    setInsecure(!window.isSecureContext);
  }, []);

  function selectValue() {
    const el = valueRef.current;
    if (!el) return;
    const sel = window.getSelection();
    if (!sel) return;
    sel.removeAllRanges();
    const range = document.createRange();
    range.selectNodeContents(el);
    sel.addRange(range);
  }

  async function copy() {
    const ok = await copyText(value);
    if (ok && window.isSecureContext) {
      setStatus("copied");
    } else {
      // sem HTTPS não dá para confirmar a cópia: seleciona para a cópia manual
      selectValue();
      setStatus("selected");
    }
    setTimeout(() => setStatus("idle"), 4000);
  }

  return (
    <div>
      <p className="cred-label">{label}</p>
      <div className="cred-block">
        <span className="cred-value" ref={valueRef}>
          {value}
        </span>
        <button type="button" className="cred-copy" onClick={copy}>
          {status === "copied" && "Copiado ✓"}
          {status === "selected" && "Selecionado"}
          {status === "idle" && (insecure ? "Selecionar" : "Copiar")}
        </button>
      </div>
      {insecure && (
        <p className="muted" style={{ fontSize: "0.85rem", marginTop: 4 }}>
          Conexão sem HTTPS: o navegador bloqueia a cópia automática. Toque no
          código para selecioná-lo e use o &ldquo;Copiar&rdquo; do celular.
        </p>
      )}
    </div>
  );
}
