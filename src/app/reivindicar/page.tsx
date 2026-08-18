import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";

export const metadata: Metadata = {
  title: `Reivindicar conta da sua empresa — ${BRAND.name}`,
  description:
    "Uma conta foi criada em nome da sua empresa sem autorização? Veja como comprovar a titularidade do CNPJ e reivindicar a suspensão ou a transferência da conta.",
};

// Processo de reivindicação de conta (degrau antifraude do self-service):
// página pública para a empresa VERDADEIRA agir quando alguém — ex.: um
// funcionário mal-intencionado — cria conta em nome dela para captar relatos.
// Linkada no rodapé do site, na página pública do canal (/c/[slug]) e na
// Cláusula 4 do Termo de Adesão. Texto conservador de propósito; pontos
// PENDENTE DE REVISÃO JURÍDICA (não coberto pelos pareceres de 16 e 17/08):
// o processo desta página é modelo, e o tratamento dos relatos captados por
// conta não autorizada — inclusive eventual dever de comunicação aos
// denunciantes e à ANPD antes de descarte ou transferência — precisa ser
// validado. A anotação vive aqui, no código: marcador de rascunho não deve
// aparecer para quem lê a página.
export default function ReivindicarPage() {
  const assunto = encodeURIComponent(
    "Reivindicação de conta — CNPJ 00.000.000/0000-00",
  );
  return (
    <div className="lp">
      <SiteNav />

      <main className="container-wide" style={{ maxWidth: 860 }}>
        <h1 style={{ marginTop: 32 }}>
          Reivindicar uma conta criada em nome da sua empresa
        </h1>
        <p className="muted">
          Para representantes legais de empresas. Se você é colaborador e quer
          registrar uma denúncia, use o link do canal divulgado pela sua
          empresa.
        </p>

        <div className="card">
          <h2 style={{ marginTop: 0 }}>Quando usar este processo</h2>
          <p>
            O {BRAND.name} exige CNPJ válido e ativo na Receita Federal e
            confirmação por e-mail em todo cadastro, e quem cadastra declara, no
            Termo de Adesão, ser representante autorizado da empresa. Ainda
            assim, uma pessoa sem autorização — por exemplo, um funcionário
            agindo por conta própria — pode ter criado um canal em nome da sua
            empresa. Se esse é o seu caso, a empresa titular do CNPJ pode{" "}
            <strong>reivindicar a conta</strong>: comprovada a titularidade,
            suspendemos o acesso de quem a criou e transferimos ou encerramos a
            conta.
          </p>

          <h2>Como reivindicar</h2>
          <p>
            Envie um e-mail para{" "}
            <a href={`mailto:${BRAND.contactEmail}?subject=${assunto}`}>
              {BRAND.contactEmail}
            </a>{" "}
            com o assunto{" "}
            <strong>“Reivindicação de conta — CNPJ [número]”</strong>,
            informando o nome da empresa, o CNPJ e o que você identificou (ex.:
            link do canal divulgado indevidamente).
          </p>

          <h2>Documentos exigidos</h2>
          <p>
            A documentação abaixo é <strong>cumulativa</strong> — a conta em
            disputa guarda relatos potencialmente sensíveis, e não a entregamos
            sem certeza da titularidade (redação do parecer jurídico de
            18/08/2026):
          </p>
          <ul>
            <li>
              <strong>Contrato social consolidado ou estatuto social</strong>{" "}
              registrado, com a última alteração;
            </li>
            <li>
              <strong>Documento de identificação do administrador legal</strong>{" "}
              que assina o pedido — ou <strong>procuração</strong> com poderes
              específicos de representação, quando quem assina não for
              administrador;
            </li>
            <li>
              <strong>Validação da titularidade</strong>, por e-mail no domínio
              oficial da empresa (correspondente ao site ou ao registro público)
              ou por documento assinado com <strong>e-CNPJ (ICP-Brasil)</strong>
              .
            </li>
          </ul>
          <p className="muted">
            Podemos pedir comprovação adicional se a documentação deixar dúvida.
          </p>

          <h2>Prazos e o que acontece</h2>
          <ul>
            <li>
              <strong>Resposta inicial em até 2 dias úteis</strong> após o
              recebimento do pedido;
            </li>
            <li>
              Notificamos <strong>quem criou a conta</strong> para se manifestar
              em até <strong>5 dias úteis</strong>. Havendo fundada suspeita de
              fraude ou risco à segurança das informações, a conta pode ser{" "}
              <strong>suspensa cautelarmente</strong> durante a apuração — o
              acesso ao painel é bloqueado, e o canal público de denúncias
              continua no ar;
            </li>
            <li>
              Concluída a análise e comprovada a titularidade, a conta é{" "}
              <strong>transferida</strong> ao representante legal ou{" "}
              <strong>encerrada</strong>, conforme a empresa titular decidir;
            </li>
            <li>
              <strong>
                Os relatos já recebidos não são entregues ao novo administrador.
              </strong>{" "}
              Quem criou a conta pode ser tanto denunciante quanto denunciado, e
              quem relatou confiou naquele canal. Por isso o conteúdo dos
              relatos anteriores fica <strong>congelado</strong>, sob a mesma
              guarda cifrada; à nova gestão são disponibilizados a{" "}
              <strong>trilha de auditoria</strong> e os{" "}
              <strong>metadados consolidados</strong> dos atendimentos —
              quantidade, datas, status e movimentações, sem conteúdo. Com isso
              em mãos, a empresa decide se reabre as apurações, notificando seus
              colaboradores, ou se recomeça o fluxo a partir da transferência;
            </li>
            <li>
              Em caso de encerramento, os dados seguem a{" "}
              <Link href="/retencao">Política de Retenção</Link>.
            </li>
          </ul>

          <h2>Base no Termo de Adesão</h2>
          <p>
            A Cláusula 4 do <Link href="/termos">Termo de Adesão</Link> exige
            que quem cadastra seja representante autorizado da empresa e
            reconhece este processo de reivindicação. Cadastro sem autorização
            viola o termo e autoriza a suspensão da conta.
          </p>

          <p className="muted" style={{ marginBottom: 0 }}>
            Página informativa — não substitui o Termo de Adesão.
          </p>
        </div>

        <p className="muted" style={{ margin: "24px 0 48px" }}>
          Voltar para <Link href="/">a página inicial</Link> ou consultar a{" "}
          <Link href="/base-legal">base legal do canal de denúncias</Link>.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
