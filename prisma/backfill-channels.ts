import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

import { PrismaClient } from "@prisma/client";

// Backfill de canais (unidades): garante que toda empresa existente tenha um
// canal "Principal" com o MESMO slug da empresa — assim as URLs públicas
// antigas (/c/[slug]) continuam funcionando após a resolução passar a ser
// feita pelo Channel — e vincula a esse canal todas as denúncias antigas que
// ainda estejam sem channelId.
//
// Idempotente: pode ser executado quantas vezes for preciso (dev e produção).
//
// Uso:
//   npx tsx prisma/backfill-channels.ts

const prisma = new PrismaClient();

async function main() {
  const companies = await prisma.company.findMany({
    include: { channels: true },
  });

  for (const company of companies) {
    // Canal "principal" da empresa: o que tem o mesmo slug dela. Se a empresa
    // ainda não tem canal algum, cria-o; se já tem canais mas nenhum com o
    // slug da empresa (cenário improvável), usa o mais antigo como destino do
    // backfill para não quebrar denúncias órfãs.
    let principal = company.channels.find((c) => c.slug === company.slug);

    if (!principal && company.channels.length === 0) {
      principal = await prisma.channel.create({
        data: { companyId: company.id, name: "Principal", slug: company.slug },
      });
      console.log(
        `[${company.name}] canal "Principal" criado (slug: ${principal.slug})`,
      );
    }

    const target =
      principal ??
      [...company.channels].sort(
        (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
      )[0];

    if (!target) continue; // não deve acontecer: acabamos de criar acima

    const updated = await prisma.report.updateMany({
      where: { companyId: company.id, channelId: null },
      data: { channelId: target.id },
    });
    if (updated.count > 0) {
      console.log(
        `[${company.name}] ${updated.count} denúncia(s) vinculada(s) ao canal "${target.name}"`,
      );
    }
  }

  console.log("Backfill de canais concluído.");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
