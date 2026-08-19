import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireCompanyAccess } from "@/lib/auth/session";
import { categoryLabel } from "@/lib/constants";
import { AdminShell } from "../AdminShell";
import { PrintButton } from "./PrintButton";
import { registrarImpressaoRelatorio } from "./actions";
import { PaginatedTable } from "./PaginatedTable";
import { AuditTrail } from "./AuditTrail";
import { EmissoesPlataforma, paraPainel } from "./EmissoesPlataforma";
import { listarEmissoesDaEmpresa } from "@/lib/relatorio-fiscalizacao";
import { emissaoVisivelPorDia } from "@/lib/caso/acesso";
import { diaISO } from "@/lib/relatorio-fiscalizacao/datas";
import { StatusBadge } from "@/components/StatusBadge";
import { fmtData, fmtDataHora, fmtDuracao } from "@/lib/formato";
import {
  listarDenunciasVisiveis,
  listarUnidades,
  listarTrilhaVisivel,
  mapaNomesDosAdmins,
} from "@/lib/painel-relatorio/consulta";
import { resumoExecutivo, contarPorUnidade } from "@/lib/painel-relatorio/kpis";
import { montarLinhasDaTrilha } from "@/lib/painel-relatorio/trilha";

// O relatório NUNCA exibe conteúdo de denúncias (relatos, notas, mensagens são
// criptografados). Apenas metadados: protocolo, categoria, status, datas e
// contagens. Nomes de administradores podem aparecer (rastreabilidade); a
// identidade e o relato do denunciante jamais.
//
// Consultas em src/lib/painel-relatorio/consulta.ts (compartilhadas com a
// exportação CSV), KPIs em kpis.ts e trilha em trilha.ts — esta página é
// consulta + render.

