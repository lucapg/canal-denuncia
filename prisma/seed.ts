import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

import { PrismaClient } from "@prisma/client";
import { hashSecret } from "../src/lib/hash";
import { createReport } from "../src/lib/reports";
import { encrypt } from "../src/lib/crypto";

const prisma = new PrismaClient();

async function main() {
  // Limpa dados anteriores (idempotente).
  await prisma.auditLog.deleteMany();
  await prisma.message.deleteMany();
  await prisma.internalNote.deleteMany();
  await prisma.report.deleteMany();
  await prisma.session.deleteMany();
  await prisma.admin.deleteMany();
  await prisma.channel.deleteMany();
  await prisma.company.deleteMany();

  const company = await prisma.company.create({
    data: { slug: "demo", name: "Empresa Demo", plan: "CRESCIMENTO" },
  });

  // Canal "Principal" com o mesmo slug da empresa — a URL pública /c/demo
  // resolve por ele.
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

  // Segundo usuário da empresa, para demonstrar o rastreio de autores.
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
      identity: JSON.stringify({ nome: "João da Silva", email: "joao.exemplo@email.com", telefone: "(11) 98888-7777" }),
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

  // Uma resposta de exemplo do admin no primeiro caso, para ilustrar o chat.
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

    // Uma segunda resposta, agora da Maria, para evidenciar o autor no painel.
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

  console.log("Seed concluído.");
  console.log("Empresa: Empresa Demo  (slug: demo)  ->  /c/demo");
  console.log("Admin:   admin@demo.com  /  Demo@12345  ->  /admin/login");
  console.log("Usuária: maria@demo.com  /  Demo@12345  ->  /admin/login");
  console.log("Denúncias de exemplo (protocolo / senha de acesso):");
  for (const c of created) {
    console.log(`  ${c.protocol}   ${c.password}`);
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
