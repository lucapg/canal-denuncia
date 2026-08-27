import Link from "next/link";
import { requireCompanyAccess } from "@/lib/auth/session";
import { publicBaseUrl } from "@/lib/public-url";
import { listarUnidadesDaEmpresa } from "@/lib/empresa/unidades";
import { SettingsShell } from "../../SettingsShell";
import { Notice } from "@/components/Notice";
import { AcoesDaUnidade, FormNovaFilial } from "./UnidadeForms";

// Cadastro de unidades (matriz e filiais) do canal. O contrato é um só, pelo
// CNPJ da matriz (Company.cnpj); cada filial vive no mesmo painel com um
// endereço público próprio (/c/[slug]). A lista aparece para ADMIN e GESTOR;
// criar, editar e excluir são do ADMIN — os formulários nem são renderizados
// para GESTOR, e o domínio (src/lib/empresa/unidades.ts) barra de novo no
// servidor.
export default async function UnidadesPage() {
  // Guard do painel: exige login e redireciona para /admin/assinatura se o
  // trial venceu (o canal público do denunciante nunca é bloqueado).
  const admin = await requireCompanyAccess();
  const ehAdmin = admin.role === "ADMIN";

  const [unidades, base] = await Promise.all([
    listarUnidadesDaEmpresa(admin.companyId),
    publicBaseUrl(),
  ]);

  return (
    <SettingsShell admin={admin} active="unidades">
      <h2 className="settings-title">Unidades</h2>
      <p className="muted">
        A matriz e as filiais da empresa, todas no mesmo painel e no mesmo
        contrato (pelo CNPJ da matriz). Cada unidade tem um endereço público
        próprio de denúncias, e o painel e o relatório separam os casos por
        unidade.
      </p>

      <Notice>
        O endereço de cada filial pode ser divulgado internamente na própria
        unidade — assim cada relato já chega marcado com a filial. Se preferir,
        a empresa pode divulgar só o endereço geral (o da matriz): com mais de
        uma unidade cadastrada, o formulário do relato deixa o denunciante
        indicar em qual unidade o fato aconteceu. QR code e cartaz de cada
        endereço ficam em <Link href="/admin/divulgacao">Divulgação</Link>. O nome
        de cada unidade aparece no formulário público do canal — evite nomes
        que exponham informação sensível.
      </Notice>

      <div className="card">
        <h2>Unidades cadastradas</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Unidade</th>
                <th>CNPJ</th>
                <th>Endereço público</th>
                <th>Denúncias</th>
                {ehAdmin && <th />}
              </tr>
            </thead>
            <tbody>
              {unidades.map((u) => (
                <tr key={u.id}>
                  <td>
                    <span className="rep-id">
                      <span>{u.nome}</span>
                      {u.principal && (
                        <span className="rep-tag rep-tag-matriz">Matriz</span>
                      )}
                    </span>
                  </td>
                  <td>{u.cnpj ?? <span className="muted">—</span>}</td>
                  <td>
                    <code style={{ fontSize: "0.85rem" }}>
                      {base}/c/{u.slug}
                    </code>
                  </td>
                  <td>
                    {u.totalDenuncias > 0 ? (
                      u.totalDenuncias
                    ) : (
                      <span className="muted">0</span>
                    )}
                  </td>
                  {ehAdmin && (
                    <td>
                      <AcoesDaUnidade
                        unidadeId={u.id}
                        nome={u.nome}
                        cnpj={u.cnpj}
                        principal={u.principal}
                      />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted" style={{ fontSize: "0.88rem", marginBottom: 0 }}>
          A matriz é a unidade original do canal e não pode ser excluída; uma
          filial só pode ser excluída enquanto não tiver nenhuma denúncia
          registrada. Renomear uma unidade não muda o endereço público dela —
          links e QR codes já divulgados continuam valendo.
        </p>
      </div>

      {ehAdmin && (
        <div className="card">
          <h2>Cadastrar filial</h2>
          <FormNovaFilial />
        </div>
      )}
    </SettingsShell>
  );
}
