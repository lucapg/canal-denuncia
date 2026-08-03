import Link from "next/link";
import { BRAND, NR1_ENFORCEMENT_DATE } from "@/lib/brand";
import {
  PRICE_TIERS,
  STARTING_MONTHLY_PRICE,
  ANNUAL_MONTHS_CHARGED,
} from "@/lib/plans";
import { TRIAL_TOTAL_DAYS } from "@/lib/billing";
import { PricingSection } from "@/components/PricingSection";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

// Cadastro self-service com trial de 30 dias grátis — CTA primário do funil.
const COMECAR = "/comecar";
// Jornada guiada, dos dois lados (denunciante x empresa).
const DEMO = "/demo";
const CONTACT = `mailto:${BRAND.contactEmail}?subject=${encodeURIComponent(
  `Quero conhecer o ${BRAND.name}`,
)}`;

function nr1Status() {
  const now = Date.now();
  const day = 1000 * 60 * 60 * 24;
  const diffDays = Math.round((now - NR1_ENFORCEMENT_DATE.getTime()) / day);
  const dateLabel = NR1_ENFORCEMENT_DATE.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  if (diffDays >= 0) {
    return {
      inForce: true,
      dateLabel,
      lead: "Fiscalização da NR-1 (riscos psicossociais) em vigor",
      detail: `A fiscalização dos riscos psicossociais começou em ${dateLabel}.`,
    };
  }
  return {
    inForce: false,
    dateLabel,
    lead: `Faltam ${Math.abs(diffDays)} dias`,
    detail: `A fiscalização da NR-1 começa em ${dateLabel}.`,
  };
}

const DIFERENCIAIS = [
  {
    ico: "R$",
    title: "Você aprova internamente esta semana",
    body: "O preço está publicado aqui, por faixa de colaboradores. Dá para levar o número ao financeiro hoje, sem cotação e sem reunião comercial — enquanto no processo tradicional você ainda estaria marcando a primeira call.",
  },
  {
    ico: "◷",
    title: "Sem projeto de implantação",
    body: "Sem as semanas de projeto dos canais tradicionais: o canal é configurado em minutos e fica pronto assim que a contratação é concluída.",
  },
  {
    ico: "⊘",
    title: "Anonimato verificável",
    body: "Não registramos IP, navegador nem localização — e mostramos na própria tela do relato o que não é coletado.",
  },
  {
    ico: "#",
    title: "Protocolo em toda denúncia",
    body: "Todo relato gera um protocolo e um chat próprio, onde a sua empresa trata e responde. Nenhum relato se perde — a falta de retorno é o principal motivo de descrédito dos canais entre os colaboradores.",
  },
  {
    ico: "⏱",
    title: "Relato em menos de 2 minutos",
    body: "Formulário curto e guiado, sem os 17 campos dos canais tradicionais. Mais colaboradores concluem o relato.",
  },
  {
    ico: "▤",
    title: "Relatório pronto para o auditor",
    body: "Trilha de auditoria e relatório de conformidade prontos para apresentar à fiscalização, sem retrabalho em planilhas.",
  },
  {
    ico: "⊗",
    // A copy nomeia o medo real de quem vai relatar, em vez de descrever a
    // permissão. Descreve só o que a triagem faz de fato (src/lib/screening.ts):
    // bloqueio por NOME e por SETOR citados. Não prometemos "nunca o gestor
    // direto" — o denunciante é anônimo, o sistema não sabe quem é o chefe dele.
    title: "E se a denúncia cair na mão de quem está sendo denunciado?",
    body: "Aqui ela não chega. Quando o relato menciona o nome ou o setor de alguém do comitê, o caso fica invisível para essa pessoa — antes de aparecer na tela dela. Se o relato é sobre o RH, quem é do RH fica de fora. Na dúvida, o sistema bloqueia.",
  },
];

