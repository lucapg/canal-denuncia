// Auditoria porte x headcount: lista empresas cujo porte oficial na Receita
// não fecha com o número de colaboradores declarado no cadastro.
//
// Em produção (dentro do container, usa o banco do volume):
//   docker exec farolseguro-app node scripts/audita-porte.js
// Em dev:
//   DATABASE_URL=file:./prisma/dev.db node scripts/audita-porte.js
//
// JS puro (sem TypeScript/tsx) de propósito: o runtime standalone do container
// não carrega devDependencies.

const { PrismaClient } = require("@prisma/client");

// Faixas por FATURAMENTO da Receita usadas como teto plausível de equipe:
// MICRO EMPRESA fatura até R$ 360 mil/ano — não sustenta folha de 50+ pessoas;
// EPP fatura até R$ 4,8 mi/ano — não sustenta 200+. Limiares generosos de
// propósito, para não gerar falso positivo com empresa enxuta.
function porteConflita(porte, headcount) {
  if (!porte || !headcount) return false;
  if (porte === "MICRO EMPRESA" && headcount > 50) return true;
  if (porte === "EMPRESA DE PEQUENO PORTE" && headcount > 200) return true;
  return false;
}

async function main() {
  const prisma = new PrismaClient();
  const companies = await prisma.company.findMany({
    select: {
      name: true,
      cnpj: true,
      plan: true,
      status: true,
      headcount: true,
      cnpjPorte: true,
      cnpjCapitalSocial: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
  await prisma.$disconnect();

  const semPorte = companies.filter((c) => c.cnpj && !c.cnpjPorte).length;
  const divergentes = companies.filter((c) =>
    porteConflita(c.cnpjPorte, c.headcount),
  );

  console.log(`Empresas: ${companies.length}`);
  console.log(`Sem porte capturado (cadastro antigo ou BrasilAPI fora): ${semPorte}`);
  console.log(`Divergentes: ${divergentes.length}\n`);

  for (const c of divergentes) {
    console.log(
      `⚠ ${c.name} — CNPJ ${c.cnpj} — porte ${c.cnpjPorte}, ` +
        `${c.headcount} colaboradores declarados, plano ${c.plan} (${c.status})` +
        (c.cnpjCapitalSocial
          ? `, capital social R$ ${c.cnpjCapitalSocial.toLocaleString("pt-BR")}`
          : ""),
    );
  }
  if (divergentes.length === 0) {
    console.log("Nenhuma divergência encontrada.");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
