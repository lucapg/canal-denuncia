import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { BrandMark } from "@/components/BrandLogo";
import { SiteFooter } from "@/components/SiteFooter";
import { turnstileSiteKey } from "@/lib/turnstile";
import { SignupForm } from "./SignupForm";

export const metadata: Metadata = {
  title: `Começar grátis — ${BRAND.name}`,
  description:
    "Cadastre sua empresa e ative o canal de denúncias na hora — 7 dias grátis, sem cartão de crédito.",
};

// Renderização em runtime (não estática): a site key do Turnstile vem do
// ambiente do container, que não existe no momento do build da imagem.
export const dynamic = "force-dynamic";

// Cadastro self-service (Caminho B, Fase 1): a empresa se cadastra sozinha,
// aceita o Termo de Adesão e recebe o canal provisionado na hora, em trial de
// 7 dias grátis. A conversão/cobrança é escopo da Fase 2.
export default function ComecarPage() {
  return (
    <div className="lp">
      <nav className="lp-nav">
        <div className="lp-nav-inner">
          <Link href="/" className="brand-mark">
            <BrandMark />
          </Link>
          <div className="lp-nav-links">
            <Link href="/">← Voltar ao site</Link>
          </div>
        </div>
      </nav>

      <main className="container-wide" style={{ maxWidth: 720 }}>
        <div style={{ margin: "32px 0 8px" }}>
          <span className="eyebrow">Comece agora</span>
          <h1 style={{ marginTop: 8 }}>
            Ative seu canal em minutos, <span className="hl">grátis por 7 dias</span>
          </h1>
          <p className="muted">
            Preencha os dados da sua empresa. O canal é provisionado na hora — sem
            projeto de implantação, sem cartão de crédito. Você testa com o canal
            em produção antes de qualquer pagamento.
          </p>
        </div>

        <SignupForm turnstileSiteKey={turnstileSiteKey()} />

        <p className="muted" style={{ margin: "20px 0 48px", fontSize: "0.9rem" }}>
          Ao criar o canal, você concorda com o{" "}
          <Link href="/termos">Termo de Adesão</Link> e a{" "}
          <Link href="/privacidade">Política de Privacidade</Link>. Já tem conta?{" "}
          <Link href="/admin/login">Entrar no painel</Link>.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
