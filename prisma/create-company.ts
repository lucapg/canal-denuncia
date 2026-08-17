import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

import { prisma } from "../src/lib/db";
import { provisionCompany } from "../src/lib/signup/provisioning";

// Script de onboarding: cria uma empresa contratante e seu primeiro
// administrador, com slug público não óbvio (sufixo aleatório) e senha inicial
// forte. Imprime no console os acessos que devem ser enviados ao contratante.
//
// Uso:
//   npm run company:create -- --name "Empresa X" --admin "Nome do Responsável" \
//     --email fulano@empresa.com [--password "SenhaOpcional"]
//
// Se --password for omitido, uma senha forte é gerada automaticamente.

type Args = {
  name?: string;
  admin?: string;
  email?: string;
  password?: string;
  plan?: string;
};

// Parser simples de argumentos "--chave valor".
function parseArgs(argv: string[]): Args {
  const out: Args = {};
  const map: Record<string, keyof Args> = {
    "--name": "name",
    "--admin": "admin",
    "--email": "email",
    "--password": "password",
    "--plan": "plan",
  };
  for (let i = 0; i < argv.length; i++) {
    const key = map[argv[i]];
    if (key) {
      out[key] = argv[i + 1];
      i++;
    }
  }
  return out;
}

function fail(message: string): never {
  console.error(`\n[ERRO] ${message}\n`);
  process.exit(1);
}

// Base pública usada apenas para montar os links exibidos no console.
// Sobrescreva com APP_PUBLIC_URL no ambiente de produção, se desejar.
const BASE_URL = (
  process.env.APP_PUBLIC_URL ?? "http://localhost:3000"
).replace(/\/+$/, "");

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (!args.name) fail('Informe o nome da empresa com --name "Empresa X".');
  if (!args.admin)
    fail('Informe o nome do responsável com --admin "Nome do Responsável".');
  if (!args.email) fail("Informe o e-mail do responsável com --email.");

  const name = args.name!.trim();
  const adminName = args.admin!.trim();
  const email = args.email!.trim().toLowerCase();

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!emailOk) fail(`E-mail inválido: "${email}".`);

  // Idempotência: o CLI cria empresa NOVA com admin novo — se o e-mail já
  // existe em alguma empresa (multi-empresas é via cadastro pelo painel),
  // falha claro para não criar vínculo por engano com senha nova.
  const existing = await prisma.admin.findFirst({
    where: { email },
    select: { id: true },
  });
  if (existing) {
    fail(
      `Já existe um administrador com o e-mail "${email}". ` +
        "Nenhuma empresa foi criada.",
    );
  }

  const generatedPassword = !args.password;

  // Plano: ESSENCIAL (padrão), CRESCIMENTO ou SOB_MEDIDA. Define limites de
  // escala, como múltiplas unidades (Crescimento+).
  const PLAN_VALUES = ["ESSENCIAL", "CRESCIMENTO", "SOB_MEDIDA"];
  const plan = (args.plan ?? "ESSENCIAL").toUpperCase();
  if (!PLAN_VALUES.includes(plan)) {
    fail(
      `Plano inválido: "${args.plan}". Use ESSENCIAL, CRESCIMENTO ou SOB_MEDIDA.`,
    );
  }

  // Provisionamento pela lógica compartilhada. No CLI a conta nasce ACTIVE
  // (sem trial) e sem aceite de termo (o onboarding assistido cobre isso).
  const { slug, password } = await provisionCompany({
    name,
    adminName,
    adminEmail: email,
    plan,
    status: "ACTIVE",
    password: args.password?.trim() || undefined,
    origin: "onboarding/create-company",
  });

  const channelUrl = `${BASE_URL}/c/${slug}`;
  const trackUrl = `${BASE_URL}/c/${slug}/acompanhar`;
  const adminUrl = `${BASE_URL}/admin/login`;

  console.log("\n=== Empresa criada com sucesso ===\n");
  console.log(`Empresa:            ${name}`);
  console.log(`Slug (não óbvio):   ${slug}`);
  console.log("");
  console.log(`Link do canal:      ${channelUrl}`);
  console.log(`Link de acompanh.:  ${trackUrl}`);
  console.log(`Área do admin:      ${adminUrl}`);
  console.log("");
  console.log("--- Credenciais do primeiro administrador ---");
  console.log(`E-mail:             ${email}`);
  console.log(`Senha:              ${password}`);
  console.log(
    `Origem da senha:    ${generatedPassword ? "gerada automaticamente" : "informada via --password"}`,
  );
  console.log("");
  console.log(
    "Envie estes dados ao contratante e oriente a trocar a senha no primeiro acesso",
  );
  console.log(
    "e a cadastrar os demais membros do comitê na área de Usuários do painel.\n",
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
