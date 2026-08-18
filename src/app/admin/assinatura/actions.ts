"use server";

import { createHash } from "crypto";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionAdmin } from "@/lib/auth/session";
import { rateLimit } from "@/lib/auth/ratelimit";
import { BRAND } from "@/lib/brand";
import {
  faixaPorColaboradores,
  precosVigentes,
  ehCondicaoDeFundador,
  type CicloDaOferta,
} from "@/lib/billing/assinatura";
import {
  asaasConfigured,
  ensureCustomer,
  cancelOutstandingPayments,
  deleteSubscription,
  createSubscription,
  firstPaymentUrl,
} from "@/lib/billing/asaas";
import { withCompanyCheckoutLock } from "@/lib/billing/checkout-lock";

// Resultado do checkout, consumido pelo CheckoutButton (client): a fatura
// abre em OUTRA aba para o painel do FarolSeguro continuar aberto — por isso
// a action devolve a URL em vez de redirecionar (redirect de server action
// navegaria a aba atual). url null = assinatura criada mas a fatura ainda não
// materializou; ela chega por e-mail e o botão avisa.
//
// Não é um ActionState (src/lib/action-state.ts) de propósito: não passa por
// useActionState e o botão precisa distinguir o MOTIVO da recusa — união
// discriminada é o padrão certo aqui (levantamento §2b).
export type CheckoutResult =
  | { ok: true; url: string | null }
  | { ok: false; motivo: "indisponivel" | "erro" };

// Inicia o checkout self-service no Asaas para o ciclo escolhido. A FAIXA vem
// SEMPRE do headcount gravado no cadastro (faixaPorColaboradores) — o cliente
// escolhe só o ciclo; reenquadramento de faixa é com o comercial (Cláusula 4).
//
// A ativação da assinatura NÃO acontece aqui: quem grava status/vigência é o
// webhook (/api/asaas/webhook), na confirmação do pagamento. Aqui só criamos
// cliente + assinatura no Asaas e devolvemos a URL da fatura.
export async function iniciarCheckout(
  cycle: CicloDaOferta,
): Promise<CheckoutResult> {
  const admin = await getSessionAdmin();
  if (!admin) redirect("/admin/login");

  // Só o ADMIN da conta opera a assinatura (o menu já esconde a página do
  // GESTOR, mas a action é chamável direto): um clique aqui APAGA a assinatura
  // Asaas ativa e cria outra — não é para qualquer papel. Motivo "erro" porque
  // o CheckoutButton só conhece erro/indisponivel; o GESTOR nem vê o botão.
  if (admin.role !== "ADMIN") {
    return { ok: false, motivo: "erro" };
  }

  // Freio por empresa ANTES de falar com o Asaas: cada checkout deleta e
  // recria a assinatura lá — cliques em rajada (ou script) não devem virar
  // dezenas de chamadas à API do gateway.
  if (!rateLimit("checkout", admin.companyId).ok) {
    return { ok: false, motivo: "erro" };
  }

  return withCompanyCheckoutLock(admin.companyId, async () => {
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
        asaasCheckoutIdempotencyKey: true,
        founderMonthlyPrice: true,
        founderPriceUntil: true,
      },
    });

    // Guarda-chuvas: sem gateway configurado, sem CNPJ (contas antigas) ou ciclo
    // fora do esperado — a página segue oferecendo o caminho por e-mail.
    const cicloValido = cycle === "mensal" || cycle === "anual";
    if (!company || !company.cnpj || !cicloValido || !asaasConfigured()) {
      return { ok: false, motivo: "indisponivel" };
    }

    // O preço cobrado é o VIGENTE: a condição de fundador, quando existe,
    // substitui a faixa (docs/trafego/carta-fundador.md). Enterprise não tem
    // checkout self-service (proposta dedicada) — a página nem mostra os
    // botões, mas o reforço no servidor fica; fundador nunca cai aí, porque o
    // valor registrado dispensa a faixa.
    const precos = precosVigentes(company);
    if (!precos) {
      return { ok: false, motivo: "indisponivel" };
    }
    const value = cycle === "mensal" ? precos.mensal : precos.anual;

    const faixa = faixaPorColaboradores(company.headcount);
    const description = ehCondicaoDeFundador(company)
      ? `${BRAND.name} — assinatura ${cycle}, condição de fundador`
      : `${BRAND.name} — assinatura ${cycle}, faixa ${faixa === "ENTERPRISE" ? "—" : faixa.label} colaboradores`;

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

      // A mesma empresa/ciclo no mesmo dia reutiliza a chave por 24h. Ela fica
      // persistida antes do POST para que um timeout possa ser repetido com a
      // mesma idempotency-key, sem depender da memória deste processo.
      // O VALOR entra na chave: se a condição de fundador for registrada (ou
      // removida) no mesmo dia de um checkout, a chave muda e a assinatura é
      // recriada com o preço certo. Sem isso, o ramo de retry devolveria a
      // assinatura antiga — cobrando o valor velho por mais um ciclo.
      const idempotencyKey = createHash("sha256")
        .update(
          `${company.id}:${cycle}:${value}:${new Date().toISOString().slice(0, 10)}`,
        )
        .digest("hex");

      // Retry depois de o POST e a gravação terem terminado: não cancela a
      // assinatura que já foi criada, nem abre outra.
      if (
        company.asaasCheckoutIdempotencyKey === idempotencyKey &&
        company.asaasSubscriptionId
      ) {
        invoiceUrl = await firstPaymentUrl(company.asaasSubscriptionId).catch(
          () => null,
        );
        return { ok: true, url: invoiceUrl };
      }

      // Clique novo = intenção nova: primeiro cancela apenas cobranças antigas
      // PENDING/OVERDUE, preservando qualquer pagamento recebido, e então remove
      // a assinatura recorrente anterior.
      if (company.asaasSubscriptionId) {
        await cancelOutstandingPayments(company.asaasSubscriptionId);
        await deleteSubscription(company.asaasSubscriptionId);
      }

      // Limpa o id local antes do POST: se houver timeout, o retry sabe que ainda
      // deve repetir a criação usando a mesma chave, não o id antigo.
      await prisma.company.update({
        where: { id: company.id },
        data: {
          asaasSubscriptionId: null,
          asaasCheckoutIdempotencyKey: idempotencyKey,
        },
      });

      const subscriptionId = await createSubscription({
        customerId,
        companyId: company.id,
        value,
        cycle: cycle === "mensal" ? "MONTHLY" : "YEARLY",
        description,
        idempotencyKey,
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
  });
}
