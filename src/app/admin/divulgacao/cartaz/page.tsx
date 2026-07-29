import { redirect } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import QRCode from "qrcode";
import { prisma } from "@/lib/db";
import { requireCompanyAccess } from "@/lib/session";
import { BrandGlyph, BrandName } from "@/components/BrandLogo";
import { AdminTopbar } from "../../AdminTopbar";
import { PrintButton } from "../../relatorio/PrintButton";

// Cartaz A4 pronto para imprimir: QR code + link do canal + mensagens de
// confiança. Desenhado para funcionar em impressão preto e branco (contraste
// por tipografia e bordas, sem depender de fundos coloridos, que os
// navegadores omitem por padrão na impressão).
// Aceita ?unidade=<slug> para gerar o cartaz de uma unidade específica.
export default async function CartazPage(
  props: {
    searchParams: Promise<{ unidade?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  // Guard do painel: exige login e redireciona para /admin/assinatura se o
  // trial venceu (o canal público do denunciante nunca é bloqueado).
  const admin = await requireCompanyAccess();

  const company = await prisma.company.findUnique({
    where: { id: admin.companyId },
    select: { slug: true, name: true, logoMime: true, logoData: true },
  });
  if (!company) redirect("/admin/login");

  const channels = await prisma.channel.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "asc" },
    select: { id: true, slug: true, name: true },
  });
  const multiUnit = channels.length > 1;

  // Só aceita slug de unidade da PRÓPRIA empresa; caso contrário, cai no
  // canal principal (o de mesmo slug da empresa, ou o mais antigo).
  const channel =
    channels.find((c) => c.slug === searchParams.unidade) ??
    channels.find((c) => c.slug === company.slug) ??
    channels[0];
  if (!channel) redirect("/admin/divulgacao");

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  const url = `${proto}://${host}/c/${channel.slug}`;
  const displayUrl = url.replace(/^https?:\/\//, "");

  const qrDataUrl = await QRCode.toDataURL(url, { width: 640, margin: 1 });

  return (
    <>
      <AdminTopbar adminName={admin.name} role={admin.role} />
      <main className="container-wide">
        <div className="report-actions no-print">
          <div>
            <h1 style={{ marginBottom: 4 }}>
              Cartaz para impressão
              {multiUnit ? ` — ${channel.name}` : ""}
            </h1>
            <p className="muted" style={{ margin: 0 }}>
              Formato A4, pensado para o mural, refeitório e vestiário. Funciona
              bem também em impressora preto e branco.{" "}
              <Link href="/admin/divulgacao">Voltar para Divulgação</Link>
            </p>
          </div>
          <PrintButton />
        </div>

        <div className="poster-sheet">
          <header className="poster-head">
            {company.logoMime && company.logoData && (
              // Logo da empresa acima do título (data: URI permitido pela CSP).
              // Altura contida (~18mm) para não competir com o QR.
              // eslint-disable-next-line @next/next/no-img-element
              (<img
                src={`data:${company.logoMime};base64,${company.logoData}`}
                alt={`Logo de ${company.name}`}
                style={{
                  height: "18mm",
                  width: "auto",
                  maxWidth: "60mm",
                  objectFit: "contain",
                  display: "block",
                  margin: "0 auto 10px",
                }}
              />)
            )}
            <span className="poster-eyebrow">Canal de denúncias</span>
            <h2 className="poster-title">
              Viu ou sofreu algo errado?
              <br />
              Relate. É seguro e anônimo.
            </h2>
            <p className="poster-company">
              {company.name}
              {/* Nome da unidade só quando a empresa tem mais de uma. */}
              {multiUnit ? ` — ${channel.name}` : ""}
            </p>
          </header>

          <div className="poster-qr-block">
            {/* QR gerado server-side; img-src data: permitido pela CSP */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="poster-qr"
              src={qrDataUrl}
              alt={`QR code do canal de denúncias de ${company.name}`}
            />
            <p className="poster-scan">
              Aponte a câmera do celular para o código
              <br />
              ou acesse:
            </p>
            <p className="poster-url">{displayUrl}</p>
          </div>

          <ul className="poster-points">
            <li>
              <strong>100% anônimo.</strong> Sem cadastro, sem registro de IP —
              ninguém fica sabendo quem relatou.
            </li>
            <li>
              <strong>Com resposta.</strong> Você recebe um protocolo e uma
              senha para acompanhar o caso e conversar com a empresa.
            </li>
            <li>
              <strong>Para qualquer irregularidade.</strong> Assédio,
              discriminação, fraude, condições inseguras de trabalho e outros.
            </li>
          </ul>

          <footer className="poster-foot">
            <span className="poster-foot-brand">
              <BrandGlyph size={16} />
              <BrandName />
            </span>
            <span className="poster-foot-note">
              Canal independente, com criptografia e anonimato verificável.
            </span>
          </footer>
        </div>
      </main>
    </>
  );
}
