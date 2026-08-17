import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { CURRENT_TERMS_VERSION } from "@/lib/termo/versoes";
import { RodapeVersao } from "@/components/PaginaLegal";

// Acordo de Tratamento de Dados Pessoais (DPA) — transcrição do Anexo I de
// docs/contrato-modelo-saas.md em JSX estático. Integra o Termo de Adesão
// (cláusula 7.1, a partir da v9) e o Contrato de Prestação de Serviços. Ao
// alterar o Anexo I no doc, atualize esta página junto (e vice-versa).
//
// A4.1-d, A8.4, A8.6 e A9.1 foram APROVADAS no parecer jurídico de 17/08/2026
// (docs/revisao-juridica/parecer-2-2026-08-17.md, seção 5.B) e por isso
// deixaram de trazer o marcador [REVISÃO JURÍDICA].
export const DPA_META = {
  title: `Acordo de Tratamento de Dados Pessoais (DPA) — ${BRAND.name}`,
  description:
    "DPA do FarolSeguro: papéis controladora/operadora, suboperadores, medidas de segurança, incidentes, direitos dos titulares, retenção e eliminação de dados.",
};

export const DPA_TITULO = (
  <>Acordo de Tratamento de Dados Pessoais (DPA) — {BRAND.name}</>
);

export const DPA_SUBTITULO = (
  <>
    Versão de 17 de agosto de 2026 · anexo integrante do{" "}
    <Link href="/termos">Termo de Adesão {CURRENT_TERMS_VERSION}</Link> e do
    Contrato de Prestação de Serviços
  </>
);

export const DPA_RODAPE = (
  <>
    Voltar para <Link href="/">a página inicial</Link> ou{" "}
    <Link href="/comecar">começar grátis</Link>.
  </>
);

