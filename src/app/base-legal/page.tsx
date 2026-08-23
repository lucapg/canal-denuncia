import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { STARTING_MONTHLY_PRICE } from "@/lib/billing/plans";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import { Quiz } from "../diagnostico/Quiz";

export const metadata: Metadata = {
  title: `Base legal do canal de denúncias: o que cada norma pede — ${BRAND.name}`,
  description:
    "Guia da base legal: o art. 23 da Lei 14.457/2022, o item 1.4.1.1 da NR-1 e os riscos psicossociais no gerenciamento de riscos. O que cada norma pede, desde quando, com as fontes para conferir.",
};

const COMECAR = "/comecar";
const DEMO = "/demo";

// Conteúdo ancorado em docs/nr1-ancoras-legais.md — precisão de linguagem:
// NENHUMA das normas usa "canal de denúncias" (conferido no Planalto em
// 23/08/2026: a palavra "canal" não aparece na Lei 14.457/2022). As duas
// falam em "procedimentos para recebimento e acompanhamento de denúncias";
// o canal é o meio de operá-los — e é assim que a copy trata o termo.

const EXIGENCIAS = [
  {
    ico: "⚖",
    lei: "Lei 14.457/2022 — art. 23",
    fonte: "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/L14457.htm",
    fonteLabel: "Planalto",
    title: "Procedimentos de denúncia obrigatórios",
    body: "As empresas obrigadas a constituir CIPA devem fixar procedimentos para recebimento e acompanhamento de denúncias, para apuração dos fatos, contra o assédio sexual e outras formas de violência — garantido o anonimato da pessoa denunciante. O canal é o meio de operar esses procedimentos.",
  },
  {
    ico: "🛡",
    lei: "NR-1 — item 1.4.1.1 (Portaria MTP 4.219/2022)",
    fonte: "https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/inspecao-do-trabalho/seguranca-e-saude-no-trabalho/ctpp-nrs/nr-1",
    fonteLabel: "gov.br/MTE",
    title: "Procedimentos com anonimato garantido",
    body: "A norma exige regras de conduta amplamente divulgadas, procedimentos para recebimento, acompanhamento e apuração de denúncias — com anonimato — e ações de capacitação a cada 12 meses, em todos os níveis da empresa.",
  },
  {
    ico: "🧠",
    lei: "NR-1 — item 1.5.3.1.4 (GRO/PGR)",
    fonte: "https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/inspecao-do-trabalho/seguranca-e-saude-no-trabalho/ctpp-nrs/nr-1",
    fonteLabel: "gov.br/MTE",
    title: "Riscos psicossociais sob fiscalização",
    body: "O gerenciamento de riscos ocupacionais passou a abranger os fatores psicossociais relacionados ao trabalho. O tratamento documentado dos relatos é insumo direto dessa gestão — e evidência perante o auditor-fiscal.",
  },
  // Regra 3 de docs/trafego/copy-sem-parecer-juridico.md: a 12.846 trata de
  // atos contra a administração pública e só entra no contexto de quem
  // contrata com o poder público. Saiu também "atenua sanções" — é afirmação
  // sobre efeito jurídico, não sobre o que a lei diz.
  {
    ico: "🏛",
    lei: "Lei 12.846/2013 (Anticorrupção)",
    fonte: "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/lei/l12846.htm",
    fonteLabel: "Planalto",
    title: "Quem contrata com o poder público",
    body: "A Lei Anticorrupção trata de atos contra a administração pública. Se a sua empresa contrata com órgãos públicos, os parâmetros de avaliação do programa de integridade incluem canais de denúncia abertos e mecanismos de proteção ao denunciante.",
  },
];

const TIMELINE = [
  {
    date: "Set/2022",
    title: "Lei 14.457/2022 publicada",
    body: "Nasce o Programa Emprega + Mulheres. A lei previu 180 dias para a adequação das medidas — o prazo venceu em março de 2023.",
  },
  {
    date: "Mar/2023",
    title: "Exigências em vigor",
    body: "Desde então, os procedimentos de recebimento e acompanhamento de denúncias são obrigação corrente, não projeto futuro — e o canal é o meio de operá-los.",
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
    body: "A Lei 14.133/2021 prevê programa de integridade como critério de desempate em licitações, e grandes contratantes cobram o mesmo na cadeia de fornecedores. O canal de denúncias é um dos componentes desse programa.",
  },
];

const CHECKLIST = [
  {
    exigencia: "Receber e acompanhar denúncias, com apuração",
    entrega:
      "Protocolo, senha e chat por caso; status, notas internas e comitê responsável no painel.",
  },
  {
    exigencia: "Garantir o anonimato de quem denuncia",
    entrega:
      "Anonimato por desenho: sem IP, sem cadastro, sem metadados que identifiquem a pessoa.",
  },
  {
    exigencia: "Manter o devido registro do tratamento",
    entrega:
      "Trilha de auditoria completa — o registro das tratativas — e relatório de conformidade pronto para a fiscalização.",
  },
  {
    exigencia: "Divulgar amplamente as regras e o canal",
    entrega: "Kit de divulgação com link, QR code e cartaz para imprimir.",
  },
  {
    exigencia: "Capacitar a equipe a cada 12 meses",
    entrega:
      "Obrigação da empresa (treinamentos internos) — o canal fornece a evidência do tratamento, e o relatório apoia essa prestação de contas.",
  },
];

