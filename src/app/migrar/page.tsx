import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { STARTING_MONTHLY_PRICE } from "@/lib/billing/plans";
import { TRIAL_DIAS_TOTAIS } from "@/lib/billing/assinatura";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";

export const metadata: Metadata = {
  title: `Trocar de canal de denúncias — ${BRAND.name}`,
  description:
    "Como é a troca de fornecedor de canal de denúncias: o novo canal no ar em minutos, 30 dias grátis rodando em paralelo com o atual, e o que fazer com os casos abertos. Sem projeto de migração e sem proposta comercial.",
};

// Página para quem JÁ TEM canal e quer trocar (docs/concorrencia-aliant-site.md
// §5.1, item 3): nomeia as dores de quem sai de um canal tradicional — as
// mesmas que os clientes dos incumbentes relatam — e descreve a troca honesta:
// paralelo nos 30 dias grátis, divulgação do endereço novo e NENHUMA promessa
// de importar histórico (relato é cifrado; o formato é de cada fornecedor).
// Copy segue docs/trafego/copy-sem-parecer-juridico.md.

const DORES = [
  {
    ico: "✉",
    title: "A tratativa vaza para o e-mail",
    body: "Parte do caso vive fora da ferramenta — anexos numa caixa de entrada, decisões numa thread. Na hora de demonstrar o tratamento, o histórico está espalhado.",
    aqui: "Aqui, notas, respostas e mudanças de status ficam no caso, com trilha de auditoria.",
  },
  {
    ico: "▤",
    title: "Relatório que não se sustenta",
    body: "Números sem trilha por trás não respondem à pergunta \"quem fez o quê, e quando\".",
    aqui: "Aqui, o relatório sai do painel com a trilha completa — só metadados, sem expor relato.",
  },
  {
    ico: "◎",
    title: "Canal que ninguém usa",
    body: "Sem divulgação constante, o canal existe no contrato e não existe no dia a dia — e relato que não chega não protege ninguém.",
    aqui: "Aqui, o painel traz link, QR code e cartaz prontos para divulgar onde a equipe está.",
  },
  {
    ico: "R$",
    title: "Custo e contrato opacos",
    body: "Preço sob cotação na entrada e reajuste surpresa na renovação — sem ter como comparar.",
    aqui: `Aqui, o preço é público: a partir de R$ ${STARTING_MONTHLY_PRICE}/mês, por faixa de colaboradores, tudo incluído.`,
  },
];

const PASSOS_TROCA = [
  {
    title: "Crie o canal novo e rode em paralelo",
    body: `Cadastro com CNPJ, no ar em minutos. Os ${TRIAL_DIAS_TOTAIS} dias grátis não pedem cartão — o canal atual continua no ar enquanto você compara os dois.`,
  },
  {
    title: "Divulgue o endereço novo",
    body: "Link, QR code e cartaz prontos no painel. Comunique nos mesmos lugares de sempre — mural, intranet, holerite — e oriente: relatos novos entram pelo endereço novo.",
  },
  {
    title: "Encerre o antigo no seu tempo",
    body: "Conclua os casos abertos lá e peça ao fornecedor atual a exportação do seu histórico antes de encerrar o contrato. Daqui em diante, cada relato nasce com protocolo, trilha e relatório.",
  },
];

const FAQ_TROCA = [
  {
    q: "Dá para importar os casos do canal atual?",
    a: "Não — e é deliberado, não limitação escondida. Relatos são dados sensíveis cifrados, o formato de exportação é de cada fornecedor, e transportar esse acervo entre sistemas multiplicaria o risco de exposição exatamente do que o canal existe para proteger. O caminho que recomendamos: conclua os casos abertos no canal atual, peça a ele a exportação do seu histórico antes de encerrar o contrato, e comece aqui com a trilha limpa desde o primeiro relato.",
  },
  {
    q: "Posso testar sem desligar o canal atual?",
    a: `Sim — a troca foi desenhada para isso. Os ${TRIAL_DIAS_TOTAIS} dias grátis não pedem cartão nem dado de pagamento: o FarolSeguro roda em paralelo, você compara os dois no dia a dia e decide. Nada é debitado, e não há formulário de qualificação no caminho.`,
  },
  {
    q: "O que dizemos aos colaboradores?",
    a: "Que o canal mudou de endereço — e onde encontrar o novo. O painel traz o material pronto (link, QR code, cartaz). Vale repetir a orientação nas semanas seguintes: divulgação recorrente é o que faz canal ser usado, e é também o momento de lembrar que casos já abertos continuam sendo acompanhados no canal antigo até a conclusão.",
  },
  {
    q: "Quanto custa?",
    a: `O preço é público, por faixa de colaboradores — somados os de matriz e filiais, num contrato único: a partir de R$ ${STARTING_MONTHLY_PRICE}/mês, com tudo incluído — categorias, anonimato, chat, trilha e relatório. Sem cotação, sem proposta comercial e sem reunião obrigatória. A tabela completa está na página inicial, na seção de preços.`,
  },
];

