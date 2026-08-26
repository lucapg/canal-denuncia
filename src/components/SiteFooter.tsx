import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { CURRENT_TERMS_VERSION } from "@/lib/termo/versoes";
import { BrandMark } from "./BrandLogo";

// Rodapé único do site (landing e páginas institucionais). `note` acrescenta
// uma linha específica da página à faixa legal (ex.: aviso de guia informativo).
// Os links vivem em três grupos nomeados — conhecer o produto, operar a conta,
// documentos — para o leitor achar o que procura sem varrer a lista inteira.
export function SiteFooter({ note }: { note?: string }) {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-marca">
          <span className="brand-mark">
            <BrandMark />
          </span>
          <p>
            {BRAND.descriptor} Preço transparente, anonimato verificável e chat
            integrado para a empresa responder cada denúncia.
          </p>
        </div>
        <nav className="site-footer-colunas" aria-label="Links do rodapé">
          <div className="site-footer-grupo">
            <p className="site-footer-titulo" id="rodape-conheca">
              Conheça
            </p>
            <ul className="site-footer-lista" aria-labelledby="rodape-conheca">
              <li>
                <Link href="/demo">Demonstração guiada</Link>
              </li>
              <li>
                <Link href="/diagnostico">Minha empresa precisa de canal?</Link>
              </li>
              <li>
                <Link href="/base-legal">Base legal do canal de denúncias</Link>
              </li>
              <li>
                <Link href="/blog">Blog</Link>
              </li>
            </ul>
          </div>
          <div className="site-footer-grupo">
            <p className="site-footer-titulo" id="rodape-sua-empresa">
              Sua empresa
            </p>
            <ul
              className="site-footer-lista"
              aria-labelledby="rodape-sua-empresa"
            >
              <li>
                <Link href="/admin/login">Área do responsável</Link>
              </li>
              <li>
                <Link href="/reivindicar">Reivindicar conta da sua empresa</Link>
              </li>
              <li>
                Contato:{" "}
                <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a>
              </li>
            </ul>
          </div>
          <div className="site-footer-grupo">
            <p className="site-footer-titulo" id="rodape-documentos">
              Documentos
            </p>
            <ul
              className="site-footer-lista"
              aria-labelledby="rodape-documentos"
            >
              <li>
                <Link href="/termos">
                  Termo de Adesão ({CURRENT_TERMS_VERSION})
                </Link>
              </li>
              <li>
                <Link href="/privacidade">Política de privacidade</Link>
              </li>
              <li>
                <Link href="/dpa">Acordo de Tratamento de Dados (DPA)</Link>
              </li>
              <li>
                <Link href="/retencao">
                  Política de Retenção e Descarte de Dados
                </Link>
              </li>
            </ul>
          </div>
        </nav>
      </div>
      {/* Caminho para quem chega aqui querendo relatar. Não há busca por
          empresa de propósito: o endereço do canal leva um sufixo aleatório
          para que só chegue quem o recebeu pelos meios da empresa
          (docs/onboarding.md, "Por que o link não é óbvio"). Texto, sem
          formulário e sem tracking. */}
      <div className="site-footer-relatar">
        <p className="site-footer-titulo">Para quem quer relatar</p>
        <p className="site-footer-relatar-texto">
          Quer relatar algo sobre a empresa onde você trabalha? O canal dela tem
          um endereço próprio, divulgado internamente — cartaz, intranet,
          holerite, e-mail. Não existe busca por empresa aqui, de propósito: só
          chega ao canal quem recebeu o endereço da própria empresa.
        </p>
      </div>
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
