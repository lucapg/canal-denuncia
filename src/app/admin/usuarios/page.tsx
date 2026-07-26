import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionAdmin } from "@/lib/session";
import { AdminTopbar } from "../AdminTopbar";
import { UserForm } from "./UserForm";

function fmt(d: Date) {
  return new Date(d).toLocaleString("pt-BR");
}

export default async function UsuariosPage() {
  const admin = await getSessionAdmin();
  if (!admin) redirect("/admin/login");

  const users = await prisma.admin.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, email: true, createdAt: true },
  });

  return (
    <>
      <AdminTopbar adminName={admin.name} />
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
                  <th>Cadastrado em</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{fmt(u.createdAt)}</td>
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
