import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePainelAccess } from "@/lib/session";
import { recordAudit } from "@/lib/audit";
import { categoryLabel, statusLabel } from "@/lib/constants";
import { isBlockedForAdmin } from "@/lib/screening";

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

// Escapa um campo CSV: aspas duplicadas e o campo entre aspas quando contém
// separador, aspas ou quebra de linha.
function csvField(value: string | number): string {
  const s = String(value);
  if (/[";\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET() {
  // Login + conta em dia: 401 sem sessão, 403 com painel bloqueado por
  // cobrança (o mesmo guard das páginas, sem redirect).
  const acesso = await requirePainelAccess();
  if (!acesso.ok) {
    return new NextResponse(acesso.error, { status: acesso.status });
  }
  const admin = acesso.admin;

  const allReports = await prisma.report.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      protocol: true,
      category: true,
      status: true,
      screeningBlockedIds: true,
      isAnonymous: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { messages: true } },
    },
  });

  // Triagem de conflito de interesse: quem exporta só leva os casos que pode
  // ver — igual à página do relatório.
  const reports = allReports.filter(
    (r) => !isBlockedForAdmin(r.screeningBlockedIds, admin.id),
  );

  // A exportação também fica registrada na trilha de auditoria.
  await recordAudit({
    companyId: admin.companyId,
    actorType: "ADMIN",
    actorId: admin.id,
    actorLabel: admin.name,
    action: "RELATORIO_GERADO",
    detail: "Relatório de conformidade exportado em CSV",
  });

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
