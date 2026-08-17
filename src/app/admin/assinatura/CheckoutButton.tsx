"use client";

import { useState } from "react";
import { iniciarCheckout } from "./actions";
import type { CicloDaOferta } from "@/lib/billing/assinatura";

// Botão do checkout Asaas. A fatura abre em OUTRA aba para o painel do
// FarolSeguro ficar aberto — e a aba é criada NO CLIQUE (gesto do usuário),
// antes da resposta da action: window.open depois de um await cai no
// bloqueador de pop-up. Enquanto a action roda, a aba mostra um aviso; com a
// URL em mãos, navegamos a aba até a fatura. Se o navegador ainda assim
// bloquear a aba, seguimos na aba atual (pagar > manter a aba).
export function CheckoutButton({
  cycle,
  className,
  children,
}: {
  cycle: CicloDaOferta;
  className: string;
  children: React.ReactNode;
}) {
  const [pendente, setPendente] = useState(false);
  const [aviso, setAviso] = useState<"erro" | "email" | "indisponivel" | null>(
    null,
  );

  async function abrir() {
    if (pendente) return;
    setAviso(null);
    setPendente(true);

    const aba = window.open("", "_blank");
    if (aba) {
      aba.document.write(
        "<title>FarolSeguro — abrindo o checkout…</title>" +
          "<p style='font-family:sans-serif;margin:2rem'>Preparando sua " +
          "fatura no ambiente seguro de pagamento…</p>",
      );
    }

    try {
      const r = await iniciarCheckout(cycle);
      if (r.ok && r.url) {
        if (aba) aba.location.href = r.url;
        else window.location.href = r.url;
      } else {
        aba?.close();
        setAviso(r.ok ? "email" : r.motivo);
      }
    } catch {
      aba?.close();
      setAviso("erro");
    } finally {
      setPendente(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={abrir}
        disabled={pendente}
      >
        {pendente ? "Abrindo checkout…" : children}
      </button>
      {aviso === "erro" && (
        <p className="error" style={{ marginTop: 6, marginBottom: 0 }}>
          Não conseguimos abrir o checkout agora — nenhuma cobrança foi feita.
          Tente de novo em instantes.
        </p>
      )}
      {aviso === "email" && (
        <p className="muted" style={{ marginTop: 6, marginBottom: 0 }}>
          Assinatura criada! A cobrança chega no seu e-mail de faturamento com o
          link para pagar — a ativação é automática na confirmação.
        </p>
      )}
      {aviso === "indisponivel" && (
        <p className="muted" style={{ marginTop: 6, marginBottom: 0 }}>
          O checkout automático não está disponível para a sua conta — fale com
          a gente pelo e-mail comercial.
        </p>
      )}
    </>
  );
}
