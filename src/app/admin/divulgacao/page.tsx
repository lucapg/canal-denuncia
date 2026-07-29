import { redirect } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import QRCode from "qrcode";
import { prisma } from "@/lib/db";
import { requireCompanyAccess } from "@/lib/session";
import { AdminTopbar } from "../AdminTopbar";
import { CopyField } from "@/components/CopyField";

// Página de divulgação: mostra ao gestor o link público do canal da sua empresa,
// permite copiá-lo e baixar um QR code (gerado 100% server-side, sem serviço
// externo — a CSP só permite 'self' e img data:). Com mais de uma unidade,
// cada uma ganha seu próprio card com link, QR e cartaz.
export default async function DivulgacaoPage() {
  // Guard do painel: exige login e redireciona para /admin/assinatura se o
  // trial venceu (o canal público do denunciante nunca é bloqueado).
  const admin = await requireCompanyAccess();

  const company = await prisma.company.findUnique({
    where: { id: admin.companyId },
    select: { name: true },
  });
  if (!company) redirect("/admin/login");

  const channels = await prisma.channel.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "asc" },
    select: { id: true, slug: true, name: true },
  });
  const multiUnit = channels.length > 1;

  // Monta a URL pública a partir do host da requisição.
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  const base = `${proto}://${host}`;

  // Um QR por unidade (com uma só, o array tem um item e o layout é o de sempre).
  const cards = await Promise.all(
    channels.map(async (c) => ({
      ...c,
      url: `${base}/c/${c.slug}`,
      qrDataUrl: await QRCode.toDataURL(`${base}/c/${c.slug}`, {
        width: 512,
        margin: 2,
      }),
    })),
  );

  return (
    <>
      <AdminTopbar adminName={admin.name} role={admin.role} />
      <main className="container-wide">
        <h1>Divulgação</h1>
        <p className="muted" style={{ marginTop: 0 }}>
          {multiUnit ? (
            <>
              Estes são os endereços públicos do canal de denúncias de{" "}
              <strong>{company.name}</strong> — um por unidade. Divulgue cada
              link na unidade correspondente.
            </>
          ) : (
            <>
              Este é o endereço público do canal de denúncias de{" "}
              <strong>{company.name}</strong>. Divulgue-o para que colaboradores
              e terceiros consigam registrar relatos com segurança.
            </>
          )}
        </p>

        {cards.map((c) => (
          <div className="card" key={c.id}>
            <h2>{multiUnit ? `Unidade ${c.name}` : "Link do canal"}</h2>
            <p className="muted" style={{ marginTop: 0 }}>
              Copie e cole onde precisar — intranet, e-mail, holerite ou
              material impresso. O QR code leva ao mesmo endereço.
            </p>
            <CopyField label="Endereço público" value={c.url} />
            <div style={{ margin: "16px 0 16px" }}>
              {/* img-src data: é permitido pela CSP; QR gerado server-side */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={c.qrDataUrl}
                alt={`QR code do canal de denúncias — ${multiUnit ? c.name : company.name}`}
                width={256}
                height={256}
                style={{
                  border: "1px solid var(--line)",
                  borderRadius: "var(--radius-sm)",
                  background: "#fff",
                  padding: 12,
                }}
              />
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <a
                className="btn"
                download={`qr-canal-denuncias-${c.slug}.png`}
                href={c.qrDataUrl}
              >
                Baixar QR code (PNG)
              </a>
              <Link
                className="btn-beacon"
                href={`/admin/divulgacao/cartaz?unidade=${encodeURIComponent(c.slug)}`}
              >
                Cartaz A4 pronto para imprimir
              </Link>
            </div>
          </div>
        ))}

        <div className="card">
          <h2>Onde divulgar</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            Quanto mais visível o canal, mais confiança as pessoas têm para
            relatar. Alguns lugares que funcionam bem:
          </p>
          <ul style={{ margin: "8px 0 0", paddingLeft: 20, lineHeight: 1.7 }}>
            <li>Cartaz impresso no refeitório, vestiário e áreas de descanso.</li>
            <li>Intranet, mural interno e assinatura de e-mail.</li>
            <li>Rodapé do holerite ou contracheque.</li>
            <li>
              Integração de novos funcionários (onboarding) e treinamentos
              periódicos.
            </li>
          </ul>
          <div className="notice" style={{ marginBottom: 0 }}>
            A divulgação recorrente importa: um canal lembrado com frequência é um
            canal usado. Reforce o link em datas de campanha, reuniões e sempre que
            houver rotatividade de equipe.
          </div>
        </div>
      </main>
    </>
  );
}
