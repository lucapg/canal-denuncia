import { z } from "zod";
import { CATEGORY_VALUES, STATUS_VALUES } from "./constants";
import { ENTERPRISE_HEADCOUNT, HEADCOUNT_RANGE_VALUES } from "./billing/plans";
import { isValidCnpj } from "./signup/cnpj";

// ---- Campos e refinamentos compartilhados -------------------------------

// E-mail normalizado (trim + minúsculas), no máximo 200 caracteres. As
// mensagens variam por formulário — passe as do lugar; sem `tooLong` vale a
// mensagem padrão do zod, como antes.
export function emailField(invalid = "E-mail inválido.", tooLong?: string) {
  return z.string().trim().toLowerCase().email(invalid).max(200, tooLong);
}

export const PASSWORD_MISMATCH_MSG = "As senhas não conferem.";

// Senha nova (mín. 8, máx. 200) + confirmação, mais os campos extras do
// formulário (token, senha atual…). O "não conferem" cai no path `confirm`.
export function passwordWithConfirm<T extends z.ZodRawShape>(
  extras: T,
  minMessage = "A senha deve ter pelo menos 8 caracteres.",
) {
  return z
    .object({
      ...extras,
      password: z.string().min(8, minMessage).max(200, "Senha muito longa."),
      confirm: z.string(),
    })
    .superRefine((val, ctx) => {
      if (val.password !== val.confirm) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["confirm"],
          message: PASSWORD_MISMATCH_MSG,
        });
      }
    });
}

// Refinamento de CNPJ para superRefine: `opcional` deixa passar vazio (cadastro
// assistido pelo backoffice); caso contrário exige CNPJ válido.
function cnpjRefinement(opcional: boolean) {
  return (val: { cnpj?: string }, ctx: z.RefinementCtx) => {
    if (opcional && !val.cnpj) return;
    if (!isValidCnpj(val.cnpj ?? "")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["cnpj"],
        message: "CNPJ inválido. Confira os números.",
      });
    }
  };
}

export const reportSchema = z
  .object({
    category: z.enum(CATEGORY_VALUES as [string, ...string[]]),
    description: z
      .string()
      .trim()
      .min(20, "Descreva o ocorrido com pelo menos 20 caracteres.")
      .max(10000, "Descrição muito longa."),
    incidentDate: z.string().trim().max(100).optional().or(z.literal("")),
    location: z.string().trim().max(500).optional().or(z.literal("")),
    // Relação com a empresa: opcional e de baixa granularidade.
    relation: z
      .enum(["COLABORADOR", "EX_COLABORADOR", "FORNECEDOR", "CLIENTE", "OUTRO"])
      .optional()
      .or(z.literal("")),
    witnesses: z
      .string()
      .trim()
      .max(2000, "Texto muito longo.")
      .optional()
      .or(z.literal("")),
    evidence: z
      .string()
      .trim()
      .max(2000, "Texto muito longo.")
      .optional()
      .or(z.literal("")),
    identify: z.enum(["anonimo", "identificar"]),
    // Identificação em subcampos: nome obrigatório, e-mail e telefone opcionais
    // (só quando a pessoa opta por se identificar).
    identityName: z.string().trim().max(200).optional().or(z.literal("")),
    identityEmail: z.string().trim().max(200).optional().or(z.literal("")),
    identityPhone: z.string().trim().max(50).optional().or(z.literal("")),
  })
  .superRefine((val, ctx) => {
    if (val.identify !== "identificar") return;
    if (!val.identityName || val.identityName.trim() === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["identityName"],
        message: "Você optou por se identificar: informe seu nome.",
      });
    }
    if (
      val.identityEmail &&
      val.identityEmail.trim() !== "" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.identityEmail.trim())
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["identityEmail"],
        message: "Informe um e-mail válido ou deixe em branco.",
      });
    }
  });

export const trackSchema = z.object({
  protocol: z.string().trim().min(1, "Informe o protocolo.").max(50),
  password: z.string().trim().min(1, "Informe a senha de acesso.").max(100),
});

export const trackMessageSchema = z.object({
  protocol: z.string().trim().min(1).max(50),
  password: z.string().trim().min(1).max(100),
  body: z
    .string()
    .trim()
    .min(1, "Escreva uma mensagem.")
    .max(5000, "Mensagem muito longa."),
});

export const loginSchema = z.object({
  email: emailField(),
  password: z.string().min(1, "Informe a senha.").max(200),
});

// Sem campo de senha: quem cadastra nunca conhece a senha do novo usuário —
// ele recebe um convite por e-mail e define a própria senha.
export const userSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome completo.").max(120),
  email: emailField(),
  role: z.enum(["ADMIN", "GESTOR"]),
  // Setor do avaliador: insumo da triagem de conflito de interesse.
  sector: z
    .string()
    .trim()
    .min(2, "Informe o setor em que a pessoa trabalha.")
    .max(80, "Setor muito longo."),
});

