// src/lib/formato.ts — formatação pt-BR SEMPRE no fuso de Brasília. As
// datas de entrada são instantes UTC escolhidos para expor o bug de fuso que
// existia nas telas sem timeZone: 23:30Z é 20:30 do MESMO dia em Brasília;
// 02:30Z do dia 18 é 23:30 do dia 17. Os resultados não dependem do TZ do
// processo (rodar com TZ=UTC e TZ=America/Sao_Paulo dá o mesmo).
//
// Rodar: node --import tsx --test test/formato.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import {
  fmtBRL,
  fmtData,
  fmtDataCurta,
  fmtDataExtenso,
  fmtDataHora,
  fmtDataHoraMin,
  fmtDuracao,
  fmtNumero,
  fmtPreco,
} from "../src/lib/formato";

const AS_2330Z = new Date("2026-08-17T23:30:00Z"); // 20:30 em Brasília, dia 17
const AS_0230Z = new Date("2026-08-18T02:30:15Z"); // 23:30:15 em Brasília, dia 17

test("fmtData: dia de Brasília, não o do servidor", () => {
  assert.equal(fmtData(AS_2330Z), "17/08/2026");
  // Em UTC já é dia 18; em Brasília ainda é 17.
  assert.equal(fmtData(AS_0230Z), "17/08/2026");
  assert.equal(
    AS_0230Z.toLocaleDateString("pt-BR", { timeZone: "UTC" }),
    "18/08/2026",
  );
});

test("fmtDataCurta / fmtDataExtenso", () => {
  assert.equal(fmtDataCurta(AS_0230Z), "17/08/26");
  assert.equal(fmtDataExtenso(AS_0230Z), "17 de agosto de 2026");
  assert.equal(
    fmtDataExtenso(new Date("2026-05-26T00:00:00-03:00")),
    "26 de maio de 2026",
  );
});

test("fmtDataHora / fmtDataHoraMin: hora de Brasília", () => {
  assert.equal(fmtDataHora(AS_2330Z), "17/08/2026, 20:30:00");
  assert.equal(fmtDataHora(AS_0230Z), "17/08/2026, 23:30:15");
  assert.equal(fmtDataHoraMin(AS_2330Z), "17/08/2026, 20:30");
  assert.equal(fmtDataHoraMin(AS_0230Z), "17/08/2026, 23:30");
});

test("fmtBRL / fmtPreco: inteiro sem centavos, fração com 2 casas", () => {
  assert.equal(fmtBRL(49), "R$ 49");
  assert.equal(fmtBRL(1234.5), "R$ 1.234,50");
  assert.equal(fmtBRL(490 / 12), "R$ 40,83");
  assert.equal(fmtPreco(799), "799");
  assert.equal(fmtPreco(7990 / 12), "665,83");
});

test("fmtNumero: casas máximas opcionais", () => {
  assert.equal(fmtNumero(1234.5678), "1.234,568");
  assert.equal(fmtNumero(1234.5678, 1), "1.234,6");
  assert.equal(fmtNumero(87.4, 0), "87");
  assert.equal(fmtNumero(0.123456, 2), "0,12");
});

test("fmtDuracao: min, h, d", () => {
  assert.equal(fmtDuracao(18 * 60_000), "18 min");
  assert.equal(fmtDuracao(6 * 3_600_000 + 20 * 60_000), "6 h 20 min");
  assert.equal(fmtDuracao(6 * 3_600_000), "6 h");
  assert.equal(fmtDuracao((3 * 24 + 4) * 3_600_000), "3 d 4 h");
  assert.equal(fmtDuracao(2 * 24 * 3_600_000), "2 d");
});
