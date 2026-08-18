"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { STARTING_MONTHLY_PRICE } from "@/lib/billing/plans";
import { Notice } from "@/components/Notice";

// Diagnóstico honesto: as regras abaixo seguem docs/nr1-ancoras-legais.md.
// - Lei 14.457/2022 (art. 23) + NR-1 1.4.1.1: canal obrigatório para empresas
//   com CIPA (NR-5: em regra, 20+ empregados, conforme o grau de risco).
// - NR-1 1.5.3.1.4: riscos psicossociais no GRO valem para quem tem empregados.
// - Nada é enviado a servidor: a análise roda no navegador do lead.

type Employees = "0" | "1-19" | "20+";
type Channel = "nenhum" | "interno" | "externo";
type Publico = "sim" | "nao";

type Verdict = {
  level: "obrigada" | "recomendada" | "coberta" | "dispensada";
  title: string;
  points: string[];
  ownChannelNote: boolean;
  cta: "comecar" | "demo" | "nenhum";
};

const PROCESSING_STEPS = [
  "Analisando o porte da empresa…",
  "Cruzando com a Lei 14.457/2022…",
  "Verificando as exigências da NR-1…",
  "Preparando a resposta…",
];

function computeVerdict(
  employees: Employees,
  channel: Channel,
  publico: Publico,
): Verdict {
  if (employees === "0") {
    return {
      level: "dispensada",
      title: "Pelo que você respondeu: nenhum empregado CLT hoje",
      points: [
        "Sem empregados CLT não há CIPA. O art. 23 da Lei 14.457/2022 e o item 1.4.1.1 da NR-1 tratam de situações que pressupõem empregados — se a sua operação real for diferente do que você respondeu, confirme com RH/SESMT, contador ou apoio jurídico.",
        "As referências da NR-1 a denúncias e riscos psicossociais vivem dentro do gerenciamento de riscos do trabalho.",
        publico === "sim"
          ? "Na relação com órgãos públicos, a Lei 12.846/2013 trata de programa de integridade e a Lei 14.133/2021 o prevê como critério de desempate em licitações — um canal pode compor esse programa. Aqui é decisão de negócio, e grandes clientes privados costumam pedir o mesmo por política de fornecedores."
          : "A situação muda quando você contratar — aí vale refazer este diagnóstico.",
        "Com transparência: pelas suas respostas, nada aqui indica que você precise contratar o FarolSeguro hoje.",
      ],
      ownChannelNote: false,
      cta: "demo",
    };
  }

  if (channel === "externo") {
    return {
      level: "coberta",
      title: "Pelo que você respondeu: já existe um canal externo",
      points: [
        employees === "20+"
          ? "Com 20 ou mais empregados, o seu porte entra no cálculo da CIPA (NR-5), que depende do grau de risco e do estabelecimento — confirme o enquadramento com RH/SESMT, contador ou apoio jurídico."
          : "Manter um canal apoia as boas práticas da NR-1 e a organização dos relatos, qualquer que seja o porte.",
        "Um canal externo com anonimato real, protocolo, apuração e registro do tratamento cobre o procedimento que as normas descrevem — não importa o fornecedor. Estas três respostas não confirmam conformidade: isso depende de como o canal está desenhado e operado.",
        `O que vale comparar: preço (o nosso é público: a partir de R$ ${STARTING_MONTHLY_PRICE}/mês, por faixa de colaboradores), anonimato verificável e relatório pronto para a fiscalização.`,
      ],
      ownChannelNote: false,
      cta: "demo",
    };
  }

  if (employees === "20+") {
    const points = [
      "Com 20 ou mais empregados, o seu porte entra no cálculo da CIPA (NR-5), que depende do grau de risco e do estabelecimento — confirme com RH/SESMT, contador ou apoio jurídico.",
      "Para quem se enquadra, o art. 23 da Lei 14.457/2022 e o item 1.4.1.1 da NR-1 tratam de canal de denúncias e de procedimentos de recebimento, acompanhamento e apuração, com anonimato. O prazo de adequação da Lei 14.457/2022 venceu em março de 2023. A capacitação anual e o gerenciamento de riscos seguem sendo da empresa.",
      "Desde 26/05/2026 a fiscalização da NR-1 cobre os riscos psicossociais — o auditor pode pedir evidência de como você recebe e trata relatos.",
    ];
    if (channel === "interno") {
      points.push(
        "Seu canal interno (RH, e-mail, urna) costuma precisar de controles adicionais para demonstrar anonimato e registro do tratamento a um auditor.",
      );
    } else {
      points.push(
        "Sem nenhum canal hoje, não existe registro que mostre como os relatos são recebidos e tratados — e é essa demonstração que a fiscalização procura.",
      );
    }
    if (publico === "sim") {
      points.push(
        "Se você contrata com órgãos públicos, a Lei 12.846/2013 trata de programa de integridade e a Lei 14.133/2021 o prevê como critério de desempate em licitações — confirme os requisitos do edital. Grandes clientes privados costumam pedir o mesmo por política de fornecedores.",
      );
    }
    return {
      level: "obrigada",
      title:
        "Pelo que você respondeu: 20 ou mais empregados, sem canal externo",
      points,
      ownChannelNote: true,
      cta: "comecar",
    };
  }

  // 1–19 empregados
  const points = [
    "Com menos de 20 empregados, o cálculo da CIPA depende do grau de risco e do estabelecimento — confirme com RH/SESMT, contador ou apoio jurídico. Este diagnóstico não conclui se a Lei 14.457/2022 alcança a sua empresa.",
    "A NR-1 trata do gerenciamento de riscos psicossociais para quem tem empregados, sob fiscalização desde 26/05/2026 — um canal com registro é uma forma simples de evidenciar esse cuidado, sem substituir o PGR.",
    channel === "interno"
      ? "O canal interno que você já tem (RH, e-mail, urna) dificilmente demonstra anonimato — e, segundo levantamento publicado pela Exame, 48,5% de quem sofreu assédio moral não denuncia por medo de retaliação ou demissão."
      : "Sem nenhum canal, relatos de assédio ou fraude não têm fluxo definido nem registro do que foi feito.",
  ];
  if (publico === "sim") {
    points.push(
      "Se você contrata com órgãos públicos, a Lei 12.846/2013 trata de programa de integridade e a Lei 14.133/2021 o prevê como critério de desempate em licitações — confirme os requisitos do edital. Grandes clientes privados costumam pedir o mesmo por política de fornecedores.",
    );
  }
  return {
    level: "recomendada",
    title: "Pelo que você respondeu: menos de 20 empregados, sem canal externo",
    points,
    ownChannelNote: true,
    cta: "comecar",
  };
}

