import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";

export const metadata: Metadata = {
  title: `Termo de Adesão — ${BRAND.name}`,
  description:
    "Termo de Adesão do FarolSeguro: trial gratuito de 30 dias, planos, contratação, LGPD e cancelamento.",
};

// Termo de Adesão (versão v8) — transcrição de docs/termo-de-adesao.md em JSX
// estático. Ao atualizar o texto, suba a versão aqui e em TERMS_VERSION
// (src/app/comecar/actions.ts), pois a versão fica gravada no aceite de cada
// empresa. MODELO — revisar com advogado antes de publicar em produção.
export default function TermosPage() {
  return (
    <div className="lp">
      <SiteNav />

      <main className="container-wide" style={{ maxWidth: 860 }}>
        <h1 style={{ marginTop: 32 }}>Termo de Adesão — {BRAND.name}</h1>
        <p className="muted">
          Versão v8 · {BRAND.name} · {BRAND.domain}
        </p>

        <div className="card">
          <p>
            Ao concluir o cadastro e assinalar o aceite, a empresa CONTRATANTE
            adere aos termos abaixo, que regem o uso do serviço {BRAND.name}{" "}
            (canal de denúncias em modelo SaaS) prestado por {BRAND.legalName},
            CNPJ {BRAND.legalCnpj}, que opera o produto {BRAND.name} (marca)
            (CONTRATADA).
          </p>

          <h2>1. Objeto</h2>
          <p>
            Licença de uso, não exclusiva e intransferível, da plataforma{" "}
            {BRAND.name}, que opera um canal de denúncias com recebimento,
            acompanhamento, tratamento e trilha de auditoria de relatos,
            preservando o anonimato do denunciante. A CONTRATADA fornece a
            ferramenta; a apuração e o desfecho de cada denúncia são de
            responsabilidade da CONTRATANTE.
          </p>

          <h2>2. Período gratuito (trial)</h2>
          <p>
            Os 30 (trinta) primeiros dias de uso são <strong>gratuitos e sem
            necessidade de cartão</strong>. O canal é provisionado
            imediatamente após o cadastro. Ao término do período, a continuidade depende da
            contratação de um plano pago (Cláusula 5); não havendo contratação, o
            acesso ao canal e ao painel poderá ser suspenso.
          </p>

          <h2>3. Preço e ofertas</h2>
          <p>
            O serviço tem preço definido por faixa de número de colaboradores,
            publicado em {BRAND.domain} e cobrado por CNPJ, para empresas com
            até 1999 (mil novecentos e noventa e nove) colaboradores. Empresas
            com 2000 (dois mil) ou mais colaboradores contratam mediante
            proposta dedicada (fale conosco), fora deste termo. Há duas
            ofertas: mensal e anual — na anual, em qualquer faixa, cobram-se 10
            (dez) mensalidades por 12 (doze) meses de uso. Todos os recursos
            estão incluídos em todas as faixas (todas as categorias, inclusive
            assédio e riscos psicossociais), sem cobrança adicional por usuário
            ou por denúncia.
          </p>

          <h2>4. Veracidade das informações, representação autorizada e faixa declarada</h2>
          <p>
            A CONTRATANTE se compromete com a <strong>veracidade de todas as
            informações fornecidas no cadastro</strong> — inclusive a{" "}
            <strong>faixa de número de colaboradores</strong> declarada, que
            determina o plano e o preço aplicáveis ao término do período
            gratuito (Cláusula 3). Constatada declaração incorreta da faixa, a
            CONTRATADA fica autorizada a <strong>reenquadrar a CONTRATANTE na
            faixa correta</strong>, com efeito sobre as cobranças a partir do
            reenquadramento, sem prejuízo das demais medidas previstas neste
            termo.
          </p>
          <p>
            A pessoa que realiza o cadastro <strong>declara ser representante
            autorizado da CONTRATANTE</strong>, com poderes para aceitar este
            termo em nome dela. Cadastro realizado em nome de empresa por
            pessoa <strong>sem autorização</strong> constitui violação deste
            termo e autoriza a CONTRATADA a <strong>suspender a conta</strong>{" "}
            durante a apuração. A CONTRATANTE reconhece o{" "}
            <strong>processo de reivindicação de conta</strong> descrito em{" "}
            <Link href="/reivindicar">{BRAND.domain}/reivindicar</Link>, pelo
            qual a empresa titular do CNPJ pode, mediante comprovação,
            requerer a suspensão ou a transferência de conta criada
            indevidamente em seu nome.
          </p>

          <h2>5. Contratação e formas de pagamento</h2>
          <p>
            Para converter o trial em assinatura, a CONTRATANTE poderá optar por:{" "}
            <strong>faturamento (boleto com nota fiscal de serviço)</strong>,{" "}
            <strong>Pix</strong> ou <strong>cartão de crédito</strong>. A opção de
            faturamento estará sempre disponível. No faturamento, emite-se a
            NFS-e e o boleto com vencimento; a cobrança é recorrente (mensal ou
            anual, conforme escolhido).
          </p>

          <h2>6. Reajuste e inadimplência</h2>
          <p>
            Reajuste anual pela variação do IPCA/IBGE, a partir do 13º mês. Não
            há multa nem juros por atraso: vencida a assinatura sem pagamento,
            a CONTRATANTE tem 7 (sete) dias de carência; após esse prazo o
            acesso ao painel é suspenso até a regularização, quando é
            restabelecido sem custo adicional. O canal do denunciante segue no
            ar durante a suspensão e os dados são preservados nos prazos da
            cláusula 8.
          </p>

          <h2>7. Obrigações da CONTRATANTE</h2>
          <p>
            Divulgar o canal; designar e treinar o comitê responsável quanto ao
            sigilo funcional (sobretudo em relatos identificados, que envolvem
            dados sensíveis); usar a plataforma conforme a lei e este termo, sem
            tentar quebrar o anonimato do denunciante; e responsabilizar-se pela
            apuração das denúncias.
          </p>

          <h2>8. Proteção de dados (LGPD)</h2>
          <p>
            Quanto aos dados das denúncias, a CONTRATANTE é{" "}
            <strong>controladora</strong> e a CONTRATADA é{" "}
            <strong>operadora</strong>, tratando-os exclusivamente conforme este
            termo e o Anexo de Tratamento de Dados (DPA), disponível em [LINK]. A
            CONTRATADA adota criptografia em repouso (AES-256-GCM) e em trânsito
            (TLS), armazena senhas apenas como hash (argon2) e{" "}
            <strong>não registra IP, user-agent ou geolocalização</strong> do
            denunciante. Arquivos anexados ao relato pelo denunciante (JPG, PNG
            ou PDF, até 5 arquivos de 5 MB) são armazenados criptografados e{" "}
            <strong>excluídos automaticamente 12 (doze) meses após o envio</strong>
            — retenção informada ao denunciante no momento do envio. A
            CONTRATANTE deve baixar e guardar em arquivo próprio os anexos de
            que precisar além desse prazo.
          </p>

          <h2>9. Vigência e cancelamento</h2>
          <p>
            A assinatura vigora por prazo indeterminado após a conversão,
            renovando-se a cada ciclo. A CONTRATANTE pode cancelar a qualquer
            tempo, com efeito ao fim do ciclo vigente. Encerrado o contrato, os
            dados são disponibilizados para exportação por 30 dias e depois
            eliminados, salvo obrigação legal de guarda.
          </p>

          <h2>10. Limitação de responsabilidade</h2>
          <p>
            A CONTRATADA não responde pelo mérito ou desfecho das apurações.
            Ressalvado dolo, sua responsabilidade limita-se ao valor pago nos 12
            meses anteriores ao evento.
          </p>

          <h2>11. Disposições gerais</h2>
          <p>
            Comunicações pelos e-mails cadastrados. Fica eleito o foro de
            Curitiba/PR. Para condições completas, consulte o Contrato de
            Prestação de Serviços e o DPA disponibilizados pela CONTRATADA.
          </p>

          <p className="muted" style={{ marginBottom: 0 }}>
            Versão v8 — 16 de agosto de 2026. Documento modelo; revise com assessoria jurídica
            antes da publicação definitiva.
          </p>
        </div>

        <p className="muted" style={{ margin: "24px 0 48px" }}>
          Voltar para <Link href="/">a página inicial</Link> ou{" "}
          <Link href="/comecar">começar grátis</Link>.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
