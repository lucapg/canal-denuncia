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

// Resultado do checkout, consumido pelo CheckoutButton (client): a fatura
// abre em OUTRA aba para o painel do FarolSeguro continuar aberto — por isso
// a action devolve a URL em vez de redirecionar (redirect de server action
// navegaria a aba atual). url null = assinatura criada mas a fatura ainda não
// materializou; ela chega por e-mail e o botão avisa.
export type CheckoutResult =
  | { ok: true; url: string | null }
  | { ok: false; motivo: "indisponivel" | "erro" };

// Inicia o checkout self-service no Asaas para o ciclo escolhido. A FAIXA vem
// SEMPRE do headcount gravado no cadastro (tierForHeadcount) — o cliente
// escolhe só o ciclo; reenquadramento de faixa é com o comercial (Cláusula 4).
//
// A ativação da assinatura NÃO acontece aqui: quem grava status/vigência é o
// webhook (/api/asaas/webhook), na confirmação do pagamento. Aqui só criamos
// cliente + assinatura no Asaas e devolvemos a URL da fatura.
export async function iniciarCheckout(
  cycle: BillingCycle,
): Promise<CheckoutResult> {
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
    return { ok: false, motivo: "indisponivel" };
  }

  // Enterprise não tem checkout self-service (proposta dedicada) — a página
  // nem mostra os botões, mas o reforço no servidor fica.
  const tier = tierForHeadcount(company.headcount);
  if (tier === "ENTERPRISE") {
    return { ok: false, motivo: "indisponivel" };
  }

  const value = cycle === "mensal" ? tier.monthly : annualPriceForTier(tier);
  const description =
    `${BRAND.name} — assinatura ${cycle}, faixa ${tier.label} colaboradores`;

  let invoiceUrl: string | null = null;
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
    return { ok: false, motivo: "erro" };
  }

  return { ok: true, url: invoiceUrl };
}