// Resultados de negócio (além da conformidade). Cada card traz a âncora que
// sustenta a afirmação — sem estatística que não temos como comprovar.
const BENEFICIOS = [
  {
    ico: "⚖",
    title: "Menos passivo trabalhista",
    body: "Cada relato tratado vira evidência datada de diligência. Na Justiça do Trabalho ou na fiscalização, a trilha de auditoria mostra quem fez o quê, e quando.",
    anchor: "Trilha de auditoria + relatório de conformidade exportável.",
  },
  {
    ico: "◎",
    title: "Fraudes descobertas mais cedo",
    body: "Denúncias internas são o principal meio de detecção de fraudes nas empresas — na frente de auditorias e controles. Quanto antes o relato chega, menor a perda.",
    anchor: "ACFE, Report to the Nations: ~43% das fraudes são descobertas por denúncias.",
  },
  {
    ico: "◈",
    title: "Pontos em licitações e grandes clientes",
    body: "Programa de integridade conta na nova Lei de Licitações e é exigido por leis estaduais e por grandes empresas na cadeia de fornecedores. Um canal ativo é a base dele.",
    anchor: "Lei 14.133/2021 (critério de desempate; obrigatório em contratos de grande vulto).",
  },
  {
    ico: "☀",
    title: "Clima melhor, gente que fica",
    body: "Quem tem onde relatar com segurança não precisa sair da empresa para se proteger. O canal previne conflitos e apoia a gestão dos riscos psicossociais.",
    anchor: "Suporte direto ao gerenciamento exigido pela NR-1.",
  },
];

const PASSOS = [
  {
    title: "A pessoa relata",
    body: "Sem login, em menos de 2 minutos. Pode ficar anônima ou se identificar — a escolha é dela.",
  },
  {
    title: "Recebe protocolo e senha",
    body: "Exibidos uma única vez. Com eles, acompanha o caso e conversa com o comitê de forma anônima.",
  },
  {
    title: "Sua equipe responde",
    body: "O painel administrativo organiza status, mensagens, notas internas e a trilha de auditoria de cada caso.",
  },
];

const LEIS = [
  {
    tag: "Lei 14.457/2022",
    title: "Assédio e nova CIPA",
    body: "Exige canal de recebimento e apuração de denúncias de assédio e violência. Nosso fluxo já nasce com essas categorias.",
  },
  {
    tag: "NR-1",
    title: "Denúncias e riscos psicossociais",
    body: "O item 1.4.1.1 exige mecanismos de recebimento e tratamento de denúncias com anonimato garantido — inclusive sobre riscos psicossociais. O canal é exatamente esse mecanismo, com registro e evidência do tratamento de cada relato.",
  },
  // Regra 3 de docs/trafego/copy-sem-parecer-juridico.md: a 12.846 trata de
  // atos contra a administração pública. Citá-la solta, numa home que fala com
  // PME, é a confusão comum de blog — e num mercado onde autoridade é o
  // produto, repeti-la nos desqualifica. Só aparece no contexto correto: quem
  // contrata com o poder público.
  {
    tag: "Lei 12.846/2013",
    title: "Quem contrata com o poder público",
    body: "A Lei Anticorrupção trata de atos contra a administração pública. Se a sua empresa contrata com órgãos públicos, o canal é um dos componentes do programa de integridade que ela espera. Corrupção e fraude são categorias nativas do relato.",
  },
];


