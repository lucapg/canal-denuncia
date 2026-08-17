import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import { turnstileSiteKey } from "@/lib/auth/turnstile";
import { HEADCOUNT_RANGE_VALUES } from "@/lib/billing/plans";
import { SignupForm } from "./SignupForm";

export const metadata: Metadata = {
  title: `Começar grátis — ${BRAND.name}`,
  description:
    "Cadastre sua empresa e ative o canal de denúncias na hora — 30 dias grátis para testar, sem pedir cartão.",
};

// Renderização em runtime (não estática): a site key do Turnstile vem do
// ambiente do container, que não existe no momento do build da imagem.
export const dynamic = "force-dynamic";

// Cadastro self-service (Caminho B, Fase 1): a empresa se cadastra sozinha,
// aceita o Termo de Adesão e recebe o canal provisionado na hora, em trial de
// 30 dias grátis. A conversão/cobrança é escopo da Fase 2.
//
// ?faixa=<teto>&ciclo=mensal|anual: vem do CTA de cada card de preço da
// landing (PricingSection) — pré-seleciona a faixa no formulário e registra o
// ciclo pretendido (Company.intendedBillingCycle). Param inválido/ausente cai
// no comportamento padrão (nada selecionado, ciclo mensal).
export default async function ComecarPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await props.searchParams;
  const faixaRaw = Number(typeof sp.faixa === "string" ? sp.faixa : NaN);
  const faixa = HEADCOUNT_RANGE_VALUES.includes(faixaRaw) ? faixaRaw : null;
  const ciclo = sp.ciclo === "anual" ? ("anual" as const) : ("mensal" as const);

  return (
    <div className="lp">
      {/* Sem o CTA "Começar grátis": apontaria para esta própria página. */}
      <SiteNav cta={false} />

      <main className="container-wide" style={{ maxWidth: 720 }}>
        <div style={{ margin: "32px 0 8px" }}>
          <span className="eyebrow">Comece agora</span>
          <h1 style={{ marginTop: 8 }}>
            Ative seu canal em minutos,{" "}
            <span className="hl">grátis por 30 dias</span>
          </h1>
          <p className="muted">
            Preencha os dados da sua empresa. O canal é provisionado na hora,
            sem projeto de implantação e sem pedir cartão para testar. Você usa
            o canal em produção antes de qualquer pagamento.
          </p>
        </div>

        <SignupForm
          turnstileSiteKey={turnstileSiteKey()}
          defaultHeadcount={faixa}
          intendedCycle={ciclo}
        />

        <p
          className="muted"
          style={{ margin: "20px 0 48px", fontSize: "0.9rem" }}
        >
          Ao criar o canal, você concorda com o{" "}
          <Link href="/termos">Termo de Adesão</Link>, o{" "}
          <Link href="/dpa">Acordo de Tratamento de Dados (DPA)</Link> e a{" "}
          <Link href="/privacidade">Política de Privacidade</Link>. Já tem
          conta? <Link href="/admin/login">Entrar no painel</Link>.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
