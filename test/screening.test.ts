// Triagem de conflito de interesse por termos (src/lib/screening.ts): termos
// do membro (nome/setor, stopwords, tamanho mínimo), correspondência por
// palavra inteira sem acento/caixa, primeiro nome, membros bloqueados e o
// parse defensivo da lista de IDs bloqueados.
//
// Rodar: node --import tsx --test test/screening.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import {
  memberMatchedTerms,
  textMentionsFirstName,
  screenMembersDetailed,
  parseBlockedIds,
  isBlockedForAdmin,
  normalize,
} from "../src/lib/caso/screening";

const MARIA = { id: "m1", name: "Maria da Silva", sector: "Recursos Humanos" };
const JOAO = { id: "j1", name: "João Conceição", sector: "TI" };
const ANA = { id: "a1", name: "Ana", sector: null };

test("normalize é reexportado (mesma normalização do núcleo de IA)", () => {
  assert.equal(normalize("Conceição"), "conceicao");
});

test("memberMatchedTerms: nome completo, cada nome próprio (>= 3 letras, sem stopwords), setor completo e palavras do setor (>= 2)", () => {
  // Nome completo e partes; "da" é stopword.
  assert.deepEqual(
    memberMatchedTerms(["Reunião com maria da silva ontem."], MARIA),
    ["maria da silva", "maria", "silva"],
  );
  assert.deepEqual(memberMatchedTerms(["Falei com a Silva."], MARIA), [
    "silva",
  ]);
  assert.deepEqual(memberMatchedTerms(["Fui da turma."], MARIA), []);
  // Setor: completo e cada palavra.
  assert.deepEqual(
    memberMatchedTerms(["O setor de recursos humanos ignorou."], MARIA),
    ["recursos humanos", "recursos", "humanos"],
  );
  assert.deepEqual(memberMatchedTerms(["Faltam recursos."], MARIA), [
    "recursos",
  ]);
  // Setor curto (2 letras) vale: "TI".
  assert.deepEqual(
    memberMatchedTerms(["o pessoal de TI apagou os logs"], JOAO),
    ["ti"],
  );
  // Setor nulo: só o nome.
  assert.deepEqual(memberMatchedTerms(["a ana viu"], ANA), ["ana"]);
});

test("memberMatchedTerms: ignora acentos e caixa; exige palavra inteira", () => {
  assert.deepEqual(memberMatchedTerms(["JOAO CONCEICAO gritou"], JOAO), [
    "joao conceicao",
    "joao",
    "conceicao",
  ]);
  // Ordem: termos do nome antes dos do setor.
  assert.deepEqual(memberMatchedTerms(["Conceição, do TI"], JOAO), [
    "conceicao",
    "ti",
  ]);
  // "Mariana" não é "maria"; "Joãozinho" não é "joao"; "silvana" não é "silva".
  assert.deepEqual(memberMatchedTerms(["Mariana e Silvana"], MARIA), []);
  assert.deepEqual(memberMatchedTerms(["o Joãozinho"], JOAO), []);
  // Pontuação e quebras contam como fronteira.
  assert.deepEqual(memberMatchedTerms(["(maria)"], MARIA), ["maria"]);
  assert.deepEqual(memberMatchedTerms(["x\nsilva\ny"], MARIA), ["silva"]);
  // Dígitos colados NÃO são fronteira (\p{N}).
  assert.deepEqual(memberMatchedTerms(["maria2"], MARIA), []);
});

test("memberMatchedTerms: textos nulos/vazios são ignorados; vários textos são concatenados", () => {
  assert.deepEqual(memberMatchedTerms([], MARIA), []);
  assert.deepEqual(memberMatchedTerms([null, undefined, "", "   "], MARIA), []);
  assert.deepEqual(
    memberMatchedTerms([null, "sem nada", "chegou a MARIA"], MARIA),
    ["maria"],
  );
  // Nome vazio e setor vazio: nenhum termo.
  assert.deepEqual(
    memberMatchedTerms(["qualquer coisa"], {
      id: "x",
      name: "  ",
      sector: "  ",
    }),
    [],
  );
});

