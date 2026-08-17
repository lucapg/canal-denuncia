// Schemas zod (src/lib/validation.ts): relato (identificação condicional),
// acompanhamento, login, usuário, status/prioridade, cadastro self-service
// (CNPJ válido, faixa de colaboradores, aceites) e cadastro pelo backoffice.
// Testes de caracterização das mensagens que chegam ao usuário.
//
// Rodar: node --import tsx --test test/validation.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import {
  reportSchema,
  trackSchema,
  trackMessageSchema,
  loginSchema,
  userSchema,
  statusSchema,
  prioritySchema,
  noteSchema,
  restrictSchema,
  adminMessageSchema,
  signupSchema,
  backofficeCompanySchema,
} from "../src/lib/validation";
import { isValidCnpj, formatCnpj } from "../src/lib/signup/cnpj";
import {
  HEADCOUNT_RANGE_VALUES,
  ENTERPRISE_HEADCOUNT,
} from "../src/lib/billing/plans";

// Primeira mensagem de erro (é o que as actions mostram: issues[0].message).
function firstError(r: {
  success: boolean;
  error?: { issues: { message: string; path: (string | number)[] }[] };
}) {
  assert.equal(r.success, false, "esperava falha de validação");
  const issue = r.error!.issues[0];
  return { message: issue.message, path: issue.path.join(".") };
}

const RELATO_OK = {
  category: "ASSEDIO_MORAL",
  description: "Descrição com mais de vinte caracteres, detalhando o ocorrido.",
  identify: "anonimo",
};

// ---------------------------------------------------------------------------
// reportSchema

test("reportSchema: relato anônimo mínimo passa; campos opcionais aceitam ausente ou vazio", () => {
  const r = reportSchema.safeParse(RELATO_OK);
  assert.equal(r.success, true);
  const r2 = reportSchema.safeParse({
    ...RELATO_OK,
    incidentDate: "",
    location: "",
    relation: "",
    witnesses: "",
    evidence: "",
    identityName: "",
    identityEmail: "",
    identityPhone: "",
  });
  assert.equal(r2.success, true);
  const r3 = reportSchema.safeParse({
    ...RELATO_OK,
    relation: "FORNECEDOR",
    location: "  Filial  ",
  });
  assert.equal(r3.success, true);
  if (r3.success) assert.equal(r3.data.location, "Filial"); // trim
});

test("reportSchema: descrição curta (< 20 após trim) e categoria fora da lista são recusadas", () => {
  assert.deepEqual(
    firstError(
      reportSchema.safeParse({ ...RELATO_OK, description: "   curta   " }),
    ),
    {
      message: "Descreva o ocorrido com pelo menos 20 caracteres.",
      path: "description",
    },
  );
  assert.equal(
    reportSchema.safeParse({ ...RELATO_OK, description: "x".repeat(10001) })
      .success,
    false,
  );
  assert.equal(
    reportSchema.safeParse({ ...RELATO_OK, category: "INEXISTENTE" }).success,
    false,
  );
  assert.equal(
    reportSchema.safeParse({ ...RELATO_OK, relation: "CHEFE" }).success,
    false,
  );
  assert.equal(
    reportSchema.safeParse({ ...RELATO_OK, identify: "talvez" }).success,
    false,
  );
});

test("reportSchema: quem opta por se identificar precisa do nome; e-mail, se vier, precisa ser válido", () => {
  assert.deepEqual(
    firstError(
      reportSchema.safeParse({ ...RELATO_OK, identify: "identificar" }),
    ),
    {
      message: "Você optou por se identificar: informe seu nome.",
      path: "identityName",
    },
  );
  assert.deepEqual(
    firstError(
      reportSchema.safeParse({
        ...RELATO_OK,
        identify: "identificar",
        identityName: "   ",
      }),
    ),
    {
      message: "Você optou por se identificar: informe seu nome.",
      path: "identityName",
    },
  );
  assert.deepEqual(
    firstError(
      reportSchema.safeParse({
        ...RELATO_OK,
        identify: "identificar",
        identityName: "Ana",
        identityEmail: "nao-e-email",
      }),
    ),
    {
      message: "Informe um e-mail válido ou deixe em branco.",
      path: "identityEmail",
    },
  );
  const ok = reportSchema.safeParse({
    ...RELATO_OK,
    identify: "identificar",
    identityName: " Ana Souza ",
    identityEmail: "ana@exemplo.com",
    identityPhone: "(41) 99999-0000",
  });
  assert.equal(ok.success, true);
  if (ok.success) assert.equal(ok.data.identityName, "Ana Souza");
  // Anônimo: os subcampos de identidade não são validados (nem o e-mail).
  assert.equal(
    reportSchema.safeParse({
      ...RELATO_OK,
      identify: "anonimo",
      identityEmail: "lixo",
    }).success,
    true,
  );
});

