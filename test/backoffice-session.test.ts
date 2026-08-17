import test from "node:test";
import assert from "node:assert/strict";
import {
  createBackofficeToken,
  verifyBackofficeToken,
  backofficeEnabled,
  checkBackofficePassword,
  BACKOFFICE_SESSION_TTL_MS,
} from "../src/lib/auth/backoffice";

const KEY = "a".repeat(64);

function withEnv(env: Record<string, string | undefined>, fn: () => void) {
  const prev: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) {
    prev[k] = process.env[k];
    if (env[k] === undefined) delete process.env[k];
    else process.env[k] = env[k];
  }
  try {
    fn();
  } finally {
    for (const k of Object.keys(prev)) {
      if (prev[k] === undefined) delete process.env[k];
      else process.env[k] = prev[k];
    }
  }
}

test("token emitido valida dentro do TTL e expira depois", () => {
  withEnv(
    { APP_ENCRYPTION_KEY: KEY, BACKOFFICE_PASSWORD: "segredo-forte" },
    () => {
      const now = 1_700_000_000_000;
      const token = createBackofficeToken(now);
      assert.ok(token);
      assert.equal(token!.split(".").length, 3);
      assert.equal(verifyBackofficeToken(token, now + 1000), true);
      assert.equal(
        verifyBackofficeToken(token, now + BACKOFFICE_SESSION_TTL_MS - 1),
        true,
      );
      assert.equal(
        verifyBackofficeToken(token, now + BACKOFFICE_SESSION_TTL_MS),
        false,
      );
      assert.equal(BACKOFFICE_SESSION_TTL_MS, 24 * 60 * 60 * 1000);
    },
  );
});

test("trocar BACKOFFICE_PASSWORD invalida sessões existentes", () => {
  let token: string | null = null;
  withEnv(
    { APP_ENCRYPTION_KEY: KEY, BACKOFFICE_PASSWORD: "senha-antiga" },
    () => {
      token = createBackofficeToken();
      assert.equal(verifyBackofficeToken(token), true);
    },
  );
  withEnv(
    { APP_ENCRYPTION_KEY: KEY, BACKOFFICE_PASSWORD: "senha-nova" },
    () => {
      assert.equal(verifyBackofficeToken(token), false);
    },
  );
});

test("token adulterado (exp estendido) é rejeitado", () => {
  withEnv(
    { APP_ENCRYPTION_KEY: KEY, BACKOFFICE_PASSWORD: "segredo-forte" },
    () => {
      const now = 1_700_000_000_000;
      const [iat, exp, sig] = createBackofficeToken(now)!.split(".");
      const forjado = `${iat}.${Number(exp) + 60_000}.${sig}`;
      assert.equal(verifyBackofficeToken(forjado, now), false);
      assert.equal(verifyBackofficeToken(`${exp}.${sig}`, now), false); // formato antigo
      assert.equal(verifyBackofficeToken("", now), false);
      assert.equal(verifyBackofficeToken(null, now), false);
    },
  );
});

test("fail-closed: sem APP_ENCRYPTION_KEY ou sem BACKOFFICE_PASSWORD nada vale", () => {
  withEnv(
    { APP_ENCRYPTION_KEY: undefined, BACKOFFICE_PASSWORD: "segredo-forte" },
    () => {
      assert.equal(backofficeEnabled(), false);
      assert.equal(createBackofficeToken(), null);
      assert.equal(checkBackofficePassword("segredo-forte"), false);
      assert.equal(verifyBackofficeToken("1.2.00", Date.now()), false);
    },
  );
  withEnv({ APP_ENCRYPTION_KEY: KEY, BACKOFFICE_PASSWORD: undefined }, () => {
    assert.equal(backofficeEnabled(), false);
    assert.equal(createBackofficeToken(), null);
    assert.equal(checkBackofficePassword(""), false);
  });
  withEnv({ APP_ENCRYPTION_KEY: KEY, BACKOFFICE_PASSWORD: "   " }, () => {
    assert.equal(backofficeEnabled(), false);
  });
});

test("senha confere só com o valor exato", () => {
  withEnv(
    { APP_ENCRYPTION_KEY: KEY, BACKOFFICE_PASSWORD: "segredo-forte" },
    () => {
      assert.equal(checkBackofficePassword("segredo-forte"), true);
      assert.equal(checkBackofficePassword("segredo-fort"), false);
      assert.equal(checkBackofficePassword(""), false);
    },
  );
});
