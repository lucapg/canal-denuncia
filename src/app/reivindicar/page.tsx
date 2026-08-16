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
// Cláusula 4 do Termo de Adesão (v6). Texto conservador de propósito; pontos
// sensíveis marcados com [REVISÃO JURÍDICA].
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
            confirmação por e-mail em todo cadastro, e quem cadastra declara,
            no Termo de Adesão, ser representante autorizado da empresa. Ainda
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
            com o assunto <strong>“Reivindicação de conta — CNPJ [número]”</strong>,
            informando o nome da empresa, o CNPJ e o que você identificou
            (ex.: link do canal divulgado indevidamente).
          </p>

          <h2>Provas aceitas</h2>
          <p>
            Pelo menos <strong>uma</strong> das comprovações abaixo, sempre em
            nome da empresa titular do CNPJ:
          </p>
          <ul>
            <li>
              <strong>E-mail no domínio oficial da empresa</strong> — a forma
              mais simples: escreva (ou responda nossa verificação) a partir de
              um endereço @dominio-da-empresa correspondente ao site/registro
              público da empresa;
            </li>
            <li>
              <strong>Certificado digital e-CNPJ</strong> — documento assinado
              digitalmente com o e-CNPJ da empresa;
            </li>
            <li>
              <strong>Contrato social (ou última alteração) + documento com
              foto do representante legal</strong> que assina o pedido.
            </li>
          </ul>
          <p className="muted">
            Podemos pedir comprovação adicional se a documentação deixar
            dúvida — a conta em disputa guarda relatos potencialmente
            sensíveis, e não a entregamos sem certeza da titularidade.
          </p>

          <h2>Prazos e o que acontece</h2>
          <ul>
            <li>
              <strong>Resposta inicial em até 2 dias úteis</strong> após o
              recebimento do pedido, e conclusão da análise em até{" "}
              <strong>5 dias úteis</strong> após recebermos a documentação
              completa;
            </li>
            <li>
              Havendo indício suficiente, a conta reivindicada pode ser{" "}
              <strong>suspensa preventivamente</strong> durante a análise — o
              acesso ao painel é bloqueado para quem a criou;
            </li>
            <li>
              Comprovada a titularidade, a empresa escolhe entre{" "}
              <strong>transferir a conta</strong> (o canal passa ao controle de
              um responsável indicado pelo representante legal) ou{" "}
              <strong>encerrá-la</strong>;
            </li>
            <li>
              Relatos eventualmente recebidos pelo canal são tratados conforme
              a LGPD e a legislação aplicável: em caso de transferência, passam
              ao controle da empresa titular (controladora dos dados); em caso
              de encerramento, são eliminados ou preservados conforme
              obrigação legal de guarda, avaliado caso a caso.{" "}
              <strong>[REVISÃO JURÍDICA]</strong> — o tratamento dos relatos
              captados por conta não autorizada (inclusive eventual dever de
              comunicação aos denunciantes e à ANPD) deve ser validado com
              assessoria jurídica antes de qualquer descarte ou transferência.
            </li>
          </ul>

          <h2>Base no Termo de Adesão</h2>
          <p>
            A Cláusula 4 do <Link href="/termos">Termo de Adesão</Link> (desde a v6)
            exige que quem cadastra seja representante autorizado da empresa e
            reconhece este processo de reivindicação. Cadastro sem autorização
            viola o termo e autoriza a suspensão da conta.
          </p>

          <p className="muted" style={{ marginBottom: 0 }}>
            Página informativa — não substitui o Termo de Adesão. Processo
            modelo; revise com assessoria jurídica antes da publicação
            definitiva. <strong>[REVISÃO JURÍDICA]</strong>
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
