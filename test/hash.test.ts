import test from "node:test";
import assert from "node:assert/strict";
import {
  hashSecret,
  verifySecret,
  verifySecretDummy,
} from "../src/lib/auth/hash";

test("verifySecretDummy custa o mesmo que uma verificação real (anti-enumeração por tempo)", async () => {
  const hash = await hashSecret("senha-qualquer");
  // Aquece o hash dummy (gerado uma vez por processo).
  await verifySecretDummy("x");

  const t0 = performance.now();
  assert.equal(await verifySecret(hash, "senha-errada"), false);
  const real = performance.now() - t0;

  const t1 = performance.now();
  await verifySecretDummy("senha-errada");
  const dummy = performance.now() - t1;

  // Mesmos parâmetros do argon2 → mesma ordem de grandeza. A folga (metade)
  // evita flutuação de CPU sem deixar passar um caminho "instantâneo".
  assert.ok(
    dummy >= real / 2,
    `dummy=${dummy.toFixed(1)}ms real=${real.toFixed(1)}ms`,
  );
});
