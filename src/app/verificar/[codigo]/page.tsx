import type { Metadata } from "next";
import { CopyField } from "@/components/CopyField";
import { BRAND } from "@/lib/brand";
import { limitarPorOrigem } from "@/lib/client-key";
import {
  SOLICITANTE_TIPO_LABEL,
  buscarPorCodigoPublico,
  diaBR,
  diaISO,
  instanteBR,
  normalizarCodigo,
} from "@/lib/relatorio-fiscalizacao";
import { FormularioCodigo } from "../FormularioCodigo";
import { VerificarShell } from "../VerificarShell";
import { VerificadorArquivo } from "./VerificadorArquivo";

// /verificar/[codigo] — verificação PÚBLICA de um relatório emitido pela
// plataforma (Termo v9, cl. 8; docs/relatorio-fiscalizacao-plano.md §4).
// Server component, sem login, sem tracking, noindex. Só vê o DTO de
// buscarPorCodigoPublico (nada de prisma aqui — teste estático T2):
// empresa, período, emissão, total, tipo do solicitante e os três SHA-256.
// Resposta uniforme "Código não encontrado" para código inválido ou
// inexistente (não confirma nem nega o formato). Rate limit por origem
// (hash efêmero do IP, src/lib/client-key.ts — fora do canal do
// denunciante) + teto global.
//
// Desvio documentado: o App Router não permite a uma página definir o status
// HTTP, então "Muitas consultas" sai como página amigável (200), não 429.

export const dynamic = "force-dynamic";

const LIMITE_POR_ORIGEM = { limit: 30, windowMs: 60_000 };
const TETO_GLOBAL = { limit: 600, windowMs: 60_000 };

export const metadata: Metadata = {
  title: `Verificação de relatório — ${BRAND.name}`,
  robots: { index: false, follow: false },
};

function SeloNaoEncontrado({ digitado }: { digitado: string }) {
  return (
    <section className="vf-folha" aria-labelledby="vf-resultado">
      <div className="vf-selo vf-selo--neutro" role="status">
        <span className="vf-selo-icone" aria-hidden="true">
          ?
        </span>
        <span className="vf-selo-texto">
          <strong id="vf-resultado">Código não encontrado</strong>
          <span>Nenhum relatório corresponde a este código.</span>
        </span>
      </div>
      <p className="vf-lead">
        Confira o código impresso no documento (cabeçalho e rodapé do PDF;
        primeira linha do CSV) e tente de novo. Se o código estiver correto e
        continuar sem resultado, o documento não foi emitido por esta plataforma
        — trate-o com cautela e fale com o encarregado de dados indicado no
        rodapé.
      </p>
      <FormularioCodigo valorInicial={digitado} />
    </section>
  );
}