// ---------------------------------------------------------------------------
// acompanhamento, login, usuários, status, prioridade, notas, restrição

test("trackSchema / trackMessageSchema: protocolo e senha obrigatórios; mensagem 1..5000", () => {
  assert.equal(
    trackSchema.safeParse({ protocol: "FS-1", password: "abc" }).success,
    true,
  );
  assert.deepEqual(
    firstError(trackSchema.safeParse({ protocol: "  ", password: "abc" })),
    {
      message: "Informe o protocolo.",
      path: "protocol",
    },
  );
  assert.deepEqual(
    firstError(trackSchema.safeParse({ protocol: "FS-1", password: "" })),
    {
      message: "Informe a senha de acesso.",
      path: "password",
    },
  );
  assert.deepEqual(
    firstError(
      trackMessageSchema.safeParse({
        protocol: "FS-1",
        password: "abc",
        body: "  ",
      }),
    ),
    { message: "Escreva uma mensagem.", path: "body" },
  );
  assert.deepEqual(
    firstError(
      trackMessageSchema.safeParse({
        protocol: "FS-1",
        password: "abc",
        body: "x".repeat(5001),
      }),
    ),
    { message: "Mensagem muito longa.", path: "body" },
  );
});

test("loginSchema: e-mail normalizado (trim + minúsculas); inválido e senha vazia recusados", () => {
  const r = loginSchema.safeParse({
    email: "  Ana@Exemplo.COM ",
    password: "s",
  });
  assert.equal(r.success, true);
  if (r.success) assert.equal(r.data.email, "ana@exemplo.com");
  assert.deepEqual(
    firstError(loginSchema.safeParse({ email: "ana@", password: "s" })),
    {
      message: "E-mail inválido.",
      path: "email",
    },
  );
  assert.deepEqual(
    firstError(
      loginSchema.safeParse({ email: "ana@exemplo.com", password: "" }),
    ),
    {
      message: "Informe a senha.",
      path: "password",
    },
  );
});

test("userSchema: nome (>= 2), e-mail, papel ADMIN|GESTOR e setor (2..80) — sem campo de senha", () => {
  const ok = userSchema.safeParse({
    name: " Bia Costa ",
    email: "BIA@x.com",
    role: "GESTOR",
    sector: "Financeiro",
  });
  assert.equal(ok.success, true);
  if (ok.success) {
    assert.deepEqual(ok.data, {
      name: "Bia Costa",
      email: "bia@x.com",
      role: "GESTOR",
      sector: "Financeiro",
    });
  }
  assert.equal(
    userSchema.safeParse({
      name: "Bia",
      email: "b@x.com",
      role: "DONO",
      sector: "TI",
    }).success,
    false,
  );
  assert.deepEqual(
    firstError(
      userSchema.safeParse({
        name: "B",
        email: "b@x.com",
        role: "ADMIN",
        sector: "TI",
      }),
    ),
    { message: "Informe o nome completo.", path: "name" },
  );
  assert.deepEqual(
    firstError(
      userSchema.safeParse({
        name: "Bia",
        email: "b@x.com",
        role: "ADMIN",
        sector: " ",
      }),
    ),
    { message: "Informe o setor em que a pessoa trabalha.", path: "sector" },
  );
  assert.deepEqual(
    firstError(
      userSchema.safeParse({
        name: "Bia",
        email: "b@x.com",
        role: "ADMIN",
        sector: "s".repeat(81),
      }),
    ),
    { message: "Setor muito longo.", path: "sector" },
  );
  assert.equal(
    userSchema.safeParse({
      name: "Bia",
      email: "b@x.com",
      role: "ADMIN",
      sector: "TI",
      password: "x",
    }).success,
    true,
    "campo extra é ignorado (não é strict)",
  );
});