export default async function RelatorioPage() {
  // Guard do painel: exige login e redireciona para /admin/assinatura se o
  // trial venceu (o canal público do denunciante nunca é bloqueado).
  const admin = await requireCompanyAccess();

  const company = await prisma.company.findUnique({
    where: { id: admin.companyId },
    select: { name: true },
  });
  if (!company) redirect("/admin/login");

  const generatedAt = new Date();

  // Abrir a página NÃO grava evento (é um GET). O que fica na trilha, como
  // RELATORIO_GERADO, é o ato de EXPORTAR: o CSV registra na rota de download
  // e "Imprimir / salvar PDF" dispara registrarImpressaoRelatorio() antes de
  // abrir o diálogo do navegador (Fase 2, §10a).

  // Unidades (canais) da empresa: com mais de uma, o resumo executivo ganha a
  // quebra "Por unidade".
  const channels = await listarUnidades(admin);
  const multiUnit = channels.length > 1;

  // Denúncias (só metadados) visíveis a quem gera — a triagem de conflito de
  // interesse vale aqui como na listagem — e a trilha com o mesmo filtro.
  const { reports, blockedReportIds } = await listarDenunciasVisiveis(admin);
  const audits = await listarTrilhaVisivel(admin, blockedReportIds);

  // Relatórios de verificação emitidos PELA PLATAFORMA (Termo, cl. 8):
  // listagem só para o papel ADMIN (decisão 2 do plano — cobre 100% dos
  // casos, inclusive os bloqueados pela triagem); GESTOR nem consulta.
  //
  // Reivindicação de conta (cláusula 4.4): emissões que alcançam datas
  // anteriores ao marco somem da lista. Fechar só o download não bastava — a
  // lista mostra o CÓDIGO, e /verificar é público e informa período e total de
  // casos, então o titular bloqueado copiava o código e lia o total pela porta
  // da frente (check de 18/08/2026). É a mesma razão pela qual o GESTOR não vê
  // esses eventos na trilha.
  const emissoesPlataforma =
    admin.role === "ADMIN"
      ? (await listarEmissoesDaEmpresa(admin.companyId))
          .filter((e) => emissaoVisivelPorDia(e.periodoInicioDia, admin, diaISO))
          .map(paraPainel)
      : [];

  const adminName = await mapaNomesDosAdmins(audits);

  // ---- Resumo executivo ----
  const resumo = resumoExecutivo(reports, audits);
  const {
    total,
    anonimas: anonymous,
    identificadas: identified,
    porStatus: byStatus,
    porCategoria: byCategory,
    tempoMedioPrimeiraResposta: avgFirstResponse,
    tempoMedioConclusao: avgConclusion,
    inicioPeriodo: periodStart,
  } = resumo;
  // Quebra por unidade — só faz sentido com mais de um canal.
  const byChannel = multiUnit ? contarPorUnidade(reports, channels) : [];

  const auditRows = montarLinhasDaTrilha(audits, adminName);

  return (
    <AdminShell admin={admin} active="none">
      <div className="report-doc">
        <div className="report-actions no-print">
          <div>
            <h1 style={{ marginBottom: 4 }}>Relatório de conformidade</h1>
            <p className="muted" style={{ margin: 0 }}>
              Documento pronto para apresentar à fiscalização. Contém apenas
              metadados — nenhum relato, mensagem ou identidade de denunciante é
              exibido.
            </p>
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              flex: "0 0 auto",
              minWidth: "auto",
            }}
          >
            <a className="btn btn-secondary" href="/admin/relatorio/csv">
              Exportar CSV
            </a>
            <PrintButton antesDeImprimir={registrarImpressaoRelatorio} />
          </div>
        </div>

        {/* ---- Relatórios emitidos pela plataforma (só na tela) ---- */}
        <EmissoesPlataforma role={admin.role} emissoes={emissoesPlataforma} />

        {/* ---- Cabeçalho do relatório (aparece na impressão) ---- */}
        <div className="card report-header">
          <div className="report-brand">
            Relatório de conformidade — Canal de denúncias
          </div>
          <h2 style={{ marginBottom: 12 }}>{company.name}</h2>
          <div className="report-meta">
            <div>
              <span className="report-meta-label">Período coberto</span>
              <span>
                {periodStart
                  ? `${fmtData(periodStart)} a ${fmtData(generatedAt)}`
                  : "Sem denúncias registradas"}
              </span>
            </div>
            <div>
              <span className="report-meta-label">Gerado em</span>
              <span>{fmtDataHora(generatedAt)}</span>
            </div>
            <div>
              <span className="report-meta-label">Gerado por</span>
              <span>
                {admin.name} ({admin.email})
              </span>
            </div>
          </div>
        </div>

        {/* ---- Resumo executivo em números ---- */}
        <div className="card">
          <h2>Resumo executivo</h2>

          <div className="report-kpis">
            <div className="report-kpi">
              <span className="report-kpi-num">{total}</span>
              <span className="report-kpi-label">Denúncias recebidas</span>
            </div>
            <div className="report-kpi">
              <span className="report-kpi-num">
                {resumo.pctAnonimas}% / {resumo.pctIdentificadas}%
              </span>
              <span className="report-kpi-label">
                Anônimas ({anonymous}) / identificadas ({identified})
              </span>
            </div>
            <div className="report-kpi">
              <span className="report-kpi-num">
                {avgFirstResponse !== null ? fmtDuracao(avgFirstResponse) : "—"}
              </span>
              <span className="report-kpi-label">
                Tempo médio de 1ª resposta
              </span>
            </div>
            <div className="report-kpi">
              <span className="report-kpi-num">
                {avgConclusion !== null ? fmtDuracao(avgConclusion) : "—"}
              </span>
              <span className="report-kpi-label">
                Tempo médio até conclusão
              </span>
            </div>
          </div>

          <div className="report-split">
            <div>
              <h3>Por status</h3>
              <table>
                <tbody>
                  {byStatus.map((s) => (
                    <tr key={s.value}>
                      <td>
                        <StatusBadge status={s.value} />
                      </td>
                      <td style={{ textAlign: "right", fontWeight: 600 }}>
                        {s.count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h3>Por categoria</h3>
              {byCategory.length === 0 ? (
                <p className="muted">Nenhuma denúncia registrada.</p>
              ) : (
                <table>
                  <tbody>
                    {byCategory.map((c) => (
                      <tr key={c.value}>
                        <td>{c.label}</td>
                        <td style={{ textAlign: "right", fontWeight: 600 }}>
                          {c.count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Quebra por unidade — só faz sentido com mais de um canal. */}
          {multiUnit && (
            <div style={{ marginTop: 18 }}>
              <h3>Por unidade</h3>
              <table>
                <tbody>
                  {byChannel.map((c) => (
                    <tr key={c.id}>
                      <td>{c.label}</td>
                      <td style={{ textAlign: "right", fontWeight: 600 }}>
                        {c.count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ---- Tabela de denúncias (metadados) ---- */}
        <div className="card">
          <h2>Denúncias registradas</h2>
          {total === 0 ? (
            <p className="muted">Nenhuma denúncia no período.</p>
          ) : (
            <PaginatedTable
              itemLabel="denúncias"
              head={
                <tr>
                  <th>Protocolo</th>
                  <th>Categoria</th>
                  <th>Status</th>
                  <th>Identificação</th>
                  <th>Recebida em</th>
                  <th>Última atualização</th>
                  <th>Mensagens</th>
                </tr>
              }
              rows={reports.map((r) => (
                <tr key={r.id}>
                  <td>
                    <code>{r.protocol}</code>
                  </td>
                  <td>{categoryLabel(r.category)}</td>
                  <td>
                    <StatusBadge status={r.status} />
                  </td>
                  <td>{r.isAnonymous ? "Anônima" : "Identificada"}</td>
                  <td>{fmtDataHora(r.createdAt)}</td>
                  <td>{fmtDataHora(r.updatedAt)}</td>
                  <td>{r._count.messages}</td>
                </tr>
              ))}
            />
          )}
        </div>

        {/* ---- Trilha de auditoria consolidada ---- */}
        <div className="card">
          <h2>Trilha de auditoria</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            Registro dos eventos do canal, do mais recente para o mais antigo.
            Cada ação fica associada a quem a realizou, garantindo
            rastreabilidade.
          </p>
          {auditRows.length === 0 ? (
            <p className="muted">Nenhum evento registrado.</p>
          ) : (
            <AuditTrail rows={auditRows} />
          )}
        </div>

        {/* ---- Bloco de conformidade ---- */}
        <div className="card report-compliance">
          <h2>Base legal e o que este relatório evidencia</h2>
          <p>
            Este relatório demonstra a operação de um canal de denúncias com
            recebimento, acompanhamento, tratamento e rastreabilidade dos
            relatos, preservando o anonimato do denunciante. Ele serve como
            evidência documental para as seguintes exigências:
          </p>
          <ul>
            <li>
              <strong>Lei nº 14.457/2022</strong> — institui o Programa Emprega
              + Mulheres e obriga a criação de canais de denúncia e de
              mecanismos de recebimento e acompanhamento de denúncias de assédio
              e violência no âmbito da CIPA.
            </li>
            <li>
              <strong>NR-1, item 1.4.1.1</strong> — no âmbito do gerenciamento
              de riscos ocupacionais, inclusive os riscos psicossociais, cabe à
              organização adotar mecanismos para recebimento e tratamento de
              informações e denúncias, mantendo o devido registro.
            </li>
            <li>
              <strong>Lei nº 12.846/2013</strong> (Lei Anticorrupção) — entre os
              parâmetros de um programa de integridade avaliado, estão canais de
              denúncia abertos e a existência de trilhas que assegurem a
              apuração e o tratamento das ocorrências.
            </li>
          </ul>
          <p className="muted">
            Os campos sensíveis das denúncias (relato, identidade e mensagens)
            são armazenados de forma criptografada e não são reproduzidos neste
            documento. São apresentados apenas metadados — protocolo, categoria,
            status, datas e contagens — suficientes para comprovar o
            funcionamento do canal sem expor a pessoa denunciante.
          </p>
          <p className="muted" style={{ marginBottom: 0 }}>
            Guarda recomendada: conserve este relatório em arquivo seguro pelo
            prazo prescricional trabalhista (5 anos na vigência do contrato de
            trabalho e até 2 anos após o desligamento — art. 7º, XXIX, da
            CF/88). Ele é a evidência de que cada relato foi apurado com
            diligência e prazo, e a trilha de auditoria acima demonstra quem fez
            o quê, e quando.
          </p>
        </div>

        <p className="muted no-print" style={{ textAlign: "center" }}>
          A geração deste relatório foi registrada na trilha de auditoria.
        </p>
      </div>
    </AdminShell>
  );
}