export default async function VerificarCodigoPage(props: {
  params: Promise<{ codigo: string }>;
}) {
  const { codigo: bruto } = await props.params;
  // O Next entrega o segmento já decodificado; o slice só limita o eco de
  // um valor arbitrário no formulário de nova tentativa.
  const digitado = bruto.slice(0, 40);

  const rl = await limitarPorOrigem(
    "verificar",
    LIMITE_POR_ORIGEM,
    TETO_GLOBAL,
  );
  if (!rl.ok) {
    return (
      <VerificarShell>
        <section className="vf-folha" aria-labelledby="vf-resultado">
          <div className="vf-selo vf-selo--neutro" role="status">
            <span className="vf-selo-icone" aria-hidden="true">
              ⏳
            </span>
            <span className="vf-selo-texto">
              <strong id="vf-resultado">Muitas consultas</strong>
              <span>Aguarde um minuto e tente de novo.</span>
            </span>
          </div>
          <p className="vf-lead">
            Para proteger o serviço, limitamos o número de verificações por
            origem em um curto intervalo. Nada foi registrado sobre você além de
            um contador temporário em memória.
          </p>
        </section>
      </VerificarShell>
    );
  }

  const v = await buscarPorCodigoPublico(digitado);
  if (!v) {
    return (
      <VerificarShell>
        <SeloNaoEncontrado digitado={normalizarCodigo(digitado) ?? digitado} />
      </VerificarShell>
    );
  }

  const revogado = v.revogadoEm != null;
  const revogadoDia = revogado ? diaBR(diaISO(v.revogadoEm as Date)) : null;

  return (
    <VerificarShell>
      <section className="vf-folha" aria-labelledby="vf-resultado">
        {revogado ? (
          <div className="vf-selo vf-selo--revogado" role="status">
            <span className="vf-selo-icone" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                width="28"
                height="28"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </span>
            <span className="vf-selo-texto">
              <strong id="vf-resultado">
                Emissão revogada em {revogadoDia}
              </strong>
              <span>
                O código existe, mas a plataforma revogou esta emissão. O
                documento não deve ser aceito como válido.
              </span>
            </span>
          </div>
        ) : (
          <div className="vf-selo vf-selo--ok" role="status">
            <span className="vf-selo-icone" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                width="30"
                height="30"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4.5 12.5l5 5L19.5 7" />
              </svg>
            </span>
            <span className="vf-selo-texto">
              <strong id="vf-resultado">Documento autêntico</strong>
              <span>
                Este código corresponde a um relatório de verificação emitido
                pela plataforma. Confira abaixo se o arquivo que você recebeu é
                o original.
              </span>
            </span>
          </div>
        )}

        <p className="vf-codigo-linha">
          <span className="vf-codigo-rotulo">Código de verificação</span>
          <code className="vf-codigo">{v.codigo}</code>
        </p>

        <h2 className="vf-h2">Dados da emissão</h2>
        <dl className="vf-dados">
          <div>
            <dt>Empresa (contratante)</dt>
            <dd>
              {v.empresaNome}
              {v.empresaCnpj ? (
                <span className="vf-dados-sub">CNPJ {v.empresaCnpj}</span>
              ) : null}
            </dd>
          </div>
          <div>
            <dt>Período coberto</dt>
            <dd>
              {diaBR(v.periodoInicioDia)} a {diaBR(v.periodoFimDia)}
            </dd>
          </div>
          <div>
            <dt>Emitido em</dt>
            <dd>{instanteBR(v.emitidoEm)} (horário de Brasília)</dd>
          </div>
          <div>
            <dt>Emitido por</dt>
            <dd>
              {v.emitidoPor.nome}
              <span className="vf-dados-sub">
                CNPJ {v.emitidoPor.cnpj} — operadora do {BRAND.name}
              </span>
            </dd>
          </div>
          <div>
            <dt>Total de casos no período</dt>
            <dd>{v.totalCasos}</dd>
          </div>
          <div>
            <dt>Solicitante</dt>
            <dd>{SOLICITANTE_TIPO_LABEL[v.solicitanteTipo]}</dd>
          </div>
        </dl>

        <h2 className="vf-h2">Integridade</h2>
        <p className="vf-texto">
          Três resumos SHA-256 identificam esta emissão. O do <em>conteúdo</em>{" "}
          está impresso no rodapé do PDF e no cabeçalho do CSV; os dos{" "}
          <em>arquivos</em> servem para conferir que o PDF ou o CSV recebido é
          byte a byte o original.
        </p>
        <div className="vf-hashes">
          <CopyField
            label="SHA-256 do conteúdo (impresso no documento)"
            value={v.conteudoHash}
          />
          <CopyField label="SHA-256 do arquivo PDF" value={v.pdfHash} />
          <CopyField label="SHA-256 do arquivo CSV" value={v.csvHash} />
        </div>

        <h2 className="vf-h2">Conferir o arquivo que você recebeu</h2>
        <VerificadorArquivo pdfHash={v.pdfHash} csvHash={v.csvHash} />
      </section>
    </VerificarShell>
  );
}