test("statusSchema / prioritySchema: só valores da lista", () => {
  for (const status of [
    "RECEBIDA",
    "EM_ANALISE",
    "EM_INVESTIGACAO",
    "CONCLUIDA",
    "ARQUIVADA",
  ]) {
    assert.equal(
      statusSchema.safeParse({ reportId: "r1", status }).success,
      true,
      status,
    );
  }
  assert.equal(
    statusSchema.safeParse({ reportId: "r1", status: "ABERTA" }).success,
    false,
  );
  assert.equal(
    statusSchema.safeParse({ reportId: "", status: "RECEBIDA" }).success,
    false,
  );
  for (const priority of ["ALTA", "MEDIA", "BAIXA"]) {
    assert.equal(
      prioritySchema.safeParse({ reportId: "r1", priority }).success,
      true,
      priority,
    );
  }
  assert.equal(
    prioritySchema.safeParse({ reportId: "r1", priority: "URGENTE" }).success,
    false,
  );
});

test("noteSchema / adminMessageSchema / restrictSchema: textos obrigatórios com limites; motivo da restrição >= 5", () => {
  assert.deepEqual(
    firstError(noteSchema.safeParse({ reportId: "r1", body: " " })),
    {
      message: "Escreva uma nota.",
      path: "body",
    },
  );
  assert.equal(
    noteSchema.safeParse({ reportId: "r1", body: "x".repeat(5001) }).success,
    false,
  );
  assert.deepEqual(
    firstError(adminMessageSchema.safeParse({ reportId: "r1", body: "" })),
    {
      message: "Escreva uma mensagem.",
      path: "body",
    },
  );
  assert.deepEqual(
    firstError(
      restrictSchema.safeParse({
        reportId: "r1",
        targetId: "",
        reason: "motivo",
      }),
    ),
    {
      message: "Selecione o avaliador a restringir.",
      path: "targetId",
    },
  );
  assert.deepEqual(
    firstError(
      restrictSchema.safeParse({
        reportId: "r1",
        targetId: "a2",
        reason: "abcd",
      }),
    ),
    {
      message: "Informe o motivo da restrição (mínimo 5 caracteres).",
      path: "reason",
    },
  );
  assert.deepEqual(
    firstError(
      restrictSchema.safeParse({
        reportId: "r1",
        targetId: "a2",
        reason: "m".repeat(501),
      }),
    ),
    { message: "Motivo muito longo.", path: "reason" },
  );
  assert.equal(
    restrictSchema.safeParse({
      reportId: "r1",
      targetId: "a2",
      reason: "abcde",
    }).success,
    true,
  );
});

// ---------------------------------------------------------------------------
// CNPJ

test("isValidCnpj / formatCnpj: dígitos verificadores, sequências repetidas, máscara", () => {
  assert.equal(isValidCnpj("11.444.777/0001-61"), true);
  assert.equal(isValidCnpj("11444777000161"), true);
  assert.equal(isValidCnpj("45.723.174/0001-10"), true);
  // DV errado, tamanho errado, sequência repetida, vazio, letras.
  assert.equal(isValidCnpj("11.444.777/0001-62"), false);
  assert.equal(isValidCnpj("11.444.777/0001-6"), false);
  assert.equal(isValidCnpj("00.000.000/0000-00"), false);
  assert.equal(isValidCnpj("11111111111111"), false);
  assert.equal(isValidCnpj(""), false);
  assert.equal(isValidCnpj("abc"), false);
  assert.equal(formatCnpj("11444777000161"), "11.444.777/0001-61");
  assert.equal(formatCnpj("11.444.777/0001-61"), "11.444.777/0001-61");
  assert.equal(formatCnpj("123"), "123"); // sem 14 dígitos devolve como veio
});

// ---------------------------------------------------------------------------
// signupSchema (self-service) e backofficeCompanySchema

const SIGNUP_OK = {
  companyName: "Empresa Exemplo Ltda",
  cnpj: "11.444.777/0001-61",
  adminName: "Carla Dias",
  adminEmail: "Carla@Exemplo.com",
  phone: "41999990000",
  headcount: "99",
  acceptTerms: true,
  legalRep: true,
};

