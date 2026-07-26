import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionAdmin } from "@/lib/session";
import { BrandMark } from "@/components/BrandLogo";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const admin = await getSessionAdmin();
  if (admin) redirect("/admin");

  return (
    <main className="container" style={{ maxWidth: 460 }}>
      <header style={{ textAlign: "center", margin: "8px 0 22px" }}>
        <Link
          href="/"
          className="brand-mark"
          style={{ fontSize: "1.35rem", justifyContent: "center" }}
        >
          <BrandMark glyphSize={22} />
        </Link>
        <h1 style={{ marginTop: 16 }}>Painel do responsável</h1>
        <p className="muted">Acesso restrito à equipe que trata as denúncias.</p>
      </header>
      <LoginForm />
    </main>
  );
}
