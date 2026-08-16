import { NextResponse } from "next/server";
import { isBackofficeSession } from "@/lib/backoffice";
import { obterArquivo } from "@/lib/relatorio-fiscalizacao";

// Download, pelo backoffice, do PDF/CSV de um relatório de verificação
// (Termo v9, cl. 8): os bytes exatos gravados na emissão — o mesmo arquivo
// cujo SHA-256 aparece em /verificar/<código>. Sessão do backoffice
// obrigatória; o middleware já responde 404 a /backoffice/** no domínio
// público. O [id] da empresa na URL restringe a consulta (um rid de outra
// empresa dá 404). Sem auditoria aqui: quem baixa é a própria operadora; a
// emissão em si já está na trilha da empresa.

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  props: { params: Promise<{ id: string; rid: string; formato: string }> },
) {
  if (!(await isBackofficeSession())) {
    return new NextResponse("Não autorizado", { status: 401 });
  }
  const { id, rid, formato } = await props.params;
  if (formato !== "pdf" && formato !== "csv") {
    return new NextResponse("Não encontrado", { status: 404 });
  }
  const arq = await obterArquivo(rid, formato, { companyId: id });
  if (!arq) return new NextResponse("Não encontrado", { status: 404 });

  return new NextResponse(new Uint8Array(arq.bytes), {
    headers: {
      "Content-Type": arq.contentType,
      "Content-Disposition": `attachment; filename="${arq.nomeArquivo}"`,
      "Content-Length": String(arq.bytes.byteLength),
      "Cache-Control": "no-store",
    },
  });
}
