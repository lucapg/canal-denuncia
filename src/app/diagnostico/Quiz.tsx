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
      title: "Hoje, sua empresa provavelmente NÃO é obrigada",
      points: [
        "Sem empregados CLT não há CIPA — e a obrigação do canal (Lei 14.457/2022, art. 23) vale para empresas com CIPA.",
        "As exigências da NR-1 sobre denúncias e riscos psicossociais também pressupõem empregados.",
        publico === "sim"
          ? "Na relação com órgãos públicos, o programa de integridade é tratado na Lei 12.846/2013 e aparece como critério de desempate na Lei 14.133/2021 — e o canal é um componente dele. Grandes clientes privados costumam exigir o mesmo por política própria de fornecedores. Nos dois casos é escolha de negócio, não obrigação legal sua."
          : "A obrigação nasce quando você contratar — aí vale voltar aqui.",
        "Com transparência: hoje não há obrigação legal que exija o FarolSeguro na sua operação.",
      ],
      ownChannelNote: false,
      cta: "demo",
    };
  }

  if (channel === "externo") {
    return {
      level: "coberta",
      title: "Pelo que você respondeu, a exigência parece já atendida",
      points: [
        employees === "20+"
          ? "Com 20 ou mais empregados, sua empresa em regra tem CIPA — e o canal é obrigatório (Lei 14.457/2022 + NR-1 1.4.1.1)."
          : "Mesmo sem CIPA obrigatória em regra, manter um canal já cobre as boas práticas da NR-1.",
        "Se o seu canal externo garante anonimato real, protocolo, apuração e registro do tratamento, a exigência está atendida — não importa o fornecedor.",
        `O que vale comparar: preço (o nosso é público: a partir de R$ ${STARTING_MONTHLY_PRICE}/mês, por faixa de colaboradores), anonimato verificável e relatório pronto para a fiscalização.`,
      ],
      ownChannelNote: false,
      cta: "demo",
    };
  }

  if (employees === "20+") {
    const points = [
      "Com 20 ou mais empregados, sua empresa em regra é obrigada a constituir CIPA (NR-5, conforme o grau de risco) — confirme com seu contador ou SESMT.",
      "Empresas com CIPA são obrigadas a ter canal de denúncias e procedimentos de recebimento, acompanhamento e apuração, com anonimato garantido (Lei 14.457/2022, art. 23 + NR-1 1.4.1.1). O prazo de adequação venceu em março de 2023.",
      "Desde 26/05/2026 a fiscalização da NR-1 cobre os riscos psicossociais — o auditor pode pedir evidência de como você recebe e trata relatos.",
    ];
    if (channel === "interno") {
      points.push(
        "Seu canal interno (RH, e-mail, urna) só atende a lei se garantir anonimato e registro do tratamento — na prática, é difícil demonstrar isso a um auditor.",
      );
    } else {
      points.push(
        "Sem nenhum canal hoje, não há como demonstrar a um auditor que os relatos são recebidos e tratados — e essa demonstração é o que a fiscalização procura.",
      );
    }
    if (publico === "sim") {
      points.push(
        "Se você contrata com órgãos públicos, o canal é componente do programa de integridade — tratado na Lei 12.846/2013 e previsto como critério de desempate na Lei 14.133/2021. Grandes clientes privados costumam exigir o mesmo por política de fornecedores.",
      );
    }
    return {
      level: "obrigada",
      title: "Sua empresa muito provavelmente É obrigada a ter um canal",
      points,
      ownChannelNote: true,
      cta: "comecar",
    };
  }

  // 1–19 empregados
  const points = [
    "Com menos de 20 empregados, em regra não há CIPA obrigatória (NR-5 — depende do grau de risco; confirme com seu contador ou SESMT). Sem CIPA, o canal da Lei 14.457/2022 não é exigência direta.",
    "Mas a NR-1 continua valendo para quem tem empregados: os riscos psicossociais entraram no gerenciamento de riscos, sob fiscalização desde 26/05/2026 — e um canal com registro é a forma mais simples de evidenciar esse cuidado.",
    channel === "interno"
      ? "O canal interno que você já tem (RH, e-mail, urna) dificilmente garante anonimato demonstrável — e 48,5% de quem sofreu assédio moral não denuncia por medo de retaliação ou demissão (Exame)."
      : "Sem nenhum canal, relatos de assédio ou fraude não têm para onde ir — e costumam virar processo, pedido de demissão ou fiscalização.",
  ];
  if (publico === "sim") {
    points.push(
      "Se você contrata com órgãos públicos, o canal é componente do programa de integridade — tratado na Lei 12.846/2013 e previsto como critério de desempate na Lei 14.133/2021. Grandes clientes privados costumam exigir o mesmo por política de fornecedores — um motivo de negócio, além da prevenção.",
    );
  }
  return {
    level: "recomendada",
    title: "Obrigação direta improvável — mas o canal é recomendado",
    points,
    ownChannelNote: true,
    cta: "comecar",
  };
}

// Os rótulos são deliberadamente probabilísticos ("provável", "aparente"). O
// texto dos veredictos sempre foi hedgeado, mas o badge era categórico e
// contradizia o próprio texto: um selo "Em conformidade" afirma a situação
// jurídica de uma empresa a partir de três perguntas. Enquadramento provável é
// o que o quiz de fato entrega — e é o que ele deve dizer.
const LEVEL_META: Record<Verdict["level"], { badge: string; cls: string }> = {
  obrigada: { badge: "Provável obrigação", cls: "quiz-verdict-obrigada" },
  recomendada: { badge: "Recomendado", cls: "quiz-verdict-recomendada" },
  coberta: { badge: "Provavelmente coberto", cls: "quiz-verdict-coberta" },
  dispensada: {
    badge: "Sem obrigação aparente",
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
            a lei não obriga a contratar uma plataforma, desde que você garanta
            anonimato, apuração e registro. Mas considere: um canal em{" "}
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
                  não veredito de irregularidade. */}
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
          quais obrigações se aplicam à sua empresa, o que depende de análise do
          seu caso concreto. Suas respostas não saem do seu navegador.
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