test("memberMatchedTerms: nome com só stopwords/partes curtas ainda casa pelo nome completo", () => {
  // "Jô" (2 letras) não vira termo isolado, mas "jo de" (nome completo) sim.
  assert.deepEqual(
    memberMatchedTerms(["falei com Jô de"], {
      id: "x",
      name: "Jô de",
      sector: null,
    }),
    ["jo de"],
  );
  assert.deepEqual(
    memberMatchedTerms(["falei com a Jô"], {
      id: "x",
      name: "Jô de",
      sector: null,
    }),
    [],
  );
});

test("textMentionsFirstName: primeiro nome com >= 3 letras e fora das stopwords, palavra inteira, sem acento", () => {
  assert.equal(
    textMentionsFirstName(["a ANA reclamou"], { name: "Ana Souza" }),
    true,
  );
  assert.equal(
    textMentionsFirstName(["a Analu reclamou"], { name: "Ana Souza" }),
    false,
  );
  assert.equal(
    textMentionsFirstName(["o joao saiu"], { name: "João Conceição" }),
    true,
  );
  // Só o PRIMEIRO nome conta (sobrenome não).
  assert.equal(
    textMentionsFirstName(["a Souza reclamou"], { name: "Ana Souza" }),
    false,
  );
  // Primeiro nome curto ou stopword: nunca menciona.
  assert.equal(
    textMentionsFirstName(["a Jô reclamou"], { name: "Jô Silva" }),
    false,
  );
  assert.equal(textMentionsFirstName(["de novo"], { name: "de Souza" }), false);
  assert.equal(textMentionsFirstName([null, ""], { name: "Ana Souza" }), false);
  assert.equal(textMentionsFirstName(["texto"], { name: "" }), false);
});

test("screenMembersDetailed: só membros mencionados, com os termos que os denunciaram", () => {
  const texto = ["A Maria do RH e o pessoal de TI sabiam."];
  const r = screenMembersDetailed(texto, [MARIA, JOAO, ANA]);
  assert.deepEqual(r, [
    { member: MARIA, terms: ["maria"] },
    { member: JOAO, terms: ["ti"] },
  ]);
  assert.deepEqual(
    screenMembersDetailed(["nada a ver"], [MARIA, JOAO, ANA]),
    [],
  );
  assert.deepEqual(screenMembersDetailed(texto, []), []);
});

test("parseBlockedIds: JSON de strings; nulo, inválido, não-array e itens não-string são descartados", () => {
  assert.deepEqual(parseBlockedIds(null), []);
  assert.deepEqual(parseBlockedIds(undefined), []);
  assert.deepEqual(parseBlockedIds(""), []);
  assert.deepEqual(parseBlockedIds("não é json"), []);
  assert.deepEqual(parseBlockedIds('{"a":1}'), []);
  assert.deepEqual(parseBlockedIds('"a1"'), []);
  assert.deepEqual(parseBlockedIds("[]"), []);
  assert.deepEqual(parseBlockedIds('["a1","b2"]'), ["a1", "b2"]);
  assert.deepEqual(parseBlockedIds('["a1", 2, null, {"x":1}, "b2"]'), [
    "a1",
    "b2",
  ]);
});

test("isBlockedForAdmin: pertence à lista (igualdade exata do id)", () => {
  assert.equal(isBlockedForAdmin('["a1","b2"]', "a1"), true);
  assert.equal(isBlockedForAdmin('["a1","b2"]', "c3"), false);
  assert.equal(isBlockedForAdmin('["a1"]', "A1"), false);
  assert.equal(isBlockedForAdmin(null, "a1"), false);
  assert.equal(isBlockedForAdmin("lixo", "a1"), false);
});
