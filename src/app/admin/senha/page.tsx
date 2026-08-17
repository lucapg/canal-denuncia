import { redirect } from "next/navigation";
import { getSessionAdmin } from "@/lib/auth/session";
import { SettingsShell } from "../SettingsShell";
import { SenhaForm } from "./SenhaForm";

// Troca de senha do PRÓPRIO usuário logado (qualquer papel): exige a senha
// atual e só entra em vigor depois de confirmada pelo link enviado ao e-mail
// da conta (/admin/senha/confirmar), quando todas as sessões são encerradas.
// Ninguém altera a senha de outra pessoa — para contas novas ou esquecidas, o
// caminho é o link por e-mail (/admin/recuperar).
export default async function SenhaPage() {
  const admin = await getSessionAdmin();
  if (!admin) redirect("/admin/login");

  return (
    <SettingsShell admin={admin} active="senha">
      <div style={{ maxWidth: 640 }}>
        <h2 className="settings-title">Alterar senha</h2>
        <p className="muted">
          Conectado como <strong>{admin.name}</strong> ({admin.email}). A troca
          só vale depois que você confirmar pelo link que enviamos ao seu
          e-mail; ao confirmar, todos os dispositivos conectados são
          desconectados e é preciso entrar de novo.
        </p>
        <div className="card">
          <SenhaForm />
        </div>
      </div>
    </SettingsShell>
  );
}
