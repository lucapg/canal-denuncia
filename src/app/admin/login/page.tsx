import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionAdmin } from "@/lib/auth/session";
import { turnstileSiteKey } from "@/lib/auth/turnstile";
import { BrandMark } from "@/components/BrandLogo";
import { LoginForm } from "./LoginForm";

// Login da área do cliente em split-screen: painel da marca à esquerda
// (navy, feixe do farol, missão do produto — sem fotos de banco de imagem)
// e formulário à direita. No mobile o painel vira uma faixa compacta no topo.
export default async function LoginPage() {
  const admin = await getSessionAdmin();
  if (admin) redirect("/admin");

  return (
    <main className="auth-split">
      <section className="auth-brand">
        <div className="auth-brand-inner">
          <Link href="/" className="brand-mark">
            <BrandMark glyphSize={22} />
          </Link>
          <h1>
            Um canal seguro para sua equipe falar —{" "}
            <span className="hl">e sua empresa agir.</span>
          </h1>
          <p className="auth-brand-lede">
            O FarolSeguro recebe cada relato com anonimato verificável e dá ao
            seu comitê o painel para tratar, responder e comprovar diligência.
          </p>
          <ul className="auth-trust">
            <li>Conforme a Lei 14.457/2022 e a NR-1</li>
            <li>Relatos criptografados, sem registro de IP</li>
            <li>Trilha de auditoria completa</li>
          </ul>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-panel-inner">
          <header className="auth-head">
            <h2>Bem-vindo de volta</h2>
            <p className="muted">
              Acesso restrito à equipe que trata as denúncias.
            </p>
          </header>
          <LoginForm turnstileSiteKey={turnstileSiteKey()} />
          <p className="auth-foot muted">
            Ainda não tem conta? <Link href="/comecar">Comece grátis</Link> ·{" "}
            <Link href="/">Voltar ao site</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
