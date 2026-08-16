import test from "node:test";
import assert from "node:assert/strict";
import { rateLimit, rateLimitBySource } from "../src/lib/ratelimit";

test("uma origem que abusa é barrada sozinha; outra origem segue passando", () => {
  const per = { limit: 3, windowMs: 60_000 };
  const ceiling = { limit: 100, windowMs: 60_000 };
  for (let i = 0; i < 3; i++) {
    assert.equal(rateLimitBySource("t-acao", "origem-a", per, ceiling).ok, true);
  }
  assert.equal(rateLimitBySource("t-acao", "origem-a", per, ceiling).ok, false);
  assert.equal(rateLimitBySource("t-acao", "origem-b", per, ceiling).ok, true);
});

test("o teto global ainda vale quando muitas origens atacam juntas", () => {
  const per = { limit: 10, windowMs: 60_000 };
  const ceiling = { limit: 5, windowMs: 60_000 };
  for (let i = 0; i < 5; i++) {
    assert.equal(rateLimitBySource("t-teto", `origem-${i}`, per, ceiling).ok, true);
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