const FAQ = [
  {
    q: "O anonimato é mesmo garantido?",
    a: "Sim, e você pode verificar. Na tela de relato não coletamos IP, navegador nem localização. Quem denuncia recebe um protocolo e uma senha e nunca precisa se identificar para acompanhar o caso.",
  },
  {
    q: "Precisamos de canal de denúncias por lei?",
    // Reescrita nas versões seguras das frases 1 e 2 de
    // docs/trafego/copy-sem-parecer-juridico.md: cita o que cada norma diz e
    // devolve ao leitor a conclusão sobre o que se aplica a ele. Saíram três
    // coisas: "empresas com CIPA" (interpretação de escopo), a 12.846 fora do
    // contexto de administração pública (regra 3) e o fecho "um único canal
    // atende as três", que era conclusão de conformidade em nome do cliente.
    a: "A Lei 14.457/2022 acrescentou à CLT a obrigação de adotar canal de denúncias e procedimentos de apuração como parte das medidas contra o assédio. O item 1.4.1.1 da NR-1 trata de procedimentos para recebimento e acompanhamento de denúncias, com anonimato garantido, no contexto do gerenciamento de riscos — inclusive os psicossociais. Se a sua empresa também contrata com o poder público, o programa de integridade previsto na Lei 12.846/2013 espera um canal efetivo. Quais dessas obrigações alcançam o seu caso é avaliação jurídica, que depende do porte e da atividade: o FarolSeguro é uma forma de operar esse procedimento, com registro e evidência do tratamento de cada relato.",
  },
  {
    q: "Temos matriz e filiais. Como funciona?",
    a: "Cada CNPJ — matriz ou filial — contrata o seu próprio canal, pela faixa de colaboradores daquele CNPJ. É como as obrigações legais funcionam (por estabelecimento) e mantém o relatório de conformidade de cada unidade separado. No cadastro, o canal já nasce vinculado ao CNPJ informado, com a razão social conferida na Receita Federal.",
  },
  {
    q: "Quanto tempo leva para colocar no ar?",
    a: "Muito pouco. Não há projeto de implantação: a configuração do canal leva minutos e o acesso é liberado assim que a contratação é formalizada — sem integração obrigatória com outros sistemas para começar. Você ainda pode testar tudo nos 30 dias grátis antes de pagar.",
  },
  {
    q: "E se quem denuncia quiser uma resposta?",
    a: "Toda denúncia gera protocolo e um chat próprio do caso. Quem trata e responde por ali é a equipe designada da empresa — o comitê responsável —, sempre pela plataforma e com rastreabilidade completa. Nós entregamos a ferramenta; a resposta é da empresa. É o oposto da falta de retorno que afasta as pessoas dos canais tradicionais.",
  },
  {
    q: "Os valores são finais?",
    a: `Sim. O preço da página é o preço da assinatura, definido pela faixa de colaboradores e cobrado por CNPJ: ${PRICE_TIERS.map((t) => `R$ ${t.monthly}/mês (${t.label})`).join(", ")}. Na oferta anual, em qualquer faixa, você paga ${ANNUAL_MONTHS_CHARGED} meses e usa 12 — o equivalente a 2 meses grátis. E toda assinatura começa com 30 dias grátis, sem pedir cartão — você testa com o canal em produção antes de qualquer pagamento. Empresas com 2000 ou mais colaboradores têm atendimento dedicado: fale conosco.`,
  },
  // Resposta deliberadamente conservadora: enquanto o meio de cobrança não
  // estiver definido e o CNPJ não sair, não prometemos boleto, PIX nem emissão
  // de nota — anunciar meio de pagamento que ainda não existe é o mesmo erro
  // que tiramos do resto do site. O que ela resolve hoje é a objeção real de
  // quem precisa levar a compra ao financeiro e teme que só aceitemos cartão.
  // QUANDO o gateway for contratado e a emissão de NFS-e estiver ativa, esta
  // resposta deve ser substituída pela lista explícita de meios aceitos e pela
  // confirmação de que a nota é emitida — é o que o comprador B2B procura.
  {
    q: "Como funciona o pagamento? Precisa de cartão de crédito?",
    a: "Não para testar. Os 30 dias iniciais não pedem cartão nem qualquer dado de pagamento: você cria o canal, usa em produção e só decide depois. Passado o teste, a cobrança é mensal ou anual, por CNPJ, e a forma de pagamento é combinada com a nossa equipe comercial antes da primeira fatura — nada é debitado automaticamente de você. Se a sua empresa tem um processo interno de cadastro de fornecedor ou de aprovação pelo financeiro, é só nos avisar que acompanhamos o fluxo que vocês já usam.",
  },
  {
    q: "A empresa consegue descobrir quem fez a denúncia?",
    a: "Não — e isso é proposital. Não existe registro de IP, dispositivo ou horário vinculável a uma pessoa, e o acesso ao caso é feito apenas por protocolo e senha, que só o denunciante possui. Nem a empresa nem o FarolSeguro têm como identificar quem relatou, a menos que a própria pessoa decida se identificar no relato.",
  },
  {
    q: "Onde ficam armazenados os dados? É compatível com a LGPD?",
    a: "Os relatos, mensagens e qualquer identificação opcional são criptografados em repouso (AES-256-GCM) e não são compartilhados com terceiros. O canal segue o princípio de minimização da LGPD: só coleta o que o denunciante decide escrever — nada de IP, navegador ou localização.",
  },
  {
    q: "Somos uma empresa pequena, sem equipe de compliance. Serve para nós?",
    a: "É exatamente para você. O painel foi desenhado para quem nunca operou um canal: um único responsável já consegue receber, responder e concluir casos. Se houver comitê, dá para cadastrar mais usuários — cada ação fica registrada em nome de quem a fez.",
  },
  {
    q: "Fornecedores, clientes e terceiros também podem denunciar?",
    a: "Sim. O canal é uma página pública: qualquer pessoa com o link — colaborador, terceirizado, fornecedor ou cliente — pode registrar um relato, do próprio celular e fora da rede da empresa, se preferir.",
  },
  {
    q: "Como provamos à fiscalização que o canal funciona?",
    a: "O painel gera um relatório de conformidade pronto para apresentação: números do período, tempos de resposta, quebra por status e categoria e a trilha de auditoria completa — só metadados, sem expor relato ou identidade de ninguém. A própria geração do relatório fica registrada.",
  },
  {
    q: "Como divulgamos o canal para a equipe?",
    a: "O painel traz o link público pronto para copiar e um QR code para imprimir — refeitório, mural, holerite, intranet. Divulgação recorrente é o que faz canal ser usado, e a página de divulgação orienta onde e quando reforçar.",
  },
  {
    q: "E se alguém usar o canal de má-fé?",
    a: "O envio tem limite de frequência para conter abusos automatizados, e todo relato chega com categoria e protocolo para triagem do comitê. Casos improcedentes podem ser concluídos ou arquivados com justificativa — tudo rastreável na trilha de auditoria, o que também protege a empresa.",
  },
];

