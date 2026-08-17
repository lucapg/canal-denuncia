import { redirect } from "next/navigation";
import { requireCompanyAccess } from "@/lib/auth/session";
import { settingsHomeFor } from "../SettingsShell";

// /admin/configuracoes é só a porta do hub: leva à primeira seção que o papel
// do usuário pode ver (Usuários para ADMIN; Personalização para GESTOR).
// As seções continuam nas rotas de sempre.
export default async function ConfiguracoesPage() {
  const admin = await requireCompanyAccess();
  redirect(settingsHomeFor(admin.role));
}
