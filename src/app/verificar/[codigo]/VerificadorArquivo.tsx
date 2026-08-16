"use client";

import { useState } from "react";

// Conferência LOCAL do arquivo recebido: o visitante escolhe o PDF/CSV, o
// navegador calcula o SHA-256 (Web Crypto, crypto.subtle.digest) e compara
// com os resumos publicados na página. Nada sai do computador: não há
// fetch, upload nem envio de formulário — o arquivo é lido em memória pelo
// próprio navegador (a CSP `connect-src 'self'` continua valendo, e este
// componente não faz requisição alguma).

type Resultado =
  | { estado: "ocioso" }
  | { estado: "calculando"; nome: string }
  | { estado: "pronto"; nome: string; hash: string; confere: "pdf" | "csv" | null }
  | { estado: "erro"; mensagem: string };

function hex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function VerificadorArquivo({ pdfHash, csvHash }: { pdfHash: string; csvHash: string }) {
  const [r, setR] = useState<Resultado>({ estado: "ocioso" });

  async function conferir(file: File | null | undefined) {
    if (!file) return;
    if (typeof crypto === "undefined" || !crypto.subtle) {
      setR({
        estado: "erro",
        mensagem:
          "Este navegador não oferece o cálculo local de SHA-256 (é preciso HTTPS). Use um utilitário como `shasum -a 256` e compare com os valores acima.",
      });
      return;
    }
    setR({ estado: "calculando", nome: file.name });
    try {
      const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
      const hash = hex(digest);
      const confere = hash === pdfHash.toLowerCase() ? "pdf" : hash === csvHash.toLowerCase() ? "csv" : null;
      setR({ estado: "pronto", nome: file.name, hash, confere });
    } catch {
      setR({ estado: "erro", mensagem: "Não foi possível ler o arquivo. Tente de novo." });
    }
  }

  return (
    <div className="vf-conferir">
      <label htmlFor="vf-arquivo" className="vf-conferir-label">
        Escolha o PDF ou o CSV que você recebeu
      </label>
      <input
        id="vf-arquivo"
        type="file"
        accept=".pdf,.csv,application/pdf,text/csv"
        onChange={(e) => conferir(e.currentTarget.files?.[0])}
      />
      <p className="vf-conferir-nota">
        O resumo SHA-256 é calculado <strong>no seu navegador</strong> e
        comparado com os valores acima. O arquivo não é enviado a lugar
        nenhum — nem para esta plataforma.
      </p>

      {r.estado === "calculando" && (
        <p className="vf-conferir-status" role="status">
          Calculando o SHA-256 de {r.nome}…
        </p>
      )}
      {r.estado === "erro" && (
        <p className="vf-conferir-status vf-conferir-status--nao" role="alert">
          {r.mensagem}
        </p>
      )}
      {r.estado === "pronto" && (
        <div
          className={`vf-conferir-resultado ${r.confere ? "vf-conferir-resultado--sim" : "vf-conferir-resultado--nao"}`}
          role="status"
        >
          <p className="vf-conferir-veredito">
            {r.confere === "pdf" && "Confere — é o PDF original desta emissão."}
            {r.confere === "csv" && "Confere — é o CSV original desta emissão."}
            {r.confere === null && "Não confere — o arquivo difere do original desta emissão."}
          </p>
          <p className="vf-conferir-detalhe">
            <span>{r.nome}</span>
            <code>{r.hash}</code>
          </p>
          {r.confere === null && (
            <p className="vf-conferir-detalhe">
              Um único byte diferente já muda o resumo: o arquivo pode ter sido
              alterado, reexportado, ou pertencer a outra emissão. Peça o
              original a quem o enviou ou compare o código impresso no
              documento com o desta página.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
