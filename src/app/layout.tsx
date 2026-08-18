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

// A description NÃO afirma conformidade ("em conformidade com...") e não cita a
// Lei 12.846/2013. Dois motivos, em docs/trafego/copy-sem-parecer-juridico.md:
// conformidade é conclusão jurídica sobre a empresa do leitor — e falsa como
// promessa integral, já que o produto não cobre a capacitação da alínea "c" do
// item 1.4.1.1 nem substitui o PGR; e a 12.846 trata de atos contra a
// administração pública, fora do caso da maioria das PMEs que veem esta página.
// Saiu também "Atende ao que a Lei 14.457/2022 e a NR-1 pedem": em 18/08/2026 o
// check de segurança apontou que ela é da mesma família das frases que a copy
// acabou de perder — quem julga se a lei foi atendida no caso concreto não é
// quem vende. "Registra o tratamento" é fato verificável sobre o produto, e o
// hedge tem de ser pelo menos tão forte quanto o do rodapé ("fornecemos a
// plataforma; a apuração cabe à empresa"): esta é a única frase do site que
// aparece sozinha, no resultado de busca e no preview de link, sem o rodapé ao
// lado. Mantida curta (149 caracteres): a de 199 truncava na busca.
export const metadata: Metadata = {
  title: `${BRAND.name} — ${BRAND.descriptor}`,
  description:
    "Canal de denúncias para empresas: preço público e anonimato verificável. Registra o tratamento previsto na Lei 14.457/2022 e na NR-1. 30 dias grátis.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