// Os rótulos são deliberadamente probabilísticos ("possível", "aparente"). O
// texto dos veredictos sempre foi hedgeado, mas o badge era categórico e
// contradizia o próprio texto: um selo "Em conformidade" afirma a situação
// jurídica de uma empresa a partir de três perguntas. Enquadramento provável é
// o que o quiz de fato entrega — e é o que ele deve dizer. Os títulos descrevem
// o cenário respondido ("pelo que você respondeu: …") em vez de anunciar um
// veredito sobre o leitor.
const LEVEL_META: Record<Verdict["level"], { badge: string; cls: string }> = {
  obrigada: {
    badge: "Possível obrigação — confirme",
    cls: "quiz-verdict-obrigada",
  },
  recomendada: {
    badge: "Boa prática recomendada",
    cls: "quiz-verdict-recomendada",
  },
  coberta: {
    badge: "Cobertura aparente — confirme",
    cls: "quiz-verdict-coberta",
  },
  dispensada: {
    badge: "Sem indício de obrigação",
    cls: "quiz-verdict-dispensada",
  },
};

export function Quiz() {
  const [employees, setEmployees] = useState<Employees | null>(null);
  const [channel, setChannel] = useState<Channel | null>(null);
  const [publico, setPublico] = useState<Publico | null>(null);
  const [phase, setPhase] = useState<"form" | "processing" | "done">("form");
  const [step, setStep] = useState(0);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const ready = employees !== null && channel !== null && publico !== null;

  // Animação de processamento: passos a cada 700ms, veredito ao final.
  useEffect(() => {
    if (phase !== "processing") return;
    if (step < PROCESSING_STEPS.length - 1) {
      const t = setTimeout(() => setStep((s) => s + 1), 700);
      return () => clearTimeout(t);
    }
    if (employees === null || channel === null || publico === null) return;
    const t = setTimeout(() => {
      setVerdict(computeVerdict(employees, channel, publico));
      setPhase("done");
    }, 700);
    return () => clearTimeout(t);
  }, [phase, step, employees, channel, publico]);

  useEffect(() => {
    if (phase !== "form") {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [phase]);

  if (phase === "processing") {
    return (
      <div className="card quiz-processing" ref={resultRef}>
        <div className="quiz-spinner" aria-hidden="true" />
        <p aria-live="polite">{PROCESSING_STEPS[step]}</p>
      </div>
    );
  }

  if (phase === "done" && verdict) {
    const meta = LEVEL_META[verdict.level];
    return (
      <div className={`card quiz-verdict ${meta.cls}`} ref={resultRef}>
        <span className="quiz-verdict-badge">{meta.badge}</span>
        <h2>{verdict.title}</h2>
        <ul>
          {verdict.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>

        {verdict.ownChannelNote && (
          <Notice style={{ marginTop: 16 }}>
            <strong>Você pode montar um canal próprio, no seu domínio</strong> —
            nenhuma norma manda contratar uma plataforma; o desenho do
            anonimato, da apuração e do registro é que precisa se sustentar. Mas
            considere: um canal em{" "}
            <strong>domínio externo e independente</strong> é o que transmite
            mais credibilidade e sensação de anonimato a quem denuncia. 48,5% de
            quem sofreu assédio moral não denuncia por medo de retaliação ou
            demissão (Exame) — e um formulário hospedado no site da própria
            empresa alimenta exatamente esse medo.
          </Notice>
        )}

        <div className="lp-cta-actions" style={{ marginTop: 20 }}>
          {verdict.cta === "comecar" && (
            <>
              {/* Era "Regularizar agora": pressupõe que quem leu está
                  irregular — a mesma pressuposição que saiu do "Regularize
                  hoje" da /base-legal. O quiz entrega enquadramento provável,
                  não veredito de irregularidade; o CTA convida à operação. */}
              <Link className="btn btn-beacon" href="/comecar">
                Começar agora — 30 dias grátis
              </Link>
              <Link className="btn btn-secondary" href="/demo">
                Ver demonstração
              </Link>
            </>
          )}
          {verdict.cta === "demo" && (
            <>
              <Link className="btn btn-secondary" href="/demo">
                Conhecer mesmo assim
              </Link>
              <Link className="btn btn-secondary" href="/base-legal">
                Ler a base legal
              </Link>
            </>
          )}
        </div>

        <p style={{ marginTop: 16 }}>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: "8px 14px" }}
            onClick={() => {
              setPhase("form");
              setStep(0);
              setVerdict(null);
            }}
          >
            ← Refazer o teste
          </button>
        </p>
        <p className="muted" style={{ fontSize: "0.85rem", marginBottom: 0 }}>
          Este é um diagnóstico informativo baseado em três perguntas, com
          referência à Lei 14.457/2022, à NR-1 e à NR-5. Ele indica um
          enquadramento provável — não é aconselhamento jurídico e não determina
          quais obrigações se aplicam à sua empresa, o que depende da análise do
          seu caso concreto por RH/SESMT, contador e apoio jurídico próprio.
          Suas respostas não saem do seu navegador.
        </p>
      </div>
    );
  }

  return (
    <form
      className="card"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) {
          setStep(0);
          setPhase("processing");
        }
      }}
    >
      <fieldset className="quiz-q">
        <legend>1. Quantos empregados CLT a empresa tem?</legend>
        {(
          [
            ["0", "Nenhum (só sócios ou PJ)"],
            ["1-19", "De 1 a 19"],
            ["20+", "20 ou mais"],
          ] as [Employees, string][]
        ).map(([value, label]) => (
          <label key={value} className="quiz-opt">
            <input
              type="radio"
              name="employees"
              checked={employees === value}
              onChange={() => setEmployees(value)}
            />{" "}
            {label}
          </label>
        ))}
      </fieldset>

      <fieldset className="quiz-q">
        <legend>
          2. Hoje, como um funcionário faria uma denúncia de assédio ou fraude?
        </legend>
        {(
          [
            ["nenhum", "Não existe um caminho formal"],
            ["interno", "Canal interno: RH, e-mail ou urna da empresa"],
            [
              "externo",
              "Canal externo já contratado (plataforma independente)",
            ],
          ] as [Channel, string][]
        ).map(([value, label]) => (
          <label key={value} className="quiz-opt">
            <input
              type="radio"
              name="channel"
              checked={channel === value}
              onChange={() => setChannel(value)}
            />{" "}
            {label}
          </label>
        ))}
      </fieldset>

      <fieldset className="quiz-q">
        <legend>
          3. A empresa vende para órgãos públicos ou para grandes empresas que
          exigem programa de integridade?
        </legend>
        {(
          [
            ["sim", "Sim, ou pretende vender"],
            ["nao", "Não"],
          ] as [Publico, string][]
        ).map(([value, label]) => (
          <label key={value} className="quiz-opt">
            <input
              type="radio"
              name="publico"
              checked={publico === value}
              onChange={() => setPublico(value)}
            />{" "}
            {label}
          </label>
        ))}
      </fieldset>

      <p style={{ marginTop: 20, marginBottom: 6 }}>
        <button type="submit" className="btn-beacon" disabled={!ready}>
          Ver meu diagnóstico
        </button>
      </p>
      <p className="muted" style={{ fontSize: "0.85rem", marginBottom: 0 }}>
        Suas respostas não são enviadas nem armazenadas — a análise acontece no
        seu navegador.
      </p>
    </form>
  );
}
