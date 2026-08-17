// Card de destaque da página de assinatura (/admin/assinatura) com o TEMPO
// RESTANTE do plano — presente em todos os estados (pedido do Lucas: "quanto
// tempo falta" sempre visível), com barra de progresso do período quando há
// período definido. Números sempre em texto (a cor da barra é reforço, nunca
// a única pista). Função pura: entra a conta e o "agora", sai o que a página
// desenha (StatusCard). As regras de estado (trial vencido, assinatura
// vencida, carência) vêm de ../billing.

import {
  trialExpirado,
  assinaturaVencida,
  rotuloDoCiclo,
  diasAte,
  CARENCIA_DIAS,
  TRIAL_DIAS_TOTAIS,
} from "./assinatura";
import { fmtData } from "../formato";

export type HeroCompany = {
  status: string;
  trialEndsAt: Date | null;
  billingCycle: string | null;
  subscriptionStartedAt: Date | null;
  subscriptionEndsAt: Date | null;
};

export type HeroNivel = "ok" | "atencao" | "critico" | "neutro";

export type Hero = {
  label: string;
  num: string;
  unit?: string;
  when?: string;
  pct?: number; // 0..100: fração DECORRIDA do período
  barLabel?: string;
  nivel: HeroNivel;
  note?: string;
};

const s = (n: number) => (n === 1 ? "" : "s");

// Nota de encaminhamento do GESTOR: ele não tem "abaixo" para renovar (só o
// ADMIN da conta contrata/renova), então qualquer nota vira isto.
const NOTA_GESTOR =
  "A contratação e a renovação são feitas pelo administrador da conta — fale com ele para regularizar.";

export function statusHero(
  company: HeroCompany,
  now: Date,
  // podeOperar é OBRIGATÓRIO (sem default permissivo): quem chama decide pelo papel.
  opts: { podeOperar: boolean },
): Hero {
  const podeOperar = opts.podeOperar;
  const expirado = trialExpirado(company, now);
  const emTrial = company.status === "TRIAL" && !expirado;
  const vencida = assinaturaVencida(company, now);
  const temAdesao =
    company.billingCycle != null && company.subscriptionEndsAt != null;
  const ciclo = rotuloDoCiclo(company.billingCycle);

  let hero: Hero;
  if (emTrial && company.trialEndsAt) {
    const restantes = Math.max(1, diasAte(company.trialEndsAt, now));
    const pct = ((TRIAL_DIAS_TOTAIS - restantes) / TRIAL_DIAS_TOTAIS) * 100;
    hero = {
      label: "Teste grátis",
      num: String(restantes),
      unit: `dia${s(restantes)} restante${s(restantes)}`,
      when: `até ${fmtData(company.trialEndsAt)}`,
      pct,
      barLabel: `Período de teste de ${TRIAL_DIAS_TOTAIS} dias decorrido`,
      nivel: restantes <= 3 ? "critico" : restantes <= 7 ? "atencao" : "ok",
      note: "Contrate agora e não interrompa o acesso ao painel.",
    };
  } else if (expirado && company.trialEndsAt) {
    const ha = Math.max(0, -diasAte(company.trialEndsAt, now));
    hero = {
      label: "Teste grátis encerrado",
      num: "0",
      unit: "dias restantes",
      when: `terminou em ${fmtData(company.trialEndsAt)}${ha > 0 ? ` (há ${ha} dia${s(ha)})` : ""}`,
      pct: 100,
      barLabel: "Período de teste decorrido",
      nivel: "critico",
    };
  } else if (company.status === "SUSPENDED") {
    hero = {
      label: "Assinatura",
      num: "Suspensa",
      when: company.subscriptionEndsAt
        ? `venceu em ${fmtData(company.subscriptionEndsAt)}`
        : undefined,
      nivel: "critico",
    };
  } else if (temAdesao && vencida && company.subscriptionEndsAt) {
    const ha = Math.max(0, -diasAte(company.subscriptionEndsAt, now));
    const bloqueiaEm = CARENCIA_DIAS - ha;
    hero = {
      label: `Assinatura ${ciclo} vencida`,
      num: ha === 0 ? "venceu hoje" : `venceu há ${ha} dia${s(ha)}`,
      when: `em ${fmtData(company.subscriptionEndsAt)}`,
      pct: Math.min(100, (ha / CARENCIA_DIAS) * 100),
      barLabel: `Carência de ${CARENCIA_DIAS} dias decorrida`,
      nivel: "critico",
      note:
        bloqueiaEm > 0
          ? `O painel será bloqueado em ${bloqueiaEm} dia${s(bloqueiaEm)} (carência de ${CARENCIA_DIAS} dias após o vencimento). Renove abaixo para não interromper o acesso.`
          : `A carência de ${CARENCIA_DIAS} dias terminou e o painel está bloqueado — renove abaixo para voltar.`,
    };
  } else if (temAdesao && company.subscriptionEndsAt) {
    const restantes = Math.max(1, diasAte(company.subscriptionEndsAt, now));
    // Início real da vigência; sem registro do início (correção manual, por
    // exemplo), aproxima pelo ciclo para a barra não sumir.
    const inicioAprox = new Date(company.subscriptionEndsAt);
    inicioAprox.setMonth(
      inicioAprox.getMonth() - (company.billingCycle === "ANUAL" ? 12 : 1),
    );
    const inicio = company.subscriptionStartedAt ?? inicioAprox;
    const total = company.subscriptionEndsAt.getTime() - inicio.getTime();
    const pct =
      total > 0
        ? Math.min(
            100,
            Math.max(0, ((now.getTime() - inicio.getTime()) / total) * 100),
          )
        : 0;
    hero = {
      label: `Assinatura ${ciclo}`,
      num: String(restantes),
      unit: `dia${s(restantes)} restante${s(restantes)}`,
      when: `válida até ${fmtData(company.subscriptionEndsAt)}`,
      pct,
      barLabel: "Ciclo de cobrança decorrido",
      nivel: restantes <= 3 ? "critico" : restantes <= 7 ? "atencao" : "ok",
      note:
        company.status === "PAST_DUE"
          ? "Há um pagamento pendente — regularize para evitar a suspensão do painel."
          : undefined,
    };
  } else if (company.status === "ACTIVE") {
    hero = {
      label: "Assinatura ativa",
      num: "Ativa",
      when: "renovação ainda não registrada",
      nivel: "neutro",
      note: "A validade e os dias restantes aparecem aqui assim que a adesão for registrada pelo nosso comercial. Já contratou e não vê a data? Fale com a gente que registramos na hora.",
    };
  } else if (company.status === "PAST_DUE") {
    hero = {
      label: "Assinatura",
      num: "Pagamento pendente",
      nivel: "atencao",
      note: "Regularize para evitar a suspensão do painel.",
    };
  } else {
    hero = {
      label: "Assinatura",
      num: company.status === "CANCELED" ? "Cancelada" : company.status,
      nivel: "neutro",
      note: "Fale com a gente para reativar o seu canal.",
    };
  }
  // GESTOR não tem "abaixo" para renovar: as notas viram o encaminhamento.
  if (!podeOperar && hero.note) {
    hero.note = NOTA_GESTOR;
  }
  return hero;
}
