import { NextResponse } from "next/server";
import { requirePainelAccess } from "@/lib/auth/session";
import { auditarComoAdmin } from "@/lib/audit";
import { categoryLabel, statusLabel } from "@/lib/constants";
import { listarDenunciasVisiveis } from "@/lib/painel-relatorio/consulta";
// Mesmo dialeto (escape de campo) do CSV do relatório de verificação — a
// dependência vai do painel PARA o módulo isolado, nunca o contrário.
import { csvField } from "@/lib/relatorio-fiscalizacao/csv";

// Exportação CSV da tabela "Denúncias registradas" do relatório de
// conformidade. Mesmas regras da página: só metadados (protocolo, categoria,
// status, datas e contagens — nunca relato, mensagem ou identidade do
// denunciante), mesma autenticação de admin e mesma triagem de conflito de
// interesses. O arquivo é gerado para Excel pt-BR: separador ponto-e-vírgula,
// BOM UTF-8 e datas em dd/mm/aaaa.

export const dynamic = "force-dynamic";

// Datas no padrão brasileiro (dd/mm/aaaa hh:mm), sem depender do locale do
// servidor.
function fmtDateTime(d: Date): string {
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${yyyy} ${hh}:${mi}`;
}

export async function GET() {
  // Login + conta em dia: 401 sem sessão, 403 com painel bloqueado por
  // cobrança (o mesmo guard das páginas, sem redirect).
  const acesso = await requirePainelAccess();
  if (!acesso.ok) {
    return new NextResponse(acesso.error, { status: acesso.status });
  }
  const admin = acesso.admin;

  // Mesma consulta e mesma triagem de conflito de interesse da página do
  // relatório: quem exporta só leva os casos que pode ver.
  const { reports } = await listarDenunciasVisiveis(admin);

  // A exportação também fica registrada na trilha de auditoria.
  await auditarComoAdmin(
    admin,
    "RELATORIO_GERADO",
    "Relatório de conformidade exportado em CSV",
  );

  const header = [
    "Protocolo",
    "Categoria",
    "Status",
    "Identificação",
    "Recebida em",
    "Última atualização",
    "Mensagens",
  ];
  const lines = [
    header.map(csvField).join(";"),
    ...reports.map((r) =>
      [
        r.protocol,
        categoryLabel(r.category),
        statusLabel(r.status),
        r.isAnonymous ? "Anônima" : "Identificada",
        fmtDateTime(r.createdAt),
        fmtDateTime(r.updatedAt),
        r._count.messages,
      ]
        .map(csvField)
        .join(";"),
    ),
  ];

  // BOM UTF-8 para o Excel reconhecer a acentuação; CRLF por compatibilidade.
  const csv = "\uFEFF" + lines.join("\r\n") + "\r\n";

  const now = new Date();
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="relatorio-denuncias-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
