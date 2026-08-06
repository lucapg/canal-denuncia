"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionAdmin } from "@/lib/session";
import { BRAND } from "@/lib/brand";
import {
  tierForHeadcount,
  annualPriceForTier,
  type BillingCycle,
} from "@/lib/billing";
import {
  asaasConfigured,
  ensureCustomer,
  deleteSubscription,
  createSubscription,
  firstPaymentUrl,
} from "@/lib/asaas";

// Inicia o checkout self-service no Asaas para o ciclo escolhido. A FAIXA vem
// SEMPRE do headcount gravado no cadastro (tierForHeadcount) — o cliente
// escolhe só o ciclo; reenquadramento de faixa é com o comercial (Cláusula 4).
//
// A ativação da assinatura NÃO acontece aqui: quem grava status/vigência é o
// webhook (/api/asaas/webhook), na confirmação do pagamento. Aqui só criamos
// cliente + assinatura no Asaas e mandamos a pessoa para a fatura.
//
// ATENÇÃO: redirect() lança NEXT_REDIRECT — por isso nenhuma chamada a
// redirect fica dentro do try/catch das chamadas de API (senão o catch
// engoliria a navegação). O destino é decidido antes, o redirect vem depois.
export async function iniciarCheckout(cycle: BillingCycle): Promise<void> {
  const admin = await getSessionAdmin();
  if (!admin) redirect("/admin/login");

  const company = await prisma.company.findUnique({
    where: { id: admin.companyId },
    select: {
      id: true,
      name: true,
      cnpj: true,
      headcount: true,
      billingEmail: true,
      asaasCustomerId: true,
      asaasSubscriptionId: true,
    },
  });

  // Guarda-chuvas: sem gateway configurado, sem CNPJ (contas antigas) ou ciclo
  // fora do esperado — a página segue oferecendo o caminho por e-mail.
  const cicloValido = cycle === "mensal" || cycle === "anual";
  if (!company || !company.cnpj || !cicloValido || !asaasConfigured()) {
    redirect("/admin/assinatura?checkout=indisponivel");
  }

  // Enterprise não tem checkout self-service (proposta dedicada) — a página
  // nem mostra os botões, mas o reforço no servidor fica.
  const tier = tierForHeadcount(company.headcount);
  if (tier === "ENTERPRISE") {
    redirect("/admin/assinatura?checkout=indisponivel");
  }

  const value = cycle === "mensal" ? tier.monthly : annualPriceForTier(tier);
  const description =
    `${BRAND.name} — assinatura ${cycle}, faixa ${tier.label} colaboradores`;

  let invoiceUrl: string | null = null;
  let falhou = false;
  try {
    // ensureCustomer SEMPRE roda (procura por CNPJ e reutiliza): self-heal
    // caso o cliente tenha sido removido no painel do Asaas.
    const customerId = await ensureCustomer({
      companyId: company.id,
      name: company.name,
      cnpj: company.cnpj,
      email: company.billingEmail ?? admin.email,
    });
    if (customerId !== company.asaasCustomerId) {
      await prisma.company.update({
        where: { id: company.id },
        data: { asaasCustomerId: customerId },
      });
    }

    // Clique novo = intenção nova (renovação ou troca de ciclo): remove a
    // assinatura anterior no Asaas para nunca haver duas cobranças
    // recorrentes ativas (404 é tolerado dentro de deleteSubscription).
    if (company.asaasSubscriptionId) {
      await deleteSubscription(company.asaasSubscriptionId);
    }

    const subscriptionId = await createSubscription({
      customerId,
      companyId: company.id,
      value,
      cycle: cycle === "mensal" ? "MONTHLY" : "YEARLY",
      description,
    });
    await prisma.company.update({
      where: { id: company.id },
      data: { asaasSubscriptionId: subscriptionId },
    });

    // A assinatura já existe daqui em diante: se a busca da fatura falhar,
    // NÃO é erro de checkout — a cobrança chega por e-mail (fluxo "email").
    try {
      invoiceUrl = await firstPaymentUrl(subscriptionId);
    } catch {
      invoiceUrl = null;
    }
  } catch (e) {
    // Mensagens de asaas.ts nunca contêm a API key — seguro logar.
    console.error(
      "[checkout] falha na API Asaas:",
      e instanceof Error ? e.message : e,
    );
    falhou = true;
  }

  if (falhou) redirect("/admin/assinatura?checkout=erro");
  // Redirect externo: o Next aceita URL absoluta — vai direto à fatura Asaas.
  if (invoiceUrl) redirect(invoiceUrl);
  redirect("/admin/assinatura?checkout=email");
}
