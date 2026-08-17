import test from "node:test";
import assert from "node:assert/strict";
import {
  avaliaCota,
  verificaCotaDiaria,
  discoAceitaAnexos,
  COTA_DIARIA_BYTES,
  COTA_DIARIA_JANELA_MS,
  MAX_BYTES_POR_RELATO,
  MAX_ANEXOS,
  MAX_BYTES_POR_ANEXO,
  MIN_DISCO_LIVRE_BYTES,
  _resetCotasParaTeste,
} from "../src/lib/caso/anexos";

const MB = 1024 * 1024;
const T0 = 1_700_000_000_000;

test("teto por relato é maior que um arquivo e menor que 5 arquivos cheios", () => {
  assert.ok(MAX_BYTES_POR_RELATO > MAX_BYTES_POR_ANEXO);
  assert.ok(MAX_BYTES_POR_RELATO < MAX_ANEXOS * MAX_BYTES_POR_ANEXO);
  assert.equal(MAX_BYTES_POR_RELATO, 15 * MB);
});

test("avaliaCota: janela nova aceita e soma; estouro recusa sem consumir", () => {
  const a = avaliaCota(undefined, 10 * MB, T0, 100 * MB);
  assert.equal(a.ok, true);
  assert.equal(a.usadoBytes, 10 * MB);
  assert.equal(a.restanteBytes, 90 * MB);
  assert.equal(a.janela.iniciadaEm, T0);

  const b = avaliaCota(a.janela, 95 * MB, T0 + 1000, 100 * MB);
  assert.equal(b.ok, false);
  assert.equal(b.usadoBytes, 10 * MB, "recusa não consome cota");
  assert.equal(b.restanteBytes, 90 * MB);

  // exatamente até o limite passa
  const c = avaliaCota(b.janela, 90 * MB, T0 + 2000, 100 * MB);
  assert.equal(c.ok, true);
  assert.equal(c.restanteBytes, 0);
  // e 1 byte a mais não
  assert.equal(avaliaCota(c.janela, 1, T0 + 3000, 100 * MB).ok, false);
});

test("avaliaCota: janela vencida recomeça do zero", () => {
  const cheia = avaliaCota(undefined, 100 * MB, T0, 100 * MB);
  assert.equal(cheia.ok, true);
  assert.equal(
    avaliaCota(cheia.janela, 1, T0 + COTA_DIARIA_JANELA_MS - 1, 100 * MB).ok,
    false,
  );
  const depois = avaliaCota(
    cheia.janela,
    1,
    T0 + COTA_DIARIA_JANELA_MS,
    100 * MB,
  );
  assert.equal(depois.ok, true);
  assert.equal(depois.usadoBytes, 1);
  assert.equal(depois.janela.iniciadaEm, T0 + COTA_DIARIA_JANELA_MS);
});

test("avaliaCota: bytes negativos contam como zero", () => {
  const r = avaliaCota(undefined, -5, T0, 100 * MB);
  assert.equal(r.ok, true);
  assert.equal(r.usadoBytes, 0);
});

test("verificaCotaDiaria: estado por chave; uma empresa não gasta a cota da outra", () => {
  _resetCotasParaTeste();
  const chunk = COTA_DIARIA_BYTES / 4;
  for (let i = 0; i < 4; i++) {
    assert.equal(
      verificaCotaDiaria("anexos:empresa-a", chunk, T0 + i).ok,
      true,
    );
  }
  assert.equal(verificaCotaDiaria("anexos:empresa-a", 1, T0 + 10).ok, false);
  assert.equal(verificaCotaDiaria("anexos:empresa-b", chunk, T0 + 10).ok, true);
  // e a janela da empresa A reabre depois de 24 h
  assert.equal(
    verificaCotaDiaria(
      "anexos:empresa-a",
      chunk,
      T0 + COTA_DIARIA_JANELA_MS + 1,
    ).ok,
    true,
  );
  _resetCotasParaTeste();
});

test("verificaCotaDiaria: relato cheio (15 MB) cabe muitas vezes, mas não infinitas", () => {
  _resetCotasParaTeste();
  let aceitos = 0;
  for (let i = 0; i < 100; i++) {
    if (verificaCotaDiaria("anexos:empresa-c", MAX_BYTES_POR_RELATO, T0 + i).ok)
      aceitos++;
  }
  assert.equal(aceitos, Math.floor(COTA_DIARIA_BYTES / MAX_BYTES_POR_RELATO));
  _resetCotasParaTeste();
});

test("discoAceitaAnexos: piso absoluto e percentual crítico", () => {
  // disco grande e folgado
  assert.equal(discoAceitaAnexos(50 * 1024 * MB, 60), true);
  // percentual ok mas abaixo do piso absoluto (disco pequeno)
  assert.equal(discoAceitaAnexos(MIN_DISCO_LIVRE_BYTES - 1, 40), false);
  // piso ok mas percentual crítico (disco grande quase cheio)
  assert.equal(discoAceitaAnexos(2 * 1024 * MB, 5), false);
  // exatamente nos limiares passa
  assert.equal(discoAceitaAnexos(MIN_DISCO_LIVRE_BYTES, 8), true);
});