export const statusSchema = z.object({
  reportId: z.string().min(1),
  status: z.enum(STATUS_VALUES as [string, ...string[]]),
});

export const prioritySchema = z.object({
  reportId: z.string().min(1),
  priority: z.enum(["ALTA", "MEDIA", "BAIXA"]),
});

export const noteSchema = z.object({
  reportId: z.string().min(1),
  body: z.string().trim().min(1, "Escreva uma nota.").max(5000),
});

// Restrição manual de avaliador num caso (conflito de interesse declarado ou
// percebido por quem investiga). Motivo obrigatório: ele vai criptografado
// para o histórico da triagem (screeningInfoEnc), nunca em claro.
export const restrictSchema = z.object({
  reportId: z.string().min(1),
  targetId: z.string().min(1, "Selecione o avaliador a restringir."),
  reason: z
    .string()
    .trim()
    .min(5, "Informe o motivo da restrição (mínimo 5 caracteres).")
    .max(500, "Motivo muito longo."),
});

export const adminMessageSchema = z.object({
  reportId: z.string().min(1),
  body: z.string().trim().min(1, "Escreva uma mensagem.").max(5000),
});

// Cadastro self-service da EMPRESA contratante (/comecar). Coletar CNPJ, e-mail
// e telefone da empresa aqui é legítimo — nada disso tem a ver com o
// denunciante, que segue anônimo por desenho.
export const signupSchema = z
  .object({
    companyName: z
      .string()
      .trim()
      .min(2, "Informe a razão social da empresa.")
      .max(200, "Razão social muito longa."),
    cnpj: z.string().trim().min(1, "Informe o CNPJ."),
    adminName: z
      .string()
      .trim()
      .min(2, "Informe o nome do responsável.")
      .max(200, "Nome muito longo."),
    adminEmail: emailField("Informe um e-mail válido.", "E-mail muito longo."),
    phone: z
      .string()
      .trim()
      .min(8, "Informe um telefone de contato.")
      .max(50, "Telefone muito longo."),
    // Faixa de colaboradores: o formulário envia o teto da faixa escolhida
    // (ver HEADCOUNT_RANGES em src/lib/plans.ts) — só esses valores valem.
    headcount: z.coerce
      .number({ invalid_type_error: "Selecione a faixa de colaboradores." })
      .int()
      .refine((n) => HEADCOUNT_RANGE_VALUES.includes(n), {
        message: "Selecione a faixa de colaboradores.",
      }),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: "É preciso aceitar o Termo de Adesão." }),
    }),
    // Declaração de representação: colhida no diálogo de confirmação que o
    // formulário abre no envio. Obrigatória — sem ela o cadastro não passa,
    // mesmo com o POST montado à mão.
    legalRep: z.literal(true, {
      errorMap: () => ({
        message:
          "Confirme que você é representante legal da empresa (ou autorizado por ela).",
      }),
    }),
  })
  .superRefine(cnpjRefinement(false));

// Cadastro MANUAL de empresa pelo backoffice (/backoffice/empresas/nova).
// Diferenças em relação ao self-service, de propósito:
// - CNPJ opcional (onboarding assistido pode preceder a papelada);
// - aceita a faixa enterprise (2000+): é exatamente o caso que não entra
//   pelo self-service e chega pelo "fale conosco";
// - sem aceite de termos (não há como aceitar por procuração — fica pendente,
//   como no CLI create-company);
// - situação inicial escolhida pelo operador: TRIAL de 30 dias ou ACTIVE.
export const backofficeCompanySchema = z
  .object({
    companyName: z
      .string()
      .trim()
      .min(2, "Informe a razão social da empresa.")
      .max(200, "Razão social muito longa."),
    cnpj: z.string().trim().max(30).optional().or(z.literal("")),
    adminName: z
      .string()
      .trim()
      .min(2, "Informe o nome do responsável.")
      .max(200, "Nome muito longo."),
    adminEmail: emailField("Informe um e-mail válido.", "E-mail muito longo."),
    adminSector: z.string().trim().max(120).optional().or(z.literal("")),
    headcount: z.coerce
      .number({ invalid_type_error: "Selecione a faixa de colaboradores." })
      .int()
      .refine(
        (n) =>
          HEADCOUNT_RANGE_VALUES.includes(n) ||
          n === ENTERPRISE_HEADCOUNT.value,
        { message: "Selecione a faixa de colaboradores." },
      ),
    inicio: z.enum(["TRIAL", "ACTIVE"], {
      errorMap: () => ({ message: "Selecione a situação inicial." }),
    }),
  })
  .superRefine(cnpjRefinement(true));