export default function Home() {
  const nr1 = nr1Status();

  return (
    <div className="lp">
      {/* NAV */}
      <SiteNav />

      {/* HERO */}
      <header className="lp-hero">
        <div className="lp-hero-inner">
          <div className="lp-hero-grid">
            <div>
              <span className="lp-legal-flag">
                <span className="pulse" aria-hidden="true" />
                {nr1.inForce ? (
                  <>
                    <strong>{nr1.lead}</strong> desde {nr1.dateLabel}
                  </>
                ) : (
                  <>
                    <strong>{nr1.lead}</strong> para a fiscalização da NR-1
                  </>
                )}
              </span>

              {/* H1 outcome-first (padrão da Frase 7 de
                  copy-sem-parecer-juridico.md): descreve o registro que o
                  sistema produz, sem afirmar efeito jurídico. "Perguntarem"
                  sem sujeito — auditor, juiz, cliente grande — quem lê
                  preenche. Atributos de produto descem para o lede. */}
              <h1>
                Se um dia perguntarem o que a sua empresa fez com aquela
                denúncia, <span className="hl">a resposta vai estar
                registrada</span>.
              </h1>
              <p className="lp-lede">
                Canal de denúncias com anonimato verificável, protocolo em
                cada relato e trilha de auditoria de quem fez o quê, e
                quando. Preço público, no ar em minutos, 30 dias grátis para
                testar.
              </p>

              <div className="lp-hero-cta">
                <Link className="btn btn-beacon" href={COMECAR}>
                  Começar grátis
                </Link>
                <Link className="btn btn-secondary" href={DEMO}>
                  Ver demonstração interativa
                </Link>
              </div>
              {/* Etiqueta de preço — o diferencial mais defensável (nenhum
                  concorrente publica preço). Valor vem SEMPRE de plans.ts
                  (STARTING_MONTHLY_PRICE); âncora informativa para #precos,
                  não um terceiro CTA. */}
              <a className="lp-price-tag" href="#precos">
                <span className="lp-price-tag-value">
                  <small>a partir de</small>
                  <strong>
                    R$ {STARTING_MONTHLY_PRICE}
                    <span className="per">/mês</span>
                  </strong>
                </span>
                <span className="lp-price-tag-note">
                  Preço público, sem reunião comercial
                  <span className="sr-only"> — ver tabela de preços</span>
                  <span className="go" aria-hidden="true">
                    →
                  </span>
                </span>
              </a>

              <p className="lp-hero-testlink">
                Não sabe se a sua empresa é obrigada?{" "}
                <Link href="/diagnostico">Faça o teste de 1 minuto →</Link>
              </p>

              {/* Três números-âncora substituindo os bullets de frase — número
                  ancora, frase se esquece. "30" vem de TRIAL_TOTAL_DAYS
                  (src/lib/billing.ts), fonte única do prazo de trial. */}
              <ul className="lp-stats">
                <li>
                  <span className="lp-stats-value">0</span>
                  <span className="lp-stats-label">
                    metadados de identificação
                  </span>
                </li>
                <li>
                  <span className="lp-stats-value">2 min</span>
                  <span className="lp-stats-label">
                    do relato ao protocolo
                  </span>
                </li>
                <li>
                  <span className="lp-stats-value">
                    {TRIAL_TOTAL_DAYS} dias
                  </span>
                  {/* Sem "sem cartão": num rótulo curto, a frase é ambígua e
                      pode ser lida como "o pagamento é por cartão" — e a maior
                      parte das empresas paga por boleto ou faturamento com NF.
                      O benefício de não pedir cartão para testar continua dito
                      por extenso na FAQ e no CTA final, onde há espaço para a
                      nuance. */}
                  <span className="lp-stats-label">grátis para testar</span>
                </li>
              </ul>
            </div>

            {/* Ficha de caso ilustrativa — a janela do painel sob o facho.
                Decorativa: todo o conteúdo essencial está fora dela.
                Formatos reais: protocolo XXXX-XXXX-XXXX (src/lib/protocol.ts,
                alfabeto sem 0/O/1/I), senha-frase de 3 palavras + 2 dígitos,
                status/categoria do enum real (src/lib/constants.ts). */}
            <aside className="lp-hero-mock" aria-hidden="true">
              <div className="case-mock">
                <div className="case-mock-chrome">
                  <span className="mock-dot" />
                  <span className="mock-dot" />
                  <span className="mock-dot" />
                  <span className="case-mock-secure">
                    <svg
                      viewBox="0 0 12 14"
                      width="10"
                      height="12"
                      fill="currentColor"
                    >
                      <path d="M6 0a3.5 3.5 0 0 0-3.5 3.5V5H2a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-.5V3.5A3.5 3.5 0 0 0 6 0Zm2 5H4V3.5a2 2 0 1 1 4 0V5Z" />
                    </svg>
                    Conexão segura
                  </span>
                </div>
                <div className="case-mock-body">
                  <div className="case-mock-head">
                    <div>
                      <span className="case-mock-cat">Assédio moral</span>
                      <p className="case-mock-proto">
                        <code>KM3N-7WQ4-P2XD</code>
                      </p>
                    </div>
                    <span className="badge badge-recebida">Recebida</span>
                  </div>
                  <ul className="case-mock-meta">
                    <li>
                      Denunciante: <strong>Anônimo</strong>
                    </li>
                    <li>Enviada há 14 min</li>
                    <li>Triagem de conflito concluída</li>
                  </ul>
                  <p className="case-mock-excerpt">
                    “Nas reuniões de resultado, quem não bate a meta vem sendo
                    exposto e humilhado na frente de toda a equipe…”
                    <span className="case-mock-caret" />
                  </p>
                  {/* Este cartão é a visão da EMPRESA. A senha de
                      acompanhamento NUNCA aparece aqui: ela é guardada com
                      Argon2 (src/lib/hash.ts) e nem o FarolSeguro consegue
                      lê-la. Mostrar a senha neste mockup dava a entender que a
                      empresa a vê — o oposto do que o produto faz, e um tiro no
                      próprio argumento de anonimato. Agora o bloco afirma a
                      ausência, que é o diferencial. */}
                  <div className="case-mock-access">
                    <span className="case-mock-access-label">
                      Acompanhamento do caso
                    </span>
                    <span>
                      pelo protocolo acima + uma senha que{" "}
                      <strong>só quem relatou tem</strong>
                    </span>
                  </div>
                  <p className="case-mock-note">
                    Prévia ilustrativa — relatos reais são criptografados.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </header>

      {/* DIFERENCIAIS */}
      {/* BENEFÍCIOS — resultado de negócio. Fica logo depois do hero de
          propósito: quem chega de anúncio frio precisa ver o que a empresa
          ganha ANTES de como a ferramenta funciona. */}
      <section className="lp-band" id="beneficios">
        <div className="lp-section">
          <div className="lp-section-head">
            <span className="eyebrow">Por que ter um canal</span>
            <h2>O que a sua empresa ganha</h2>
            <p>
              Cumprir a lei é o ponto de partida. Um canal que funciona devolve
              o investimento em quatro frentes.
            </p>
          </div>
          <div className="lp-grid lp-grid-2">
            {BENEFICIOS.map((b) => (
              <article className="feat" key={b.title}>
                <div className="feat-ico" aria-hidden="true">
                  {b.ico}
                </div>
                <h3>{b.title}</h3>
                <p>{b.body}</p>
                <p className="feat-anchor">{b.anchor}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-section" id="diferenciais">
        <div className="lp-section-head">
          <span className="eyebrow">Por que o {BRAND.name}</span>
          <h2>O que os canais tradicionais não entregam</h2>
          <p>
            As soluções tradicionais são caras, opacas e desenhadas para grandes
            corporações. Invertemos essa lógica em sete pontos.
          </p>
        </div>
        <div className="lp-grid">
          {DIFERENCIAIS.map((f) => (
            <article className="feat" key={f.title}>
              <div className="feat-ico" aria-hidden="true">
                {f.ico}
              </div>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ANONIMATO VERIFICÁVEL — promove o selo de "o que não coletamos" (que
          hoje só vive em /c/[slug], a página do denunciante) para a home, e
          acrescenta a coluna do que fica registrado: é essa segunda coluna
          que responde à pergunta de quem decide a compra — "se não guarda
          nada, o que eu mostro para o auditor?". */}
      <section className="lp-section" id="anonimato">
        <div className="lp-section-head">
          <span className="eyebrow">Anonimato verificável</span>
          <h2>Anonimato que você pode conferir</h2>
          <p>
            A maioria dos canais promete anonimato em contrato. Aqui ele é
            uma consequência da arquitetura: o dado não deixa de ser
            mostrado — ele não chega a existir.
          </p>
        </div>
        <div className="anon-table">
          <div className="anon-col anon-col-no">
            <h3>O que nunca é coletado</h3>
            <ul>
              <li>
                <span className="mark" aria-hidden="true">
                  ✕
                </span>
                Endereço IP
              </li>
              <li>
                <span className="mark" aria-hidden="true">
                  ✕
                </span>
                Navegador e dispositivo
              </li>
              <li>
                <span className="mark" aria-hidden="true">
                  ✕
                </span>
                Localização
              </li>
              <li>
                <span className="mark" aria-hidden="true">
                  ✕
                </span>
                Identidade — a menos que a própria pessoa escolha se
                identificar
              </li>
            </ul>
          </div>
          <div className="anon-col anon-col-yes">
            <h3>O que fica registrado</h3>
            <ul>
              <li>
                <span className="mark" aria-hidden="true">
                  ✓
                </span>
                O protocolo do caso e a senha de acompanhamento, que só o
                denunciante possui
              </li>
              <li>
                <span className="mark" aria-hidden="true">
                  ✓
                </span>
                Os fatos, datas e nomes que o denunciante decidiu escrever
              </li>
              <li>
                <span className="mark" aria-hidden="true">
                  ✓
                </span>
                Os anexos que ele enviou, cifrados em repouso
              </li>
              <li>
                <span className="mark" aria-hidden="true">
                  ✓
                </span>
                As mensagens trocadas no chat do caso
              </li>
              <li>
                <span className="mark" aria-hidden="true">
                  ✓
                </span>
                A trilha de auditoria: quem fez o quê, e quando, do lado da
                empresa
              </li>
            </ul>
          </div>
        </div>
        <p className="anon-close">
          A coluna da esquerda é o que protege quem relata. A da direita é o
          que você apresenta à fiscalização. Nenhuma das duas depende de
          confiar na nossa palavra.
        </p>
      </section>

      {/* COMO FUNCIONA */}
      <section className="lp-band" id="como-funciona">
        <div className="lp-section">
          <div className="lp-section-head">
            <span className="eyebrow">Como funciona</span>
            <h2>Do relato à resposta, em três passos</h2>
            <p>Uma sequência simples para quem denuncia e para quem apura.</p>
          </div>
          <div className="lp-steps">
            {PASSOS.map((p, i) => (
              <div className="step" key={p.title}>
                <span className="step-n">{String(i + 1).padStart(2, "0")}</span>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PAINEL — mockup CSS do dashboard real (evidência, não ilustração) */}
      <section className="lp-section" id="painel">
        <div className="lp-section-head">
          <span className="eyebrow">Por dentro do painel</span>
          <h2>O painel que o auditor vai ver</h2>
          <p>
            Não é ilustração: é o painel real — indicadores, prioridades,
            prazos e a trilha de auditoria de cada caso.
          </p>
        </div>
        <div className="mock-wrap" aria-hidden="true">
          <div className="mock-frame">
            <div className="mock-chrome">
              <span className="mock-dot" />
              <span className="mock-dot" />
              <span className="mock-dot" />
              <span className="mock-url">farolseguro.com.br/admin</span>
            </div>
            <div className="mock-body">
              <div className="mock-kpis">
                <div className="mock-kpi">
                  <strong>12</strong>
                  <span>Denúncias recebidas</span>
                </div>
                <div className="mock-kpi">
                  <strong>5</strong>
                  <span>Casos abertos</span>
                </div>
                <div className="mock-kpi">
                  <strong>1</strong>
                  <span>Aguardando 1ª resposta</span>
                </div>
                <div className="mock-kpi">
                  <strong>4 h</strong>
                  <span>Tempo médio de 1ª resposta</span>
                </div>
              </div>
              <div className="mock-cols">
                <div className="mock-chart">
                  <div className="mock-chart-title">Denúncias por mês</div>
                  <div className="mock-bars">
                    {[34, 22, 46, 40, 62, 88].map((h, i) => (
                      <span key={i} style={{ height: `${h}%` }} />
                    ))}
                  </div>
                </div>
                <div className="mock-list">
                  <div className="mock-row">
                    <code>M4C5-KLJ5</code>
                    <span className="badge badge-analise">Em análise</span>
                    <span className="badge badge-prio-alta">Alta</span>
                  </div>
                  <div className="mock-row">
                    <code>SZEL-S3TR</code>
                    <span className="badge badge-recebida">Recebida</span>
                    <span className="badge badge-sla-danger">
                      Sem resposta há 4 dias
                    </span>
                  </div>
                  <div className="mock-row">
                    <code>799J-GJ7R</code>
                    <span className="badge badge-concluida">Concluída</span>
                    <span className="badge badge-prio-baixa">Baixa</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="mock-chip">
              ⊗ Triagem de conflito ativa — 1 avaliador impedido neste caso
            </div>
          </div>
        </div>
        <p className="muted" style={{ textAlign: "center", marginTop: 18 }}>
          Quer navegar de verdade?{" "}
          <Link href={DEMO}>Abra a demonstração interativa</Link>.
        </p>
      </section>

      {/* FAIXA HUMANA — credibilidade: gente cuidando de gente */}
      <section className="lp-section">
        <div className="lp-photo-band">
          {/* Foto: Pexels (licença livre para uso comercial, sem atribuição) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="lp-photo"
            src="/img/comite-conversa.jpg"
            alt="Duas profissionais conversando em um escritório"
            width={1200}
            height={800}
            loading="lazy"
          />
          <div>
            <span className="eyebrow">Gente cuidando de gente</span>
            <h2>Por trás do canal, pessoas</h2>
            <p>
              Quem relata é protegido pelo anonimato de ponta a ponta. Quem
              apura — o comitê da sua empresa — recebe cada caso organizado,
              com protocolo, prazo e um chat para responder com respeito.
            </p>
            <p>
              O canal não substitui a escuta: ele garante que nenhum relato se
              perca e que cada resposta fique registrada. É assim que a
              confiança se constrói — dos dois lados.
            </p>
          </div>
        </div>
      </section>

      {/* CONFORMIDADE */}
      <section className="lp-section" id="conformidade">
        <div className="lp-section-head">
          <span className="eyebrow">Conformidade legal</span>
          {/* Sem "entregamos conformidade": a alínea c do item 1.4.1.1
              (capacitação periódica) não é coberta pelo produto e o canal
              não substitui o PGR — prometer conformidade integral é falso.
              A H2 descreve o que a seção realmente mostra. */}
          <h2>O que cada norma pede, e o que o canal registra</h2>
          <p>{nr1.detail} Um único canal cobre as três frentes que a lei exige.</p>
        </div>
        <div className="lp-laws">
          {LEIS.map((l) => (
            <article className="law" key={l.tag}>
              <span className="law-tag">{l.tag}</span>
              <h3>{l.title}</h3>
              <p>{l.body}</p>
            </article>
          ))}
        </div>
        <p
          style={{
            textAlign: "center",
            marginTop: 22,
            display: "flex",
            gap: 12,
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          <Link className="btn btn-beacon" href="/diagnostico">
            Minha empresa é obrigada? Faça o teste →
          </Link>
          <Link className="btn btn-secondary" href="/base-legal">
            Entenda a base legal completa
          </Link>
        </p>
      </section>

      {/* PREÇOS */}
      <section className="lp-band-paper" id="precos">
        <div className="lp-section">
          <div className="lp-section-head">
            <span className="eyebrow">Preços</span>
            <h2>Transparente, como deveria ser</h2>
            <p>
              Preço por faixa de colaboradores, publicado aqui no site. Nenhum
              concorrente publica preço — nós publicamos.
            </p>
            <p className="lp-plans-note">
              Tudo incluído: todas as categorias (inclusive assédio e riscos
              psicossociais), anonimato, chat, trilha de auditoria e relatório.
              Sem cobrança extra por usuário ou por denúncia. O preço vale por
              CNPJ: matriz e cada filial contratam o seu próprio canal.
            </p>
          </div>

          <PricingSection comecarHref={COMECAR} contactHref={CONTACT} />
        </div>
      </section>

      {/* COMPARATIVO */}
      <section className="lp-section lp-section-tight">
        <div className="lp-section-head">
          <span className="eyebrow">Comparativo honesto</span>
          <h2>{BRAND.name} x canais tradicionais</h2>
        </div>
        <div className="lp-compare">
          <table>
            <thead>
              <tr>
                <th scope="col"></th>
                <th scope="col" className="col-us">
                  {BRAND.name}
                </th>
                <th scope="col">Canais tradicionais</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Preço</th>
                <td className="col-us mark-yes">
                  Público: a partir de R$ {STARTING_MONTHLY_PRICE}/mês, direto
                  no site
                </td>
                <td className="mark-no">Sob cotação, após contato comercial</td>
              </tr>
              <tr>
                <th scope="row">Prazo de implantação</th>
                <td className="col-us mark-yes">
                  Imediato — canal ativo em minutos
                </td>
                <td className="mark-no">Semanas, com projeto de implantação</td>
              </tr>
              <tr>
                <th scope="row">Porte atendido</th>
                <td className="col-us mark-yes">
                  De PMEs a redes de filiais, com o mesmo produto
                </td>
                <td className="mark-no">Estruturados para grandes contas</td>
              </tr>
              <tr>
                <th scope="row">Anonimato do denunciante</th>
                <td className="col-us mark-yes">
                  Verificável: IP e metadados não são coletados
                </td>
                <td className="mark-no">
                  Declarado em contrato, sem verificação pública
                </td>
              </tr>
              <tr>
                <th scope="row">Conflito de interesse</th>
                <td className="col-us mark-yes">
                  Triagem automática: quem é citado no relato não acessa o caso
                </td>
                <td className="mark-no">
                  Permissões manuais por departamento, quando existem
                </td>
              </tr>
              <tr>
                <th scope="row">Retorno ao denunciante</th>
                <td className="col-us mark-yes">
                  Chat por protocolo, com anonimato preservado
                </td>
                <td className="mark-no">
                  Relatos frequentes de demora e ausência de retorno
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* FAQ */}
      <section className="lp-band-paper" id="faq">
        <div className="lp-section">
          <div className="lp-section-head">
            <span className="eyebrow">Dúvidas</span>
            <h2>Perguntas rápidas</h2>
          </div>
          <div className="lp-faq">
            {FAQ.map((item) => (
              <details className="faq-item" key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="lp-band">
        <div className="lp-section">
          <div className="lp-cta-grid">
            <div className="lp-cta">
              <span className="eyebrow">Comece agora</span>
              <h2>O próximo relato da sua empresa não precisa se perder</h2>
              <p>
                Em minutos o canal está no ar, e a partir daí cada relato tem
                protocolo, resposta registrada e data. São 30 dias grátis, sem
                pedir cartão — você testa com o canal em produção antes de
                decidir. Prefere ver antes? Abra a demonstração e faça um
                relato de teste.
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
            {/* Foto: Pexels (licença livre para uso comercial, sem atribuição) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="lp-photo"
              src="/img/equipe-acordo.jpg"
              alt="Equipe de trabalho fechando um acordo em reunião"
              width={1200}
              height={800}
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* RODAPÉ */}
      <SiteFooter />
    </div>
  );
}
