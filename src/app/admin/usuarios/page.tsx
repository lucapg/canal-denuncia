import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireCompanyAccess } from "@/lib/session";
import { parseBlockedIds } from "@/lib/screening";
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
  // Guard do painel: exige login e redireciona para /admin/assinatura se o
  // trial venceu (o canal público do denunciante nunca é bloqueado).
  const admin = await requireCompanyAccess();
  // Gestão de usuários é exclusiva do papel ADMIN.
  if (admin.role !== "ADMIN") redirect("/admin");

  const users = await prisma.admin.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      sector: true,
      createdAt: true,
    },
  });

  // Casos em stand-by: TODOS os avaliadores atuais impedidos pela triagem de
  // conflito. Ninguém os vê — a saída é cadastrar alguém de outro setor.
  const reportsScreening = await prisma.report.findMany({
    where: { companyId: admin.companyId },
    select: { screeningBlockedIds: true },
  });
  const standbyCount = reportsScreening.filter((r) => {
    const blocked = parseBlockedIds(r.screeningBlockedIds);
    return users.length > 0 && users.every((u) => blocked.includes(u.id));
  }).length;

  return (
    <>
      <AdminTopbar adminName={admin.name} role={admin.role} />
      <main className="container-wide">
        <h1>Usuários</h1>
        <p className="muted">
          Equipe responsável por tratar as denúncias desta empresa. Cada ação
          feita na plataforma fica registrada com o nome do usuário. Denúncias
          que citam o nome ou o setor de um avaliador não ficam visíveis para
          ele (triagem de conflito de interesse).
        </p>

        {standbyCount > 0 && (
          <div className="notice notice-warn">
            <strong>
              {standbyCount === 1
                ? "Há 1 denúncia em stand-by"
                : `Há ${standbyCount} denúncias em stand-by`}
            </strong>{" "}
            aguardando um avaliador sem conflito de interesse: a triagem
            impediu todos os usuários atuais de acessá-la(s). Cadastre um novo
            usuário de outro setor para liberá-la(s) — o conteúdo permanece
            protegido até lá.
          </div>
        )}

        <div className="card">
          <h2>Usuários cadastrados</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Setor</th>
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
                    <td>{u.sector ?? <span className="muted">—</span>}</td>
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
