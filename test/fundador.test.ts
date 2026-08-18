import assert from "node:assert/strict";
import test from "node:test";

import {
  ehCondicaoDeFundador,
  interpretarPrecoDeFundador,
  ehPrecoDeFundadorValido,
  mensalidadeParaSoma,
  precosVigentes,
  reajusteDeFundadorLiberado,
  resumoCondicaoDeFundador,
  PRECO_FUNDADOR_MIN,
  PRECO_FUNDADOR_MAX,
} from "../src/lib/billing/assinatura";
import { PRICE_TIERS, ANNUAL_MONTHS_CHARGED } from "../src/lib/billing/plans";

// Condição de fundador (docs/trafego/carta-fundador.md): 90 dias sem cobrança,
// depois R$ 49/mês sem reajuste por 24 meses. O preço vale independentemente
// da faixa e NÃO expira com a data — passada ela, só o reajuste pelo IPCA fica
// liberado, e ele é ato manual.

const NOW = new Date("2026-08-18T12:00:00Z");

function empresa(o: {
  headcount?: number | null;
  founderMonthlyPrice?: number | null;
  founderPriceUntil?: Date | null;
}) {
  return {
    headcount: o.headcount === undefined ? 99 : o.headcount,
    founderMonthlyPrice: o.founderMonthlyPrice ?? null,
    founderPriceUntil: o.founderPriceUntil ?? null,
  };
}

test("precosVigentes: sem condição de fundador, é o preço da faixa", () => {
  assert.deepEqual(precosVigentes(empresa({ headcount: 99 })), {
    mensal: 99,
    anual: 99 * ANNUAL_MONTHS_CHARGED,
  });
  assert.deepEqual(precosVigentes(empresa({ headcount: 19 })), {
    mensal: 49,
    anual: 490,
  });
  // Sem headcount (cadastros antigos): menor faixa, como o resto do sistema.
  assert.equal(precosVigentes(empresa({ headcount: null }))?.mensal, 49);
});

test("precosVigentes: enterprise não tem preço self-service", () => {
  assert.equal(precosVigentes(empresa({ headcount: 5000 })), null);
});

test("precosVigentes: a condição de fundador substitui a faixa", () => {
  const e = empresa({ headcount: 99, founderMonthlyPrice: 49 });
  assert.deepEqual(precosVigentes(e), {
    mensal: 49,
    anual: 49 * ANNUAL_MONTHS_CHARGED,
  });
});

test("precosVigentes: crescer de porte não tira a condição — é o que a carta promete", () => {
  const maiorFaixa = PRICE_TIERS[PRICE_TIERS.length - 1].monthly;
  const cresceu = empresa({ headcount: 1999, founderMonthlyPrice: 49 });
  assert.notEqual(maiorFaixa, 49);
  assert.equal(precosVigentes(cresceu)?.mensal, 49);
  // Inclusive acima do teto do self-service: com preço registrado, o valor é
  // conhecido e a empresa não cai na proposta dedicada.
  const enterprise = empresa({ headcount: 5000, founderMonthlyPrice: 49 });
  assert.equal(precosVigentes(enterprise)?.mensal, 49);
});

test("precosVigentes: passado o prazo, o preço continua — só o reajuste fica liberado", () => {
  const vencida = empresa({
    headcount: 99,
    founderMonthlyPrice: 49,
    founderPriceUntil: new Date("2026-01-01T12:00:00Z"),
  });
  assert.equal(precosVigentes(vencida)?.mensal, 49);
  assert.equal(reajusteDeFundadorLiberado(vencida, NOW), true);

  const emVigor = empresa({
    headcount: 99,
    founderMonthlyPrice: 49,
    founderPriceUntil: new Date("2028-09-12T12:00:00Z"),
  });
  assert.equal(reajusteDeFundadorLiberado(emVigor, NOW), false);
  // Sem data registrada nunca cobra nada de quem cuida do programa.
  assert.equal(
    reajusteDeFundadorLiberado(empresa({ founderMonthlyPrice: 49 }), NOW),
    false,
  );
  // Sem condição, não há reajuste de fundador a liberar.
  assert.equal(reajusteDeFundadorLiberado(empresa({}), NOW), false);
});

