import { NextResponse } from "next/server";
import type { ArquivoRelatorio } from "./relatorio-fiscalizacao";

// Resposta de download de um arquivo emitido (PDF/CSV do relatório de
// verificação): bytes exatos, nome de arquivo, tamanho e sem cache — usada
// pelo route do painel e pelo do backoffice, que só diferem na autorização.
export function respostaArquivo(arq: ArquivoRelatorio): NextResponse {
  return new NextResponse(new Uint8Array(arq.bytes), {
    headers: {
      "Content-Type": arq.contentType,
      "Content-Disposition": `attachment; filename="${arq.nomeArquivo}"`,
      "Content-Length": String(arq.bytes.byteLength),
      "Cache-Control": "no-store",
    },
  });
}
