import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireCompanyAccess } from "@/lib/auth/session";
import { parseBlockedIds } from "@/lib/caso/screening";
import { marcoDoAvaliador } from "@/lib/caso/acesso";
import { SettingsShell } from "../SettingsShell";
import { UserForm } from "./UserForm";
import { DeleteUserButton } from "./DeleteUserButton";
import { roleLabel } from "@/lib/constants";
import { Notice } from "@/components/Notice";
import { fmtDataHora } from "@/lib/formato";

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
  //
  // Relatos anteriores à reivindicação da conta ficam FORA desta contagem para
  // quem chegou depois dela (cláusula 4.4): o banner diria o número exato de
  // relatos congelados e ainda sugere cadastrar alguém para "liberá-los" — um
  // oráculo de volume, e um convite ao contorno (check de 18/08/2026).
  const marco = marcoDoAvaliador(admin);
  const reportsScreening = await prisma.report.findMany({
    where: {
      companyId: admin.companyId,
      ...(marco ? { createdAt: { gt: marco } } : {}),
    },
    select: { screeningBlockedIds: true },
  });
  const standbyCount = reportsScreening.filter((r) => {
    const blocked = parseBlockedIds(r.screeningBlockedIds);
    return users.length > 0 && users.every((u) => blocked.includes(u.id));
  }).length;

  return (
    <SettingsShell admin={admin} active="usuarios">
      <h2 className="settings-title">Usuários</h2>
      <p className="muted">
        Equipe responsável por tratar as denúncias desta empresa. Cada ação
        feita na plataforma fica registrada com o nome do usuário. Denúncias que
        citam o nome ou o setor de um avaliador não ficam visíveis para ele
        (triagem de conflito de interesse).
      </p>

      {standbyCount > 0 && (
        <Notice tipo="warn">
          <strong>
            {standbyCount === 1
              ? "Há 1 denúncia em stand-by"
              : `Há ${standbyCount} denúncias em stand-by`}
          </strong>{" "}
          aguardando um avaliador sem conflito de interesse: a triagem impediu
          todos os usuários atuais de acessá-la(s). Cadastre um novo usuário de
          outro setor para liberá-la(s) — o conteúdo permanece protegido até lá.
        </Notice>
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
                  <td>{roleLabel(u.role)}</td>
                  <td>{fmtDataHora(u.createdAt)}</td>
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
    </SettingsShell>
  );
}