export default function MigrarPage() {
  return (
    <div className="lp">
      <SiteNav />

      {/* HERO */}
      <header className="lp-hero" style={{ paddingBottom: 46 }}>
        <div className="lp-section">
          <div style={{ maxWidth: 720 }}>
            <span className="eyebrow" style={{ color: "var(--beacon)" }}>
              Troca de fornecedor
            </span>
            <h1 style={{ marginTop: 10 }}>
              Já tem canal? A troca começa com{" "}
              <span className="hl">o novo já no{"\u00A0"}ar</span>
            </h1>
            <p className="lp-lede" style={{ maxWidth: "52ch" }}>
              Crie o {BRAND.name} em minutos, rode em paralelo com o canal
              atual durante os {TRIAL_DIAS_TOTAIS} dias grátis e decida vendo
              os dois lado a lado — sem projeto de migração e sem proposta
              comercial no caminho.
            </p>
            <div className="lp-hero-cta">
              <Link className="btn btn-beacon" href="/comecar">
                Começar grátis
              </Link>
              <Link className="btn btn-secondary" href="/demo">
                Ver demonstração
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* POR QUE AS EMPRESAS TROCAM */}
      <section className="lp-section">
        <div className="lp-section-head">
          <span className="eyebrow">Por que as empresas trocam</span>
          <h2>
            As dores de quem sai de um{" "}
            <span className="hl">canal tradicional</span>
          </h2>
          <p>
            Se alguma destas é a sua rotina, a troca não é capricho — é
            operação.
          </p>
        </div>
        <div className="lp-grid lp-grid-2">
          {DORES.map((d) => (
            <article className="feat" key={d.title}>
              <div className="feat-ico" aria-hidden="true">
                {d.ico}
              </div>
              <h3>{d.title}</h3>
              <p>{d.body}</p>
              <p className="feat-anchor">{d.aqui}</p>
            </article>
          ))}
        </div>
      </section>

      {/* A TROCA NA PRÁTICA */}
      <section className="lp-band">
        <div className="lp-section">
          <div className="lp-section-head">
            <span className="eyebrow">A troca, na prática</span>
            <h2>
              Três passos, <span className="hl">sem vácuo de cobertura</span>
            </h2>
            <p>
              O canal atual só sai do ar quando o novo já estiver divulgado e
              os casos de lá, concluídos.
            </p>
          </div>
          <div className="lp-steps">
            {PASSOS_TROCA.map((p, i) => (
              <div className="step" key={p.title}>
                <span className="step-n">{String(i + 1).padStart(2, "0")}</span>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* O QUE NÃO PROMETEMOS */}
      <section className="lp-band-paper">
        <div className="lp-section">
          <div className="lp-section-head">
            <span className="eyebrow">Transparência</span>
            <h2>
              O que <span className="hl">não</span> prometemos: importar o seu
              histórico
            </h2>
            <p style={{ maxWidth: "62ch", margin: "0 auto" }}>
              Relatos são dados sensíveis, cifrados, num formato que é de cada
              fornecedor. Prometer importação em um clique seria prometer
              transporte de acervo sigiloso entre sistemas — o tipo de risco
              que um canal de denúncias existe para evitar. O desenho honesto
              da troca é outro: o histórico antigo se conclui no canal antigo
              (peça sua exportação ao fornecedor antes de encerrar o contrato),
              e o novo começa aqui com protocolo, trilha de auditoria e
              relatório desde o primeiro relato.
            </p>
          </div>
        </div>
      </section>

      {/* PERGUNTAS DA TROCA */}
      <section className="lp-section" id="faq-troca">
        <div className="lp-section-head">
          <span className="eyebrow">Perguntas da troca</span>
          <h2>O que todo mundo pergunta antes de trocar</h2>
        </div>
        <div className="lp-faq">
          {FAQ_TROCA.map((item) => (
            <details className="faq-item" key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
        <p className="lp-hero-testlink" style={{ textAlign: "center" }}>
          <Link href="/#precos">Ver a tabela completa de preços →</Link>
        </p>
      </section>

      {/* CTA FINAL */}
      <section className="lp-band">
        <div className="lp-section">
          <div className="lp-cta">
            <span className="eyebrow">Comece pela comparação</span>
            <h2>
              Rode os dois em paralelo e{" "}
              <span className="hl">decida com o novo no ar</span>
            </h2>
            <p>
              {TRIAL_DIAS_TOTAIS} dias grátis, sem cartão e sem formulário de
              qualificação. Se ficar uma dúvida, escreva para{" "}
              <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a>{" "}
              — responde uma pessoa, não um formulário.
            </p>
            <div className="lp-cta-actions">
              <Link className="btn btn-beacon" href="/comecar">
                Começar grátis
              </Link>
              <Link className="btn btn-secondary" href="/demo">
                Ver demonstração
              </Link>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