// Corpo do DPA — cláusulas A1 a A10, transcrição do Anexo I de
// docs/contrato-modelo-saas.md.
export function TextoDpa() {
  return (
    <>
      <div className="card">
        <p>
          Este Anexo integra o Termo de Adesão ou Contrato de Prestação de
          Serviços e disciplina o tratamento de dados pessoais nos termos da Lei
          nº 13.709/2018 (LGPD).
        </p>

        <h2>A1. Papéis das partes</h2>
        <p>
          A1.1. Em relação aos <strong>dados das denúncias</strong> (relato,
          mensagens, identificação opcional e metadados do caso), a{" "}
          <strong>CONTRATANTE é a Controladora</strong> e a{" "}
          <strong>CONTRATADA ({BRAND.name}) é a Operadora</strong>, tratando os
          dados exclusivamente conforme as instruções documentadas da
          Controladora e este Anexo.
        </p>
        <p>
          A1.2. Em relação aos{" "}
          <strong>dados cadastrais dos usuários do Painel</strong> (gestores do
          comitê), a <strong>CONTRATADA é a Controladora</strong>, para fins de
          autenticação e rastreabilidade.
        </p>

        <h2>A2. Objeto e finalidade</h2>
        <p>
          A2.1. O tratamento tem por finalidade viabilizar o canal de denúncias:
          recebimento, acompanhamento, comunicação com o denunciante e registro
          do tratamento, em cumprimento, entre outras, da Lei nº 14.457/2022 e
          da NR-1.
        </p>
        <p>
          A2.2. <strong>Categorias de titulares:</strong> denunciantes, pessoas
          citadas em relatos e usuários do Painel.{" "}
          <strong>Categorias de dados:</strong> conteúdo do relato e mensagens;
          identificação opcional fornecida pelo denunciante; nome e e-mail dos
          gestores. Podem ocorrer <strong>dados sensíveis</strong> quando o
          relato os contiver.
        </p>

        <h2>A3. Obrigações da Operadora (CONTRATADA)</h2>
        <p>
          A3.1. Tratar os dados somente conforme instruções da Controladora e a
          finalidade acima;
        </p>
        <p>
          A3.2. Garantir que seu pessoal autorizado esteja obrigado ao dever de{" "}
          <strong>confidencialidade</strong>;
        </p>
        <p>
          A3.3. Adotar as medidas técnicas e administrativas de segurança
          descritas em A5;
        </p>
        <p>
          A3.4. Auxiliar a Controladora no atendimento a requisições de
          titulares e da ANPD, na medida técnica possível;
        </p>
        <p>A3.5. Manter registro das operações de tratamento que realizar;</p>
        <p>
          A3.6. Não utilizar os dados para finalidade própria diversa da
          prestação do serviço.
        </p>

        <h2>A4. Suboperadores</h2>
        <p>
          A4.1. A Controladora autoriza a CONTRATADA a utilizar suboperadores
          para a infraestrutura do serviço, comprometendo-se a CONTRATADA a
          impor-lhes obrigações de proteção equivalentes. Suboperadores atuais:
        </p>
        <ul>
          <li>
            a) <strong>Hospedagem</strong> — servidor dedicado em datacenter
            localizado no <strong>Brasil</strong> (região de São Paulo);
          </li>
          <li>
            b) <strong>Cloudflare, Inc.</strong> — camada de proteção de rede,
            TLS e mitigação de ataques (proxy/CDN);
          </li>
          <li>
            c) <strong>Brevo (Sendinblue GmbH)</strong> — envio de comunicações
            operacionais (e-mail transacional: verificação de cadastro,
            boas-vindas, convites e redefinição de senha), com processamento na
            União Europeia — trafegam apenas dados de conta dos usuários do
            Painel, nunca conteúdo de denúncias;
          </li>
          <li>
            d) <strong>Backblaze, Inc.</strong> — armazenamento externo
            (espelho) de cópias de segurança, fora do Brasil; as cópias são
            cifradas integralmente no servidor da CONTRATADA antes do envio
            (conteúdo e nomes de arquivo), e os campos sensíveis (relato,
            mensagens e identificação opcional) permanecem adicionalmente
            cifrados (AES-256-GCM) dentro delas. A <strong>salvaguarda</strong>{" "}
            desta transferência é a{" "}
            <strong>cifragem AES-256-GCM anterior ao envio</strong>, que entrega
            ao suboperador apenas blocos opacos, nos termos dos arts. 33 e
            seguintes da LGPD e da Resolução CD/ANPD nº 19/2024.
          </li>
        </ul>
        <p>
          A4.2. A CONTRATADA informará a Controladora sobre inclusão ou
          substituição de suboperadores, facultada oposição fundamentada.
        </p>

        <h2>A5. Medidas de segurança</h2>
        <p>
          A5.1. Criptografia em repouso (<strong>AES-256-GCM</strong>) dos
          campos sensíveis; criptografia em trânsito (<strong>TLS</strong>);
          senhas apenas como <strong>hash (argon2)</strong>; acesso ao caso
          condicionado a <strong>protocolo e senha</strong> em conjunto;{" "}
          <strong>não coleta de IP, user-agent ou geolocalização</strong> do
          denunciante; <strong>trilha de auditoria</strong>; princípio da{" "}
          <strong>minimização</strong> (coleta-se apenas o que o titular decide
          informar).
        </p>

        <h2>A6. Incidentes de segurança</h2>
        <p>
          A6.1. A CONTRATADA mantém{" "}
          <strong>plano de resposta a incidentes</strong> documentado e
          comunicará à Controladora qualquer incidente de segurança que possa
          acarretar risco ou dano relevante aos titulares,{" "}
          <strong>sem demora injustificada</strong> e, sempre que possível, em
          até <strong>48 (quarenta e oito) horas úteis</strong> da ciência, com
          as informações disponíveis para que a Controladora cumpra a
          comunicação à ANPD e aos titulares no prazo de 3 (três) dias úteis da
          Resolução CD/ANPD nº 15/2024 (art. 48 da LGPD).
        </p>

        <h2>A7. Direitos dos titulares</h2>
        <p>
          A7.1. A CONTRATADA auxiliará a Controladora a responder ao exercício
          de direitos pelos titulares (confirmação, acesso, correção,
          eliminação, portabilidade, entre outros).
        </p>
        <p>
          A7.2. <strong>Denúncias anônimas:</strong> por concepção do serviço,
          não há vínculo entre o relato e a identidade do denunciante; nesse
          caso, o exercício de direitos sobre o relato se dá pelo próprio caso,
          mediante protocolo e senha, no acompanhamento anônimo — sem exigência
          de identificação ou documento.
        </p>
        <p>
          A7.3. A CONTRATADA mantém <strong>Encarregado de Dados</strong> (art.
          41 da LGPD) com canal dedicado:{" "}
          <strong>
            <a href={`mailto:${BRAND.privacyEmail}`}>{BRAND.privacyEmail}</a>
          </strong>
          .
        </p>

        <h2>A8. Retenção e eliminação</h2>
        <p>
          A8.1. Os dados são mantidos enquanto vigente o contrato ou enquanto
          houver obrigação legal de guarda.
        </p>
        <p>
          A8.2. <strong>Anexos de denúncias:</strong> arquivos anexados pelo
          denunciante ao relato (JPG, PNG ou PDF, até 5 arquivos de 5 MB cada)
          são armazenados criptografados e{" "}
          <strong>
            eliminados automaticamente 12 (doze) meses após o envio
          </strong>
          , retenção informada ao denunciante no momento do envio. Cabe à
          CONTRATANTE (Controladora) baixar e conservar em arquivo próprio os
          anexos necessários à apuração além desse prazo.
        </p>
        <p>
          A8.3. Encerrado o contrato e transcorrido o prazo de exportação
          (Cláusula 9.3 do Termo de Adesão ou Cláusula 7.3 do Contrato de
          Prestação de Serviços), a CONTRATADA{" "}
          <strong>eliminará definitivamente</strong> os dados, salvo obrigação
          legal de retenção. Recomenda-se à Controladora conservar as apurações
          concluídas pelo <strong>prazo prescricional trabalhista</strong> (5
          anos na vigência do contrato de trabalho e até 2 anos após o
          desligamento — art. 7º, XXIX, da CF/88).
        </p>
        <p>
          A8.4. <strong>Entrega mediante termo de recebimento:</strong>{" "}
          encerrado o contrato, a CONTRATADA entregará à Controladora, mediante{" "}
          <strong>termo de recebimento</strong>, cópia de segurança{" "}
          <strong>cifrada</strong> dos dados do Canal (banco e anexos vigentes),
          como condição prévia à eliminação definitiva prevista em A8.3;
          formalizado o recebimento — ou transcorrido o prazo da Cláusula 9.3 do
          Termo de Adesão ou da Cláusula 7.3 do Contrato de Prestação de
          Serviços sem manifestação da Controladora —, a CONTRATADA procederá à
          eliminação. O termo de recebimento segue o modelo{" "}
          <strong>
            Termo de Entrega e Recebimento de Cópia de Segurança (Backup de
            Encerramento)
          </strong>
          , que registra o identificador do arquivo, o resumo SHA-256, o
          algoritmo de cifragem e a autorização de expurgo.
        </p>
        <p>
          A8.5. Os prazos e mecanismos de retenção e descarte de cada tipo de
          dado (relatos, anexos, cadastro, trilha de auditoria, backups, logs,
          e-mails e sessões) estão detalhados na{" "}
          <Link href="/retencao">Política de Retenção e Descarte de Dados</Link>
          , que integra este Anexo.
        </p>
        <p>
          A8.6.{" "}
          <strong>Registro de emissão de relatórios de verificação:</strong> os
          relatórios eletrônicos de verificação emitidos pela CONTRATADA à
          auditoria fiscal, a órgãos reguladores ou à própria CONTRATANTE
          (Cláusula 8 do Termo de Adesão ou autorização equivalente da
          CONTRATANTE) ficam registrados na plataforma — código público de
          verificação, período coberto, data da emissão, solicitante,
          destinatário, total de casos, resumos de integridade e o documento
          entregue, que contém exclusivamente metadados e indicadores
          estatísticos, além do nome e do CNPJ da CONTRATANTE. O registro é
          conservado por{" "}
          <strong>
            5 (cinco) anos contados da emissão, ainda que encerrado o contrato
          </strong>
          , como evidência do que foi disponibilizado, e é eliminado ao fim
          desse prazo; a eliminação prevista em A8.3 não o alcança.
        </p>

        <h2>A9. Transferência internacional</h2>
        <p>
          A9.1. O armazenamento primário dos dados ocorre no{" "}
          <strong>Brasil</strong> (região de São Paulo), e a triagem assistida
          por IA, quando ativa, executa <strong>localmente</strong> na
          infraestrutura da CONTRATADA, em rede isolada, sem envio de dados a
          provedores externos de IA. Cópias de segurança espelhadas no
          suboperador da alínea &quot;d&quot; de A4.1 situam-se fora do país,
          com os campos sensíveis cifrados. Caso algum suboperador processe
          dados fora do país, a CONTRATADA assegurará salvaguardas compatíveis
          com a LGPD (arts. 33 e seguintes). A salvaguarda adotada na
          transferência de que trata a alínea &quot;d&quot; de A4.1 é a{" "}
          <strong>cifragem AES-256-GCM anterior ao envio</strong>: o suboperador
          recebe apenas blocos opacos, sem acesso a conteúdo ou a nomes de
          arquivo, na forma dos arts. 33 e seguintes da LGPD e da Resolução
          CD/ANPD nº 19/2024.
        </p>

        <h2>A10. Vigência</h2>
        <p>
          A10.1. Este Anexo vigora enquanto durar o Termo de Adesão ou Contrato
          de Prestação de Serviços e, quanto às obrigações de sigilo e
          eliminação, subsiste após seu término no que for aplicável.
        </p>

        <RodapeVersao>
          Versão de 17 de agosto de 2026. Anexo integrante do{" "}
          <Link href="/termos">Termo de Adesão {CURRENT_TERMS_VERSION}</Link> e
          do Contrato de Prestação de Serviços; leia também a{" "}
          <Link href="/privacidade">Política de Privacidade</Link>.
        </RodapeVersao>
      </div>
    </>
  );
}
