import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionAdmin } from "@/lib/session";
import { AdminTopbar } from "../AdminTopbar";
import { UserForm } from "./UserForm";
import { DeleteUserButton } from "./DeleteUserButton";

function fmt(d: Date) {
  return new Date(d).toLocaleString("pt-BR");
}

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrador",
  GESTOR: "Gestor",
};

export default async function UsuariosPage() {
  const admin = await getSessionAdmin();
  if (!admin) redirect("/admin/login");
  // Gestão de usuários é exclusiva do papel ADMIN.
  if (admin.role !== "ADMIN") redirect("/admin");

  const users = await prisma.admin.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });

  return (
    <>
      <AdminTopbar adminName={admin.name} role={admin.role} />
      <main className="container-wide">
        <h1>Usuários</h1>
        <p className="muted">
          Equipe responsável por tratar as denúncias desta empresa. Cada ação
          feita na plataforma fica registrada com o nome do usuário.
        </p>

        <div className="card">
          <h2>Usuários cadastrados</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Papel</th>
                  <th>Cadastrado em</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{ROLE_LABELS[u.role] ?? u.role}</td>
                    <td>{fmt(u.createdAt)}</td>
                    <td>
                      {u.id !== admin.id && (
                        <DeleteUserButton userId={u.id} userName={u.name} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2>Cadastrar novo usuário</h2>
          <UserForm />
        </div>
      </main>
    </>
  );
}
