import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { BrandMark } from "@/components/BrandLogo";
import { SiteFooter } from "@/components/SiteFooter";
import { Quiz } from "../diagnostico/Quiz";

export const metadata: Metadata = {
  title: `Por que a lei exige um canal de denúncias — ${BRAND.name}`,
  description:
    "Guia ilustrado da base legal: Lei 14.457/2022, NR-1 e Lei Anticorrupção. O que sua empresa é obrigada a ter, desde quando e o que acontece se não cumprir.",
};

const COMECAR = "/comecar";
const DEMO = "/demo";

// Conteúdo ancorado em docs/nr1-ancoras-legais.md — precisão de linguagem:
// quem exige literalmente "canal de denúncias" é a Lei 14.457/2022; a NR-1
// exige "procedimentos para recebimento e acompanhamento de denúncias".

const EXIGENCIAS = [
  {
    ico: "⚖",
    lei: "Lei 14.457/2022 — art. 23",
    title: "Canal de denúncias obrigatório",
    body: "Empresas com CIPA devem adotar um canal de denúncias e procedimentos de recebimento e acompanhamento, para prevenir e combater o assédio sexual e outras formas de violência — garantido o anonimato de quem denuncia.",
  },
  {
    ico: "🛡",
    lei: "NR-1 — item 1.4.1.1 (Portaria MTP 4.219/2022)",
    title: "Procedimentos com anonimato garantido",
    body: "A norma exige regras de conduta amplamente divulgadas, procedimentos para recebimento, acompanhamento e apuração de denúncias — com anonimato — e ações de capacitação a cada 12 meses, em todos os níveis da empresa.",
  },
  {
    ico: "🧠",
    lei: "NR-1 — item 1.5.3.1.4 (GRO/PGR)",
    title: "Riscos psicossociais sob fiscalização",
    body: "O gerenciamento de riscos ocupacionais passou a abranger os fatores psicossociais relacionados ao trabalho. O tratamento documentado dos relatos é insumo direto dessa gestão — e evidência perante o auditor-fiscal.",
  },
  {
    ico: "🏛",
    lei: "Lei 12.846/2013 (Anticorrupção)",
    title: "Canal no programa de integridade",
    body: "Entre os parâmetros de avaliação de um programa de integridade estão canais de denúncia abertos e mecanismos de proteção ao denunciante. Ter o canal atenua sanções e conta pontos em licitações e grandes contratos.",
  },
];

const TIMELINE = [
  {
    date: "Set/2022",
    title: "Lei 14.457/2022 publicada",
    body: "Nasce o Programa Emprega + Mulheres. As empresas com CIPA tiveram 180 dias para se adequar — o prazo venceu em março de 2023.",
  },
  {
    date: "Mar/2023",
    title: "Exigências em vigor",
    body: "Desde então, canal de denúncias e procedimentos de acompanhamento são obrigação corrente, não projeto futuro.",
  },
  {
    date: "Mai/2025",
    title: "NR-1 atualizada",
    body: "Alterações da Portaria MTE 1.419/2024 passam a valer, consolidando os fatores psicossociais no gerenciamento de riscos.",
  },
  {
    date: "26/05/2026",
    title: "Fiscalização dos riscos psicossociais",
    body: "Começa a fiscalização do item 1.5 (GRO) com riscos psicossociais — o auditor pode pedir evidência de como sua empresa recebe e trata relatos.",
    highlight: true,
  },
];

const RISCOS = [
  {
    ico: "📋",
    title: "Autuação e multa do Ministério do Trabalho",
    body: "O descumprimento de norma regulamentadora sujeita a empresa a autuação e multas administrativas na fiscalização trabalhista.",
  },
  {
    ico: "⚠",
    title: "Passivo trabalhista agravado",
    body: "Em ações de assédio ou dano moral, a ausência de canal e de tratamento documentado pesa contra a empresa — não há como demonstrar diligência.",
  },
  {
    ico: "📉",
    title: "Pontos perdidos com clientes e licitações",
    body: "Programas de integridade são avaliados na Lei Anticorrupção, na Lei 14.133/2021 e por grandes contratantes. Sem canal, sua empresa perde competitividade.",
  },
];

const CHECKLIST = [
  {
    exigencia: "Receber e acompanhar denúncias, com apuração",
    entrega: "Protocolo, senha e chat por caso; status, notas internas e comitê responsável no painel.",
  },
  {
    exigencia: "Garantir o anonimato de quem denuncia",
    entrega: "Anonimato por desenho: sem IP, sem cadastro, sem metadados que identifiquem a pessoa.",
  },
  {
    exigencia: "Manter o devido registro do tratamento",
    entrega: "Trilha de auditoria completa e relatório de conformidade pronto para a fiscalização.",
  },
  {
    exigencia: "Divulgar amplamente as regras e o canal",
    entrega: "Kit de divulgação com link, QR code e cartaz para imprimir.",
  },
  {
    exigencia: "Capacitar a equipe a cada 12 meses",
    entrega: "Obrigação da empresa (treinamentos internos) — o canal fornece a evidência do tratamento, e o relatório apoia essa prestação de contas.",
  },
];

