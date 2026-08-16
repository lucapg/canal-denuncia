import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { normalizarCodigo } from "@/lib/relatorio-fiscalizacao";
import { FormularioCodigo } from "./FormularioCodigo";
import { VerificarShell } from "./VerificarShell";

// /verificar — entrada pública da verificação de relatórios emitidos pela
// plataforma (Termo v9, cl. 8): o auditor digita o código impresso no PDF/CSV
// e é levado a /verificar/<código>. Sem login, sem tracking, noindex. Esta
// página não consulta o banco (só normaliza); a consulta e o rate limit
// ficam em /verificar/[codigo]. Um código malformado mostra aqui a mesma
// resposta uniforme "Código não encontrado" (não distingue inválido de
// inexistente).

export const metadata: Metadata = {
  title: `Verificar relatório — ${BRAND.name}`,
  description:
    "Confira a autenticidade de um relatório de verificação emitido pela plataforma FarolSeguro a partir do código impresso no documento.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function VerificarPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await props.searchParams;
  const digitado = typeof sp.codigo === "string" ? sp.codigo.slice(0, 40) : "";
  const codigo = digitado ? normalizarCodigo(digitado) : null;
  if (codigo) redirect(`/verificar/${codigo}`);
  const naoEncontrado = digitado.length > 0 && !codigo;

  return (
    <VerificarShell>
      <section className="vf-folha" aria-labelledby="vf-titulo">
        {naoEncontrado ? (
          <div className="vf-selo vf-selo--neutro" role="status">
            <span className="vf-selo-icone" aria-hidden="true">
              ?
            </span>
            <span className="vf-selo-texto">
              <strong>Código não encontrado</strong>
              <span>Confira o código digitado e tente de novo.</span>
            </span>
          </div>
        ) : null}
        <h1 id="vf-titulo" className="vf-titulo">
          Este relatório é <em>autêntico</em>?
        </h1>
        <p className="vf-lead">
          Relatórios de verificação do canal de denúncias emitidos pela
          plataforma trazem um código público. Digite-o para confirmar que o
          documento existe, ver a empresa, o período e a data de emissão, e
          conferir os resumos SHA-256 do arquivo que você recebeu.
        </p>
        <FormularioCodigo valorInicial={naoEncontrado ? digitado : ""} autoFocus />
      </section>
    </VerificarShell>
  );
}