test("ehPrecoDeFundadorValido: rede contra dedo escorregado", () => {
  assert.equal(ehPrecoDeFundadorValido(49), true);
  assert.equal(ehPrecoDeFundadorValido(PRECO_FUNDADOR_MIN), true);
  assert.equal(ehPrecoDeFundadorValido(PRECO_FUNDADOR_MAX), true);
  assert.equal(ehPrecoDeFundadorValido(PRECO_FUNDADOR_MAX + 1), false);
  assert.equal(ehPrecoDeFundadorValido(0), false);
  assert.equal(ehPrecoDeFundadorValido(-49), false);
  assert.equal(ehPrecoDeFundadorValido(49.9), false);
  assert.equal(ehPrecoDeFundadorValido(NaN), false);
  assert.equal(ehPrecoDeFundadorValido("49"), false);
  assert.equal(ehPrecoDeFundadorValido(null), false);
  // Um valor inválido gravado no banco não vira preço: a empresa volta à faixa
  // em vez de ser cobrada por lixo.
  const suja = {
    headcount: 99,
    founderMonthlyPrice: 0,
    founderPriceUntil: null,
  };
  assert.equal(ehCondicaoDeFundador(suja), false);
  assert.equal(precosVigentes(suja)?.mensal, 99);
});

test("interpretarPrecoDeFundador: o que vem do formulário só vira preço se for inteiro ASCII", () => {
  // Aceita
  assert.equal(interpretarPrecoDeFundador("49"), 49);
  assert.equal(interpretarPrecoDeFundador(" 49 "), 49);
  assert.equal(interpretarPrecoDeFundador("049"), 49);
  assert.equal(interpretarPrecoDeFundador("1"), 1);
  assert.equal(interpretarPrecoDeFundador("9999"), 9999);
  // Recusa: fora da faixa, formato ou tipo. Number() aceitaria vários destes.
  for (const hostil of [
    "",
    " ",
    "0",
    "00000",
    "10000",
    "99999",
    "-1",
    "+49",
    "49.5",
    "49,5",
    "1e3",
    "0x31",
    "  ",
    "R$ 49",
    "٤٩", // dígitos árabe-índicos
    "４９", // fullwidth
    "Infinity",
    "NaN",
    null,
    undefined,
    49,
    { valueOf: () => 49 },
  ]) {
    assert.equal(
      interpretarPrecoDeFundador(hostil as unknown),
      null,
      `deveria recusar ${JSON.stringify(String(hostil))}`,
    );
  }
});

test("mensalidadeParaSoma: MRR usa o que a empresa paga; enterprise entra pela maior faixa", () => {
  assert.equal(mensalidadeParaSoma(empresa({ headcount: 99 })), 99);
  assert.equal(
    mensalidadeParaSoma(empresa({ headcount: 99, founderMonthlyPrice: 49 })),
    49,
  );
  assert.equal(
    mensalidadeParaSoma(empresa({ headcount: 5000 })),
    PRICE_TIERS[PRICE_TIERS.length - 1].monthly,
  );
});

test("resumoCondicaoDeFundador: uma linha para o backoffice e para o cliente", () => {
  assert.equal(resumoCondicaoDeFundador(empresa({}), NOW), null);
  assert.equal(
    resumoCondicaoDeFundador(
      empresa({
        founderMonthlyPrice: 49,
        founderPriceUntil: new Date("2028-09-12T12:00:00Z"),
      }),
      NOW,
    ),
    "Fundador — R$ 49/mês, sem reajuste até 12/09/2028",
  );
  assert.equal(
    resumoCondicaoDeFundador(
      empresa({
        founderMonthlyPrice: 49,
        founderPriceUntil: new Date("2026-01-05T12:00:00Z"),
      }),
      NOW,
    ),
    "Fundador — R$ 49/mês, reajuste liberado desde 05/01/2026",
  );
  assert.equal(
    resumoCondicaoDeFundador(empresa({ founderMonthlyPrice: 49 }), NOW),
    "Fundador — R$ 49/mês, sem prazo de reajuste registrado",
  );
});
