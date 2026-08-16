import test from "node:test";
import assert from "node:assert/strict";
import { deveRejeitarPorTamanho, CORPO_MAX_PADRAO_BYTES } from "../src/middleware";

const MB = 1024 * 1024;

test("POST acima de 2 MB fora de /c/ é rejeitado", () => {
  assert.equal(deveRejeitarPorTamanho("POST", "/comecar", String(3 * MB)), true);
  assert.equal(deveRejeitarPorTamanho("PUT", "/admin/personalizacao", 2 * MB + 1), true);
  assert.equal(deveRejeitarPorTamanho("patch", "/backoffice/login", 30 * MB), true);
});

test("até o limite passa; sem Content-Length passa (Next decide depois)", () => {
  assert.equal(deveRejeitarPorTamanho("POST", "/comecar", String(CORPO_MAX_PADRAO_BYTES)), false);
  assert.equal(deveRejeitarPorTamanho("POST", "/comecar", "1024"), false);
  assert.equal(deveRejeitarPorTamanho("POST", "/comecar", null), false);
  assert.equal(deveRejeitarPorTamanho("POST", "/comecar", ""), false);
  assert.equal(deveRejeitarPorTamanho("POST", "/comecar", "abc"), false);
});

test("canal do denunciante (/c/…) mantém o teto do Next (anexos)", () => {
  assert.equal(deveRejeitarPorTamanho("POST", "/c/demo", String(29 * MB)), false);
  assert.equal(deveRejeitarPorTamanho("POST", "/c/demo/acompanhar", String(10 * MB)), false);
  // Prefixo parecido não conta como canal.
  assert.equal(deveRejeitarPorTamanho("POST", "/comecar", String(29 * MB)), true);
  assert.equal(deveRejeitarPorTamanho("POST", "/cadastro", String(29 * MB)), true);
});

test("métodos sem corpo relevante nunca são barrados", () => {
  assert.equal(deveRejeitarPorTamanho("GET", "/comecar", String(50 * MB)), false);
  assert.equal(deveRejeitarPorTamanho("HEAD", "/comecar", String(50 * MB)), false);
  assert.equal(deveRejeitarPorTamanho("DELETE", "/comecar", String(50 * MB)), false);
});
