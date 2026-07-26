import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { BrandMark } from "@/components/BrandLogo";
import { RecuperarForm } from "./RecuperarForm";

export const metadata: Metadata = {
  title: `Recuperar senha — ${BRAND.name}`,
  robots: { index: false, follow: false },
};

export default function RecuperarPage() {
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
        <h1 style={{ marginTop: 16 }}>Recuperar acesso</h1>
        <p className="muted">Redefina a senha do painel do responsável.</p>
      </header>
      <RecuperarForm />
    </main>
  );
}