export default function BaseLegalPage() {
  return (
    <div className="lp">
      <nav className="lp-nav">
        <div className="lp-nav-inner">
          <Link href="/" className="brand-mark">
            <BrandMark />
          </Link>
          <div className="lp-nav-links">
            <Link href="/#precos">Preços</Link>
            <Link href={DEMO}>Demonstração</Link>
            <Link className="btn btn-beacon" href={COMECAR}>
              Começar grátis
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <header className="lp-hero" style={{ paddingBottom: 46 }}>
        <div className="lp-section">
          <div style={{ maxWidth: 720 }}>
            <span className="eyebrow" style={{ color: "var(--beacon)" }}>
              Guia da base legal
            </span>
            <h1 style={{ marginTop: 10 }}>
              Entenda por que sua empresa é{" "}
              <span className="hl">obrigada</span> a ter um canal de denúncias
            </h1>
            <p className="lp-lede" style={{ maxWidth: "48ch" }}>
              Três normas se somam: a Lei 14.457/2022, a NR-1 e a Lei
              Anticorrupção. Este guia mostra o que cada uma exige, desde
              quando, e o que acontece com quem não cumpre.
            </p>
          </div>
        </div>
      </header>

      {/* QUEM É OBRIGADO */}
      <section className="lp-section">
        <div className="bl-callout">
          <div className="bl-callout-ico" aria-hidden="true">
            🏢
          </div>
          <div>
            <h2 style={{ marginTop: 0 }}>Quem é obrigado?</h2>
            <p style={{ marginBottom: 8 }}>
              As exigências valem para <strong>empresas com CIPA</strong> — em
              regra, estabelecimentos a partir de 20 empregados, conforme o
              grau de risco (NR-5). E atenção a um detalhe do porte que costuma confundir:
            </p>
            <p className="muted" style={{ marginBottom: 0 }}>
              a dispensa do PGR para MEI e pequenas empresas de baixo risco
              (NR-1, seção 1.8) <strong>não dispensa</strong> os procedimentos
              de denúncia do item 1.4.1.1 — eles valem para qualquer porte com
              CIPA.
            </p>
          </div>
        </div>
      </section>

      {/* O QUE CADA NORMA EXIGE */}
      <section className="lp-band">
        <div className="lp-section">
          <div className="lp-section-head">
            <span className="eyebrow">O que a lei diz</span>
            <h2>Quatro exigências, três normas</h2>
            <p>
              Cada card traz a norma e o artigo — para você conferir na fonte,
              não confiar na nossa palavra.
            </p>
          </div>
          <div className="lp-grid lp-grid-2">
            {EXIGENCIAS.map((e) => (
              <article className="feat" key={e.title}>
                <div className="feat-ico" aria-hidden="true">
                  {e.ico}
                </div>
                <span className="law-tag">{e.lei}</span>
                <h3 style={{ marginTop: 8 }}>{e.title}</h3>
                <p>{e.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* LINHA DO TEMPO */}
      <section className="lp-section">
        <div className="lp-section-head">
          <span className="eyebrow">Desde quando</span>
          <h2>A obrigação não é futura — já está valendo</h2>
          <p>
            O prazo de adequação da Lei 14.457/2022 venceu em 2023. A novidade
            de 2026 é a fiscalização dos riscos psicossociais.
          </p>
        </div>
        <ol className="bl-timeline">
          {TIMELINE.map((t) => (
            <li
              key={t.date}
              className={t.highlight ? "bl-timeline-highlight" : undefined}
            >
              <span className="bl-timeline-date">{t.date}</span>
              <h3>{t.title}</h3>
              <p>{t.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* O QUE ACONTECE SE NÃO CUMPRIR */}
      <section className="lp-band-paper">
        <div className="lp-section">
          <div className="lp-section-head">
            <span className="eyebrow">E se não cumprir?</span>
            <h2>O custo de não ter canal</h2>
          </div>
          <div className="lp-grid">
            {RISCOS.map((r) => (
              <article className="feat" key={r.title}>
                <div className="feat-ico" aria-hidden="true">
                  {r.ico}
                </div>
                <h3>{r.title}</h3>
                <p>{r.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* TESTE DE OBRIGATORIEDADE — o mesmo quiz do /diagnostico */}
      <section className="lp-section" id="teste">
        <div className="lp-section-head">
          <span className="eyebrow">Teste em 1 minuto</span>
          <h2>E a sua empresa — é obrigada?</h2>
          <p>
            Responda 3 perguntas e receba a resposta na hora, com base nas
            normas acima. Nada é enviado: a análise acontece no seu navegador.
          </p>
        </div>
        <div style={{ maxWidth: 760, margin: "0 auto" }}>
          <Quiz />
        </div>
      </section>

      {/* EXIGÊNCIA -> ENTREGA */}
      <section className="lp-section">
        <div className="lp-section-head">
          <span className="eyebrow">Na prática</span>
          <h2>O que a lei exige × o que o {BRAND.name} entrega</h2>
          <p>
            Transparência inclusive no que é papel da empresa — como a
            capacitação anual da equipe.
          </p>
        </div>
        <div className="bl-check">
          {CHECKLIST.map((c) => (
            <div className="bl-check-row" key={c.exigencia}>
              <div className="bl-check-req">
                <span aria-hidden="true">§</span> {c.exigencia}
              </div>
              <div className="bl-check-res">
                <span aria-hidden="true">✓</span> {c.entrega}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="lp-band">
        <div className="lp-section">
          <div className="lp-cta">
            <span className="eyebrow">Regularize hoje</span>
            <h2>Seu canal no ar em minutos, com 7 dias grátis</h2>
            <p>
              R$ 147/mês para empresas com até 2000 colaboradores, sem cartão
              para testar. A conformidade vira um entregável: canal, trilha de auditoria e
              relatório pronto para a fiscalização.
            </p>
            <div className="lp-cta-actions">
              <Link className="btn btn-beacon" href={COMECAR}>
                Começar grátis
              </Link>
              <Link className="btn btn-secondary" href={DEMO}>
                Ver demonstração
              </Link>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter note="Este guia é informativo e não substitui aconselhamento jurídico. Fontes: Lei 14.457/2022, NR-01 (texto atualizado, MTE), Lei 12.846/2013 e Lei 14.133/2021." />
    </div>
  );
}
