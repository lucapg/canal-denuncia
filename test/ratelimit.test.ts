import test from "node:test";
import assert from "node:assert/strict";
import {
  LIMITES,
  rateLimit,
  rateLimitBySource,
} from "../src/lib/auth/ratelimit";

test("uma origem que abusa é barrada sozinha; outra origem segue passando", () => {
  const per = { limit: 3, windowMs: 60_000 };
  const ceiling = { limit: 100, windowMs: 60_000 };
  for (let i = 0; i < 3; i++) {
    assert.equal(
      rateLimitBySource("t-acao", "origem-a", per, ceiling).ok,
      true,
    );
  }
  assert.equal(rateLimitBySource("t-acao", "origem-a", per, ceiling).ok, false);
  assert.equal(rateLimitBySource("t-acao", "origem-b", per, ceiling).ok, true);
});

test("o teto global ainda vale quando muitas origens atacam juntas", () => {
  const per = { limit: 10, windowMs: 60_000 };
  const ceiling = { limit: 5, windowMs: 60_000 };
  for (let i = 0; i < 5; i++) {
    assert.equal(
      rateLimitBySource("t-teto", `origem-${i}`, per, ceiling).ok,
      true,
    );
  }
  const r = rateLimitBySource("t-teto", "origem-nova", per, ceiling);
  assert.equal(r.ok, false);
  assert.ok(r.retryAfterSec > 0);
});

test("bucket vencido reabre a janela", async () => {
  assert.equal(rateLimit("t-janela", 1, 20).ok, true);
  assert.equal(rateLimit("t-janela", 1, 20).ok, false);
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(rateLimit("t-janela", 1, 20).ok, true);
});

// Trava a tabela de limites: cada número aqui é uma decisão de segurança
// (quantas tentativas de login, de troca de senha, de relato…). Mudar um
// limite exige mudar este teste de propósito — não acontece por descuido numa
// refatoração. Formato: { porOrigem, teto } para os que usam limitarPorOrigem;
// { limit, windowMs } para os que usam rateLimit com sufixo próprio.
test("tabela LIMITES: os números são os esperados", () => {
  assert.deepEqual(LIMITES, {
    login: {
      porOrigem: { limit: 10, windowMs: 60_000 },
      teto: { limit: 600, windowMs: 60_000 },
    },
    "login:acct": { limit: 20, windowMs: 600_000 },
    "pwreset-request": {
      porOrigem: { limit: 3, windowMs: 60_000 },
      teto: { limit: 60, windowMs: 60_000 },
    },
    "pwreset-confirm": {
      porOrigem: { limit: 10, windowMs: 60_000 },
      teto: { limit: 300, windowMs: 60_000 },
    },
    pwchange: {
      porOrigem: { limit: 5, windowMs: 60_000 },
      teto: { limit: 300, windowMs: 60_000 },
    },
    "pwchange:acct": { limit: 5, windowMs: 600_000 },
    "pwchange-confirm": {
      porOrigem: { limit: 10, windowMs: 60_000 },
      teto: { limit: 300, windowMs: 60_000 },
    },
    checkout: { limit: 3, windowMs: 60_000 },
    "relatorio-impressao": { limit: 10, windowMs: 60_000 },
    signup: {
      porOrigem: { limit: 3, windowMs: 60_000 },
      teto: { limit: 30, windowMs: 60_000 },
    },
    "signup-confirm": {
      porOrigem: { limit: 10, windowMs: 60_000 },
      teto: { limit: 200, windowMs: 60_000 },
    },
    "cnpj-lookup": {
      porOrigem: { limit: 10, windowMs: 60_000 },
      teto: { limit: 120, windowMs: 60_000 },
    },
    "backoffice-login": {
      porOrigem: { limit: 5, windowMs: 60_000 },
      teto: { limit: 30, windowMs: 60_000 },
    },
    verificar: {
      porOrigem: { limit: 30, windowMs: 60_000 },
      teto: { limit: 600, windowMs: 60_000 },
    },
    report: { limit: 10, windowMs: 60_000 },
    track: { limit: 15, windowMs: 60_000 },
    trackmsg: { limit: 30, windowMs: 60_000 },
  });
});

test("rateLimit por nome usa o limite da tabela e isola por sufixo", () => {
  for (let i = 0; i < LIMITES.checkout.limit; i++) {
    assert.equal(rateLimit("checkout", "empresa-x").ok, true);
  }
  assert.equal(rateLimit("checkout", "empresa-x").ok, false);
  assert.equal(rateLimit("checkout", "empresa-y").ok, true);
});

test("rateLimit recusa nome desconhecido ou de limite duplo (fail-closed)", () => {
  // @ts-expect-error nome inexistente: o tipo barra em compilação; aqui é o runtime
  assert.throws(() => rateLimit("nao-existe", "x"), /não existe em LIMITES/);
  // @ts-expect-error "login" é limite duplo (porOrigem+teto): use limitarPorOrigem
  assert.throws(() => rateLimit("login", "x"), /limite duplo/);
});
