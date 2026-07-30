import { redirect } from "next/navigation";
import { getSessionAdmin } from "@/lib/session";
import { SettingsShell } from "../SettingsShell";
import { SenhaForm } from "./SenhaForm";

// Troca de senha do PRÓPRIO usuário logado (qualquer papel): exige a senha
// atual e derruba as demais sessões. Ninguém altera a senha de outra pessoa —
// para contas novas ou esquecidas, o caminho é o link por e-mail.
export default async function SenhaPage() {
  const admin = await getSessionAdmin();
  if (!admin) redirect("/admin/login");

  return (
    <SettingsShell admin={admin} active="senha">
      <div style={{ maxWidth: 640 }}>
        <h2 className="settings-title">Alterar senha</h2>
        <p className="muted">
          Conectado como <strong>{admin.name}</strong> ({admin.email}). Ao
          alterar a senha, os outros dispositivos conectados são desconectados.
        </p>
        <div className="card">
          <SenhaForm />
        </div>
      </div>
    </SettingsShell>
  );
}
