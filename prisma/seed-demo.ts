import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

// Guarda: este seed não apaga nada, mas cria a conta pública
// admin@demo.com / Demo@12345 (senha versionada no repositório). Recusa com
// NODE_ENV=production ou DATABASE_URL apontando para um banco "prod"; em
// produção a demo deve ser criada com SEED_FORCE=1 e a senha trocada em
// seguida em /admin/senha.
if (process.env.SEED_FORCE !== "1") {
  const dbUrl = process.env.DATABASE_URL ?? "";
  if (process.env.NODE_ENV === "production" || /prod/i.test(dbUrl)) {
    console.error(
      "[seed-demo] Recusado: ambiente de produção (NODE_ENV ou DATABASE_URL). " +
        "Cria a conta pública da demo com senha versionada. Use SEED_FORCE=1 " +
        "se tiver certeza e troque a senha em /admin/senha depois.",
    );
    process.exit(1);
  }
}

import { PrismaClient } from "@prisma/client";
import { hashSecret } from "../src/lib/auth/hash";
import { createReport } from "../src/lib/caso/reports";
import { encrypt } from "../src/lib/caso/crypto";
import { fimDaVigencia } from "../src/lib/billing/assinatura";

// Cria APENAS a empresa de demonstração (slug "demo") usada pelo botão "Ver
// demonstração" da landing. Ao contrário de seed.ts, NÃO apaga nada — pode
// rodar ao lado de empresas reais. Idempotente: se o canal "demo" já existir,
// encerra sem fazer nada. Em produção exige SEED_FORCE=1 (a senha da demo é
// pública no repositório) e a troca da senha em /admin/senha logo depois.
//
// Uso:
//   npx tsx prisma/seed-demo.ts
//   SEED_FORCE=1 npx tsx prisma/seed-demo.ts   # em produção

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.channel.findUnique({ where: { slug: "demo" } });
  if (existing) {
    console.log('Canal "demo" já existe — nada a fazer.');
    return;
  }

  // Assinatura da demo: ANUAL ativada há 3 semanas — a página de assinatura
  // demonstra o estado completo (ciclo, "válida até" daqui a ~11 meses e a
  // barra de progresso do ciclo pouco preenchida, ~6%).
  const inicioVigencia = new Date(Date.now() - 21 * 24 * 60 * 60 * 1000);
  const company = await prisma.company.create({
    // headcount 99 = teto da faixa "20 a 99": a demo exibe uma faixa/preço
    // reais na página de assinatura (sem ele, cai na menor faixa assumida).
    data: {
      slug: "demo",
      name: "Empresa Demo",
      plan: "CRESCIMENTO",
      headcount: 99,
      status: "ACTIVE",
      billingCycle: "ANUAL",
      subscriptionStartedAt: inicioVigencia,
      subscriptionEndsAt: fimDaVigencia(inicioVigencia, "ANUAL"),
    },
  });

  const channel = await prisma.channel.create({
    data: { companyId: company.id, name: "Principal", slug: "demo" },
  });

  const admin = await prisma.admin.create({
    data: {
      companyId: company.id,
      email: "admin@demo.com",
      name: "Administrador Demo",
      role: "ADMIN",
      sector: "Diretoria",
      passwordHash: await hashSecret("Demo@12345"),
    },
  });

  const maria = await prisma.admin.create({
    data: {
      companyId: company.id,
      email: "maria@demo.com",
      name: "Maria Souza",
      role: "GESTOR",
      sector: "Recursos Humanos",
      passwordHash: await hashSecret("Demo@12345"),
    },
  });

  const examples = [
    {
      category: "ASSEDIO_MORAL",
      description:
        "Meu supervisor faz comentários humilhantes na frente da equipe repetidamente e ameaça demitir quem reclama.",
      incidentDate: "junho de 2026",
      location: "setor administrativo",
    },
    {
      category: "SEGURANCA_TRABALHO",
      description:
        "Os equipamentos de proteção individual na linha de produção estão vencidos e não há reposição há semanas.",
      incidentDate: "julho de 2026",
      location: "linha de produção 2",
    },
    {
      category: "CORRUPCAO",
      description:
        "Suspeito de pagamento de propina a um fornecedor para aprovação de notas fiscais superfaturadas.",
      incidentDate: "primeiro semestre de 2026",
      location: "departamento de compras",
      identity: JSON.stringify({
        nome: "João da Silva",
        email: "joao.exemplo@email.com",
        telefone: "(11) 98888-7777",
      }),
    },
  ];

  const created: { protocol: string; password: string }[] = [];
  for (const ex of examples) {
    const r = await createReport({
      companyId: company.id,
      channelId: channel.id,
      ...ex,
    });
    created.push({ protocol: r.protocol, password: r.password });
  }

  const first = await prisma.report.findFirst({
    where: { companyId: company.id },
    orderBy: { createdAt: "asc" },
  });
  if (first) {
    await prisma.message.create({
      data: {
        reportId: first.id,
        sender: "ADMIN",
        authorId: admin.id,
        bodyEnc: encrypt(
          "Recebemos sua denúncia e já iniciamos a apuração. Obrigado pelo relato.",
        ),
      },
    });
    await prisma.report.update({
      where: { id: first.id },
      data: { status: "EM_ANALISE" },
    });
    await prisma.message.create({
      data: {
        reportId: first.id,
        sender: "ADMIN",
        authorId: maria.id,
        bodyEnc: encrypt(
          "Olá, sou a Maria e vou dar continuidade à apuração. Em breve retornamos com mais informações.",
        ),
      },
    });
  }

  console.log("Demo criada. Empresa Demo (slug: demo) -> /c/demo");
  console.log("Admin: admin@demo.com / Demo@12345");
  for (const c of created) console.log(`  ${c.protocol}   ${c.password}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