export default function BaseLegalPage() {
  return (
    <div className="lp">
      <SiteNav />

      {/* HERO */}
      <header className="lp-hero" style={{ paddingBottom: 46 }}>
        <div className="lp-section">
          <div style={{ maxWidth: 720 }}>
            <span className="eyebrow" style={{ color: "var(--beacon)" }}>
              Guia da base legal
            </span>
            {/* Frase 4 de docs/trafego/copy-sem-parecer-juridico.md — "sua
                empresa é obrigada" é a afirmação de maior risco do site
                inteiro: conclui a situação jurídica de quem lê, sem conhecer a
                empresa e sem habilitação. O guia passa a mostrar o que cada
                norma diz e devolve a conclusão ao leitor. */}
            <h1 style={{ marginTop: 10 }}>
              O que a lei pede de um canal de denúncias — e{" "}
              <span className="hl">desde quando</span>
            </h1>
            <p className="lp-lede" style={{ maxWidth: "48ch" }}>
              A Lei 14.457/2022 criou a obrigação para empresas com CIPA, e a NR-1 trata
              dos procedimentos de recebimento e acompanhamento, com anonimato
              garantido. Este guia mostra o que cada norma diz, desde quando
              vale e onde conferir na fonte.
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
            {/* O "a partir de 20 empregados" saiu: era glosa nossa sobre a
                NR-5, não está em docs/nr1-ancoras-legais.md e o limiar varia
                com o grau de risco. A nuance do 1.8.5 fica — essa está
                ancorada no texto oficial. */}
            <h2 style={{ marginTop: 0 }}>Isso alcança a sua empresa?</h2>
            <p style={{ marginBottom: 8 }}>
              As medidas estão vinculadas às{" "}
              <strong>empresas obrigadas a constituir CIPA</strong>, o que a
              NR-5 define pelo número de empregados no estabelecimento e pelo
              grau de risco da atividade — dois critérios que mudam caso a caso.
              E há um detalhe do porte que costuma confundir:
            </p>
            <p className="muted" style={{ marginBottom: 0 }}>
              a dispensa do PGR para MEI e pequenas empresas de baixo risco
              (NR-1, item 1.8.5) <strong>não dispensa</strong> os procedimentos
              de denúncia do item 1.4.1.1 — são exigências distintas. Na dúvida
              sobre o seu enquadramento, confirme com apoio jurídico.
            </p>
          </div>
        </div>
      </section>

      {/* O QUE CADA NORMA EXIGE */}
      <section className="lp-band">
        <div className="lp-section">
          <div className="lp-section-head">
            <span className="eyebrow">O que a lei diz</span>
            <h2>Quatro pontos, três normas</h2>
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
                {/* link direto para o texto oficial (URLs verificadas em
                    23/08/2026) — é o que falta em todo o mercado: citar a
                    norma COM a fonte, para o leitor não confiar na nossa
                    palavra. */}
                <p className="feat-anchor" style={{ marginTop: 10 }}>
                  <a
                    href={e.fonte}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Ler na fonte oficial ({e.fonteLabel}) ↗
                  </a>
                </p>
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
          <h2>E no caso da sua empresa?</h2>
          <p>
            Responda 3 perguntas e veja em quais situações previstas nas normas
            acima o seu caso se encaixa. Nada é enviado: a análise acontece no
            seu navegador.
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
            {/* "Regularize hoje" pressupunha que o leitor está irregular —
                mesma família da frase 4. E "a conformidade vira um entregável"
                é o claim que já saiu da home: prometia o resultado jurídico,
                que nem o produto entrega por inteiro (a alínea "c" do 1.4.1.1,
                capacitação anual, é da empresa). O CTA atual é descritivo e não
                infere o enquadramento jurídico do leitor. */}
            <span className="eyebrow">Comece hoje</span>
            <h2>Seu canal no ar em minutos, com 30 dias grátis</h2>
            <p>
              A partir de R$ {STARTING_MONTHLY_PRICE}/mês, conforme o número de
              colaboradores, sem pedir cartão para testar. O que fica com a sua
              empresa: o canal no ar, a trilha de auditoria de cada caso e o
              relatório pronto para apresentar à fiscalização.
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

      <SiteFooter note="Este guia é informativo e não substitui aconselhamento jurídico: a avaliação de quais obrigações se aplicam à sua empresa deve ser feita com apoio jurídico próprio. Fontes: Lei 14.457/2022, NR-01 (texto atualizado, MTE), Lei 12.846/2013 e Lei 14.133/2021." />
    </div>
  );
}
