import type { Metadata } from "next";
import { Besley, Archivo } from "next/font/google";
import { BRAND } from "@/lib/brand";
import "./globals.css";

// Tipografia da casa (self-hosted no build via next/font — nada de CDN):
// - Besley: revival de Clarendon, a letra dos editais e placas gravadas do
//   séc. XIX — o registro de "aviso oficial" que combina com um canal de
//   denúncias. Variável (400–900) + itálico para o destaque do hero.
// - Archivo: grotesca de trabalho para texto e UI, neutra sem ser genérica.
// O mono (protocolo/credenciais) usa stack de sistema — ver globals.css —
// para manter o peso baixo: duas famílias baixadas, subset latin.
const display = Besley({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const body = Archivo({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${BRAND.name} — ${BRAND.descriptor}`,
  description:
    "Canal de denúncias com preço transparente, anonimato verificável e chat integrado para a sua empresa tratar e responder cada relato. Em conformidade com a Lei 14.457/2022, a NR-1 e a Lei 12.846/2013.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
