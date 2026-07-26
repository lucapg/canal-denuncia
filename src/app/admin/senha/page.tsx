import { redirect } from "next/navigation";
import { getSessionAdmin } from "@/lib/session";
import { AdminTopbar } from "../AdminTopbar";
import { SenhaForm } from "./SenhaForm";

// Troca de senha do PRÓPRIO usuário logado (qualquer papel): exige a senha
// atual e derruba as demais sessões. Ninguém altera a senha de outra pessoa —
// para contas novas ou esquecidas, o caminho é o link por e-mail.
export default async function SenhaPage() {
  const admin = await getSessionAdmin();
  if (!admin) redirect("/admin/login");

  return (
    <>
      <AdminTopbar adminName={admin.name} role={admin.role} />
      <main className="container-wide" style={{ maxWidth: 640 }}>
        <h1>Alterar senha</h1>
        <p className="muted">
          Conectado como <strong>{admin.name}</strong> ({admin.email}). Ao
          alterar a senha, os outros dispositivos conectados são desconectados.
        </p>
        <div className="card">
          <SenhaForm />
        </div>
      </main>
    </>
  );
}
