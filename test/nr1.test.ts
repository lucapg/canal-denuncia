// Status da fiscalização da NR-1 na landing (src/lib/nr1.ts): antes da data
// de vigência, "Faltam N dias"; a partir dela, "em vigor" com a data por
// extenso. Datas fixas — teste de caracterização escrito antes de mover
// nr1Status() de src/app/page.tsx.
//
// Rodar: node --import tsx --test test/nr1.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import { nr1Status } from "../src/lib/nr1";
import { NR1_ENFORCEMENT_DATE } from "../src/lib/brand";

const DAY = 24 * 60 * 60 * 1000;
const T = NR1_ENFORCEMENT_DATE.getTime(); // 26/05/2026 00:00 -03:00

test("data de vigência: 26 de maio de 2026", () => {
  assert.equal(NR1_ENFORCEMENT_DATE.toISOString(), "2026-05-26T03:00:00.000Z");
});

test("em vigor: no dia e depois", () => {
  const esperado = {
    inForce: true,
    dateLabel: "26 de maio de 2026",
    lead: "Fiscalização da NR-1 (riscos psicossociais) em vigor",
    detail:
      "A fiscalização dos riscos psicossociais começou em 26 de maio de 2026.",
  };
  assert.deepEqual(nr1Status(T), esperado);
  assert.deepEqual(nr1Status(T + 83 * DAY), esperado);
  assert.deepEqual(
    nr1Status(new Date("2026-08-17T15:00:00.000Z").getTime()),
    esperado,
  );
});

test("antes: 'Faltam N dias' com N arredondado (Math.round)", () => {
  assert.deepEqual(nr1Status(T - 30 * DAY), {
    inForce: false,
    dateLabel: "26 de maio de 2026",
    lead: "Faltam 30 dias",
    detail: "A fiscalização da NR-1 começa em 26 de maio de 2026.",
  });
  assert.equal(nr1Status(T - 1 * DAY).lead, "Faltam 1 dias");
  // menos de meio dia antes arredonda para 0 → já conta como em vigor
  assert.equal(nr1Status(T - 0.4 * DAY).inForce, true);
  // mais de meio dia antes: -1 → falta 1 dia
  assert.equal(nr1Status(T - 0.6 * DAY).lead, "Faltam 1 dias");
});

test("sem argumento usa o relógio (hoje já é depois da vigência)", () => {
  assert.equal(nr1Status().inForce, Date.now() >= T);
});
