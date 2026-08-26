import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { CURRENT_TERMS_VERSION } from "@/lib/termo/versoes";
import { BrandMark } from "./BrandLogo";

// Rodapé único do site (landing e páginas institucionais). `note` acrescenta
// uma linha específica da página à faixa legal (ex.: aviso de guia informativo).
export function SiteFooter({ note }: { note?: string }) {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div>
          <span className="brand-mark">
            <BrandMark />
          </span>
          <p>
            {BRAND.descriptor} Preço transparente, anonimato verificável e chat
            integrado para a empresa responder cada denúncia.
          </p>
        </div>
        <div>
          <p style={{ marginTop: 0 }}>
            Demonstração guiada: <Link href="/demo">/demo</Link>
            <br />
            Área do responsável: <Link href="/admin/login">/admin/login</Link>
            <br />
            Contato:{" "}
            <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a>
            <br />
            <Link href="/blog">Blog</Link>
            <br />
            <Link href="/diagnostico">Minha empresa precisa de canal?</Link>
            <br />
            <Link href="/base-legal">Base legal do canal de denúncias</Link>
            <br />
            <Link href="/termos">Termo de Adesão ({CURRENT_TERMS_VERSION})</Link>
            <br />
            <Link href="/privacidade">Política de privacidade</Link>
            <br />
            <Link href="/dpa">Acordo de Tratamento de Dados (DPA)</Link>
            <br />
            <Link href="/retencao">Política de Retenção e Descarte de Dados</Link>
            <br />
            <Link href="/reivindicar">Reivindicar conta da sua empresa</Link>
          </p>
        </div>
      </div>
      {/* Caminho para quem chega aqui querendo relatar. Não há busca por
          empresa de propósito: o endereço do canal leva um sufixo aleatório
          para que só chegue quem o recebeu pelos meios da empresa
          (docs/onboarding.md, "Por que o link não é óbvio"). Texto, sem
          formulário e sem tracking. */}
      <p className="site-footer-relatar">
        Quer relatar algo sobre a empresa onde você trabalha? O canal dela tem
        um endereço próprio, divulgado internamente — cartaz, intranet,
        holerite, e-mail. Não existe busca por empresa aqui, de propósito: só
        chega ao canal quem recebeu o endereço da própria empresa.
      </p>
      {/* Sem "em conformidade" e sem a Lei 12.846/2013 — ver o comentário em
          src/app/layout.tsx e docs/trafego/copy-sem-parecer-juridico.md. O
          rodapé aparece em todas as páginas, então era o claim de conformidade
          mais exibido do site. A ressalva de papéis (plataforma × apuração/
          PGR) veio do parecer jurídico de 16/08/2026 — Termo, cláusula 1.2. */}
      <div className="site-footer-legal">
        {BRAND.name} · {BRAND.domain} · {BRAND.legalName}, CNPJ{" "}
        {BRAND.legalCnpj}. Fornecemos a plataforma tecnológica do canal de
        denúncias que operacionaliza os procedimentos previstos na Lei
        14.457/2022 e na NR-1; a apuração
        das denúncias, o plano de ação e o gerenciamento de riscos cabem à
        empresa contratante. Não prestamos consultoria jurídica.
        {note ? ` ${note}` : ""}
      </div>
    </footer>
  );
}
