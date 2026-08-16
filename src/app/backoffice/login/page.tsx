import { redirect } from "next/navigation";
import { isBackofficeSession } from "@/lib/backoffice";
import { turnstileSiteKey } from "@/lib/turnstile";
import { LoginForm } from "./LoginForm";

export const metadata = {
  title: "Backoffice",
  robots: { index: false, follow: false },
};

// Ver comentário em ../page.tsx: sem force-dynamic, o build sem a env congela
// esta página (e o estado de sessão) estaticamente.
export const dynamic = "force-dynamic";

export default async function BackofficeLoginPage() {
  if (await isBackofficeSession()) redirect("/backoffice");
  return (
    <main className="container" style={{ maxWidth: 420, paddingTop: 80 }}>
      <h1>Backoffice</h1>
      <p className="muted">Área interna. Acesso restrito ao dono.</p>
      <LoginForm turnstileSiteKey={turnstileSiteKey()} />
    </main>
  );
}