test("signupSchema: cadastro válido normaliza e-mail e coage headcount para número", () => {
  const r = signupSchema.safeParse(SIGNUP_OK);
  assert.equal(r.success, true);
  if (r.success) {
    assert.equal(r.data.adminEmail, "carla@exemplo.com");
    assert.equal(r.data.headcount, 99);
    assert.equal(r.data.acceptTerms, true);
    assert.equal(r.data.legalRep, true);
  }
});

test("signupSchema: CNPJ inválido, faixa fora da lista (inclusive enterprise 2500) e aceites ausentes", () => {
  assert.deepEqual(
    firstError(
      signupSchema.safeParse({ ...SIGNUP_OK, cnpj: "11.444.777/0001-62" }),
    ),
    {
      message: "CNPJ inválido. Confira os números.",
      path: "cnpj",
    },
  );
  assert.deepEqual(
    firstError(signupSchema.safeParse({ ...SIGNUP_OK, cnpj: "" })),
    {
      message: "Informe o CNPJ.",
      path: "cnpj",
    },
  );
  for (const v of HEADCOUNT_RANGE_VALUES) {
    assert.equal(
      signupSchema.safeParse({ ...SIGNUP_OK, headcount: String(v) }).success,
      true,
      String(v),
    );
  }
  for (const headcount of [
    "50",
    "2000",
    String(ENTERPRISE_HEADCOUNT.value),
    "abc",
    "",
  ]) {
    assert.deepEqual(
      firstError(signupSchema.safeParse({ ...SIGNUP_OK, headcount })),
      { message: "Selecione a faixa de colaboradores.", path: "headcount" },
      `headcount=${headcount}`,
    );
  }
  // Aceites: só o literal true vale (nem "on", nem "true").
  assert.deepEqual(
    firstError(signupSchema.safeParse({ ...SIGNUP_OK, acceptTerms: "on" })),
    {
      message: "É preciso aceitar o Termo de Adesão.",
      path: "acceptTerms",
    },
  );
  assert.deepEqual(
    firstError(signupSchema.safeParse({ ...SIGNUP_OK, legalRep: false })),
    {
      message:
        "Confirme que você é representante legal da empresa (ou autorizado por ela).",
      path: "legalRep",
    },
  );
  assert.deepEqual(
    firstError(signupSchema.safeParse({ ...SIGNUP_OK, phone: "1234567" })),
    {
      message: "Informe um telefone de contato.",
      path: "phone",
    },
  );
  assert.deepEqual(
    firstError(signupSchema.safeParse({ ...SIGNUP_OK, adminEmail: "carla@" })),
    {
      message: "Informe um e-mail válido.",
      path: "adminEmail",
    },
  );
});

test("backofficeCompanySchema: CNPJ opcional (mas válido se vier), aceita enterprise, situação TRIAL|ACTIVE, sem aceites", () => {
  const base = {
    companyName: "Empresa Manual SA",
    adminName: "Dora Lima",
    adminEmail: "dora@exemplo.com",
    headcount: "2500",
    inicio: "ACTIVE",
  };
  const r = backofficeCompanySchema.safeParse(base);
  assert.equal(r.success, true);
  if (r.success) assert.equal(r.data.headcount, 2500);
  assert.equal(
    backofficeCompanySchema.safeParse({ ...base, cnpj: "" }).success,
    true,
  );
  assert.equal(
    backofficeCompanySchema.safeParse({ ...base, cnpj: "11444777000161" })
      .success,
    true,
  );
  assert.deepEqual(
    firstError(backofficeCompanySchema.safeParse({ ...base, cnpj: "123" })),
    {
      message: "CNPJ inválido. Confira os números.",
      path: "cnpj",
    },
  );
  assert.deepEqual(
    firstError(
      backofficeCompanySchema.safeParse({ ...base, headcount: "2000" }),
    ),
    {
      message: "Selecione a faixa de colaboradores.",
      path: "headcount",
    },
  );
  assert.deepEqual(
    firstError(
      backofficeCompanySchema.safeParse({ ...base, inicio: "PAST_DUE" }),
    ),
    {
      message: "Selecione a situação inicial.",
      path: "inicio",
    },
  );
  assert.equal(
    backofficeCompanySchema.safeParse({
      ...base,
      inicio: "TRIAL",
      adminSector: "",
    }).success,
    true,
  );
});
