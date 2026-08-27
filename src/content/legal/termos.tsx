import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { RodapeVersao } from "@/components/PaginaLegal";

// Termo de Adesão (versão v2) — transcrição de docs/termo-de-adesao.md em JSX.
// A 4.4 (procedimento de reivindicação de conta) veio do parecer de 18/08/2026
// (docs/revisao-juridica/parecer-3-2026-08-18.md); é mudança material, por isso
// publicada com os 30 dias de aviso prévio da cláusula 12.2.
// estático. Ao atualizar o texto, suba a versão aqui e registre-a em
// TERMS_HISTORY / CURRENT_TERMS_VERSION (src/lib/termo/versoes.ts), pois a versão fica
// gravada no aceite de cada empresa — passo a passo em
// docs/termos-versionamento.md. Cláusulas 1–11 revisadas por advogado em
// 16/08/2026 e cláusula 12 no parecer de 17/08/2026 — não "melhorar" a
// redação jurídica sem nova revisão.
//
// PRIMEIRA VERSÃO: em 18/08/2026 o produto ainda não tinha contratante real,
// então os textos que circularam durante o desenvolvimento não vincularam
// ninguém e o Termo publicado nasce como v1. O site publica só a versão
// vigente — não há histórico público de versões (cláusula 12.1).
export const TERMOS_META = {
  title: `Termo de Adesão — ${BRAND.name}`,
  description:
    "Termo de Adesão do FarolSeguro: trial gratuito de 30 dias, planos, contratação, LGPD e cancelamento.",
};

export const TERMOS_TITULO = <>Termo de Adesão — {BRAND.name}</>;

export const TERMOS_SUBTITULO = (
  <>
    Versão v3 — vigente em 26 de setembro de 2026 · {BRAND.name} ·{" "}
    {BRAND.domain}
  </>
);

export const TERMOS_RODAPE = (
  <>
    Voltar para <Link href="/">a página inicial</Link> ou{" "}
    <Link href="/comecar">começar grátis</Link>.
  </>
);

// Corpo do Termo — cláusulas 1 a 12, transcrição de docs/termo-de-adesao.md.
export function TextoTermos() {
  return (
    <>
      <div className="card">
        <p>
          <strong>
            Versão v3 — publicada em 27 de agosto de 2026, vigente em 26 de
            setembro de 2026
          </strong>
        </p>
        <p>
          Ao concluir o cadastro e assinalar expressamente o aceite eletrônico,
          a pessoa jurídica identificada no formulário de contratação
          (&quot;CONTRATANTE&quot;) adere integralmente aos presentes termos e
          condições, que regem o licenciamento e uso da plataforma FarolSeguro,
          operada por Digital Logic Desenvolvimento de Software Ltda., inscrita
          no CNPJ/MF sob o nº 68.375.028/0001-47 (&quot;CONTRATADA&quot;).
        </p>

        <h2>1. Objeto e natureza dos serviços</h2>
        <p>
          1.1. O presente instrumento tem por objeto a concessão de licença de
          uso temporária, não exclusiva, intransferível e revogável da
          plataforma FarolSeguro, disponibilizada na modalidade Software as a
          Service (SaaS), destinada ao recebimento, triagem, acompanhamento
          interno e trilha de auditoria de relatos e denúncias corporativas,
          preservando o anonimato do denunciante.
        </p>
        <p>
          1.2. A CONTRATADA fornece exclusivamente a infraestrutura e a
          ferramenta tecnológica. A CONTRATANTE é a única e exclusiva
          responsável pela divulgação do canal, triagem de mérito, apuração
          interna, condução de investigações, aplicação de medidas
          disciplinares, alimentação do Programa de Gerenciamento de Riscos
          (PGR/GRO, nos termos da NR-1) e eventual prestação de contas à
          fiscalização do Ministério do Trabalho e Emprego (MTE) ou a outras
          autoridades competentes.
        </p>
        <p>
          1.3. São obrigações da CONTRATANTE: divulgar o canal aos seus
          colaboradores e terceiros; designar e treinar o comitê responsável
          quanto ao sigilo funcional (sobretudo em relatos identificados, que
          envolvem dados sensíveis); usar a plataforma conforme a lei e este
          Termo, sem tentar identificar o denunciante ou quebrar o anonimato; e
          responsabilizar-se pela apuração e pelo desfecho das denúncias.
        </p>

        <h2>2. Período gratuito de avaliação (trial)</h2>
        <p>
          2.1. A CONTRATANTE terá direito a um período de avaliação gratuita de
          30 (trinta) dias corridos, contados da liberação do canal, sem
          necessidade de inserção de dados de cartão de crédito no cadastro.
        </p>
        <p>
          2.2. Ao término dos 30 (trinta) dias, a continuidade do acesso ao
          painel administrativo depende da contratação de um plano pago
          (Cláusula 5). Não havendo contratação ativa, a CONTRATADA poderá
          suspender o acesso ao painel; o canal público de recebimento de
          relatos permanece operacional, nos termos da Cláusula 5.3,
          &quot;c&quot;.
        </p>

        <h2>3. Planos, faixas e anexos de denúncias</h2>
        <p>
          3.1. O valor do serviço é estipulado por faixa de número total de
          colaboradores da CONTRATANTE, somados os da matriz e os de todas as
          suas filiais cadastradas (válido para empresas com até 1.999
          colaboradores no total consolidado), conforme a tabela de preços
          pública vigente no momento da adesão em {BRAND.domain}. Empresas com
          2.000 (dois mil) ou mais colaboradores no total contratam mediante
          proposta dedicada e contrato específico, fora deste Termo. Todos os recursos estão incluídos em
          todas as faixas (todas as categorias de relato, inclusive assédio e
          riscos psicossociais), sem cobrança adicional por usuário ou por
          denúncia.
        </p>
        <p>
          3.2. São oferecidas as modalidades de contratação Mensal ou Anual — na
          Anual, em qualquer faixa, cobram-se 10 (dez) mensalidades por 12
          (doze) meses de licenciamento. A contratação é celebrada pelo CNPJ da
          matriz e abrange, sem custo adicional por unidade, as filiais que a
          CONTRATANTE cadastrar no painel, desde que compartilhem a mesma raiz
          de CNPJ (primeiros 8 dígitos). O preço aplicável considera a soma do
          quadro de colaboradores de todos os estabelecimentos vinculados, nos
          termos da Cláusula 3.1.
        </p>
        <p>
          3.3. <strong>Retenção de arquivos e anexos:</strong> arquivos digitais
          (imagens JPG/PNG ou documentos PDF de até 5 MB cada, limitados a 5
          arquivos e 15 MB por relato) anexados pelo denunciante são armazenados
          de forma cifrada e excluídos automaticamente dos servidores da
          CONTRATADA 12 (doze) meses após o envio — retenção informada ao
          denunciante no momento do envio. A CONTRATANTE reconhece essa política
          técnica de descarte e compromete-se a efetuar o download e a custódia
          segura, em arquivo próprio, de quaisquer elementos necessários à
          instrução probatória de suas apurações.
        </p>

        <h2>
          4. Representação legal, veracidade cadastral e reivindicação de conta
        </h2>
        <p>
          4.1. A pessoa física que realiza o cadastro declara e garante, sob as
          penas da lei (art. 299 do Código Penal), possuir poderes de
          representação estatutária, contratual ou delegação expressa para
          vincular a CONTRATANTE a este Termo.
        </p>
        <p>
          4.2. A CONTRATANTE compromete-se com a veracidade de todas as
          informações fornecidas no cadastro — inclusive a relação de filiais
          cadastradas e o somatório total de colaboradores vinculados à matriz
          e às referidas unidades, que determina a faixa tarifária aplicável.
          Constatada divergência no quadro total, ou crescimento que altere a
          faixa tarifária, a CONTRATADA notificará a CONTRATANTE e procederá ao
          reenquadramento na faixa correta, com efeito sobre as cobranças a
          partir do ciclo subsequente, sem prejuízo das demais medidas previstas
          neste Termo.
        </p>
        <p>
          4.3. <strong>Contas não autorizadas e reivindicação:</strong> cadastro
          efetuado por terceiro sem poderes constitui violação deste Termo e
          autoriza a CONTRATADA, mediante notificação ou denúncia formal, a
          suspender cautelarmente a conta durante a apuração. A pessoa jurídica
          titular do CNPJ poderá requerer a titularidade, a suspensão ou o
          cancelamento da conta mediante comprovação documental de representação
          legal (Junta Comercial/Receita Federal), conforme o procedimento
          descrito em{" "}
          <Link href="/reivindicar">{BRAND.domain}/reivindicar</Link>.
        </p>

        <p>
          4.4.{" "}
          <strong>
            Procedimento de reivindicação e transferência de titularidade:
          </strong>{" "}
          constatado o cadastro não autorizado de conta em nome de pessoa
          jurídica, o representante legal da titular do CNPJ poderá instaurar
          processo de reivindicação perante o suporte ({BRAND.contactEmail}),
          apresentando: (a) contrato social consolidado ou estatuto social
          registrado; (b) documento de identificação do administrador legal ou
          procuração com poderes específicos de representação; e (c) validação
          por domínio corporativo ou certificado digital ICP-Brasil (e-CNPJ). A
          CONTRATADA notificará o responsável pelo cadastro originário para
          prestar esclarecimentos em até 5 (cinco) dias úteis, facultada a
          suspensão cautelar da conta durante a apuração. Confirmada a
          legitimidade da reivindicação, a titularidade da conta será
          transferida ao representante legal; por questões de sigilo, proteção
          ao denunciante e prevenção de conflito de interesses, os relatos
          preexistentes terão o acesso de mérito congelado, disponibilizando-se
          à nova gestão a trilha de auditoria e os metadados consolidados dos
          atendimentos. O canal público de recebimento de relatos não é suspenso
          em razão da reivindicação.
        </p>

        <h2>5. Faturamento, pagamento e inadimplência</h2>
        <p>
          5.1. Para converter o trial em assinatura, a CONTRATANTE poderá optar
          por faturamento com Nota Fiscal de Serviço eletrônica (NFS-e) e boleto
          bancário, Pix ou cartão de crédito. A opção de faturamento (NFS-e +
          boleto) estará sempre disponível.
        </p>
        <p>
          5.2. O faturamento é emitido de forma recorrente (mensal ou anual,
          conforme a modalidade escolhida), com vencimento determinado na
          emissão.
        </p>
        <p>
          5.3.{" "}
          <strong>Inadimplência sem encargos e política de carência:</strong>{" "}
          sobre valores em atraso não incidem juros moratórios nem multa.
          Vencida a fatura sem liquidação:
        </p>
        <ul>
          <li>
            a) a CONTRATANTE gozará de 7 (sete) dias corridos de carência;
          </li>
          <li>
            b) transcorridos os 7 (sete) dias, o acesso dos administradores ao
            painel de gestão será bloqueado cautelarmente até a compensação
            financeira, sem taxa de reativação;
          </li>
          <li>
            c) durante a suspensão do painel, o canal público de recebimento de
            relatos permanecerá operacional, para não prejudicar empregados e
            terceiros denunciantes, e os dados preexistentes permanecerão
            íntegros e preservados;
          </li>
          <li>
            d) a permanência do inadimplemento por prazo superior a 30 (trinta)
            dias facultará à CONTRATADA a rescisão unilateral do contrato,
            observada a Cláusula 9.3.
          </li>
        </ul>

        <h2>6. Reajuste</h2>
        <p>
          6.1. Os valores serão reajustados anualmente, após transcorridos 12
          (doze) meses da contratação, pela variação positiva acumulada do
          IPCA/IBGE (ou índice oficial que o substitua), com notificação à
          CONTRATANTE com antecedência mínima de 30 (trinta) dias.
        </p>

        <h2>7. Proteção de dados pessoais (LGPD)</h2>
        <p>
          7.1. As partes declaram cumprir a Lei nº 13.709/2018 (LGPD). Quanto
          aos relatos, mensagens e dados inseridos no canal de denúncias, a
          CONTRATANTE atua como <strong>Controladora</strong> e a CONTRATADA
          como <strong>Operadora</strong>, vinculando-se ao Acordo de Tratamento
          de Dados Pessoais (DPA), disponível em{" "}
          <Link href="/dpa">{BRAND.domain}/dpa</Link> e integrante deste
          instrumento.
        </p>
        <p>
          7.2. A CONTRATADA emprega criptografia em trânsito (TLS) e em repouso
          nos campos sensíveis (AES-256-GCM), armazena senhas apenas como hash
          (Argon2), segrega logicamente os ambientes e{" "}
          <strong>não registra IP, user-agent nem geolocalização</strong> dos
          denunciantes no ato do registro.
        </p>
        <p>
          7.3. A CONTRATANTE reconhece que a plataforma não coleta dados que
          identifiquem o denunciante anônimo. Caso o denunciante opte por se
          identificar no corpo da mensagem ou em anexos (inclusive por metadados
          de arquivos), a responsabilidade pela base legal do tratamento desses
          dados na apuração caberá à CONTRATANTE, na qualidade de Controladora.
        </p>
        <p>
          7.4. Em caso de incidente de segurança confirmado que possa acarretar
          risco ou dano relevante aos titulares, a CONTRATADA comunicará a
          CONTRATANTE em até 48 (quarenta e oito) horas úteis da ciência,
          prestando as informações técnicas necessárias para que a CONTRATANTE
          cumpra seu dever de comunicação perante a ANPD e os titulares no prazo
          de 3 (três) dias úteis previsto na Resolução CD/ANPD nº 15/2024.
        </p>

        <h2>8. Relatório estatístico à fiscalização do trabalho</h2>
        <p>
          8.1. A CONTRATANTE autoriza expressamente a CONTRATADA a
          disponibilizar, quando essa funcionalidade estiver disponível,
          diretamente à auditoria fiscal do trabalho, a órgãos reguladores ou à
          própria CONTRATANTE, relatórios eletrônicos de verificação atestando a
          existência e o funcionamento do canal.
        </p>
        <p>
          8.2. Tais relatórios conterão{" "}
          <strong>
            única e exclusivamente metadados e indicadores estatísticos
          </strong>{" "}
          (datas de abertura, protocolos anonimizados, status de tramitação,
          categoria genérica assinalada e tempo de resposta), com chave pública
          de validação de integridade. Em nenhuma hipótese serão divulgados o
          conteúdo das denúncias, depoimentos, dados pessoais de denunciantes ou
          anexos. O registro de cada emissão — código de verificação, período,
          data, solicitante, destinatário, total de casos e o documento entregue
          — é conservado por 5 (cinco) anos contados da emissão, ainda que
          encerrado o contrato, conforme a cláusula A8.6 do{" "}
          <Link href="/dpa">Acordo de Tratamento de Dados</Link>.
        </p>

        <h2>9. Vigência, cancelamento e encerramento</h2>
        <p>
          9.1. O contrato vigora pelo prazo correspondente à modalidade
          contratada (mensal ou anual), renovando-se sucessiva e automaticamente
          por iguais períodos.
        </p>
        <p>
          9.2. A CONTRATANTE poderá cancelar a qualquer momento, pelo painel ou
          por solicitação formal ao suporte, operando-se o encerramento ao final
          do ciclo vigente, sem reembolso proporcional por períodos residuais.
        </p>
        <p>
          9.3. Encerrada a relação contratual, a CONTRATADA disponibilizará os
          dados estruturados do canal para exportação pela CONTRATANTE pelo
          prazo de 30 (trinta) dias corridos. Findo esse prazo, todos os dados e
          arquivos serão definitivamente eliminados dos servidores, ressalvada
          guarda decorrente de obrigação legal ou ordem judicial.
        </p>

        <h2>10. Limitação de responsabilidade</h2>
        <p>
          10.1. A CONTRATADA não responde pelo mérito ou desfecho das apurações,
          nem por prejuízos decorrentes de má condução de investigações,
          vazamento de credenciais por membros do comitê da CONTRATANTE,
          instabilidades gerais da internet, indisponibilidade programada de
          manutenção previamente comunicada ou eventos de caso fortuito e força
          maior (art. 393 do Código Civil).
        </p>
        <p>
          10.2. Ressalvadas as hipóteses comprovadas de dolo, a responsabilidade
          indenizatória total da CONTRATADA por danos diretos limita-se à soma
          dos valores efetivamente pagos pela CONTRATANTE nos 12 (doze) meses
          anteriores ao fato gerador.
        </p>

        <h2>11. Comunicações, foro e disposições finais</h2>
        <p>
          11.1. As comunicações entre as partes serão feitas pelos e-mails
          cadastrados. As disposições deste Termo, da Política de Privacidade (
          <Link href="/privacidade">{BRAND.domain}/privacidade</Link>) e do DPA
          integram a relação contratual entre as partes para todos os fins de
          direito.
        </p>
        <p>
          11.2. Fica eleito o Foro Central da Comarca de Curitiba, Estado do
          Paraná, com exclusão de qualquer outro, por mais privilegiado que
          seja, para dirimir quaisquer litígios oriundos deste instrumento.
        </p>

        <h2>12. Alterações deste Termo</h2>
        <p>
          12.1. A CONTRATADA poderá alterar este Termo para refletir mudanças
          legais, regulatórias, técnicas ou do serviço. Toda nova versão recebe
          número e data de vigência e é publicada em{" "}
          <Link href="/termos">{BRAND.domain}/termos</Link>. A versão
          anteriormente aceita pela CONTRATANTE fica registrada na sua conta e é
          disponibilizada mediante solicitação ao contato indicado na Cláusula
          11.1.
        </p>
        <p>
          12.2. A CONTRATADA comunicará cada nova versão aos e-mails cadastrados
          dos administradores da CONTRATANTE com antecedência mínima de 30
          (trinta) dias da sua vigência.
        </p>
        <p>
          12.3. Alterações que não agravem obrigações da CONTRATANTE — como
          esclarecimentos de redação, renumeração, ampliação de direitos da
          CONTRATANTE ou redução de prazos a favor dela — passam a valer na data
          de vigência indicada, entendendo-se aceitas pela continuidade do uso
          do serviço após essa data.
        </p>
        <p>
          12.4. Alterações materiais — assim entendidas as que modifiquem,
          incluindo mas não se limitando a, preço, obrigações essenciais de
          qualquer das partes, papéis e responsabilidades no tratamento de dados
          pessoais, limitação de responsabilidade, arquitetura ou níveis de
          serviço, ou foro — dependem de aceite expresso do administrador da
          CONTRATANTE no painel, registrado com data, hora e versão. Até o
          aceite, permanece aplicável a versão anteriormente aceita.
        </p>
        <p>
          12.5. Não concordando com uma alteração, a CONTRATANTE poderá
          rescindir o contrato sem qualquer ônus até a data de vigência da nova
          versão, com efeito ao final do ciclo pago vigente, aplicando-se a
          Cláusula 9.3 quanto à exportação e eliminação dos dados.
        </p>
        <p>
          12.6. A versão aceita por cada CONTRATANTE, com data e hora, fica
          registrada na trilha de auditoria da sua conta e é exibida no painel.
        </p>

        <RodapeVersao>
          Versão v3 — publicada em 27/08/2026 e vigente em 26/09/2026 (aviso
          prévio de 30 dias da cláusula 12.2). Quem adere a partir da publicação
          aceita esta versão, que é a exibida aqui; contratos anteriores seguem
          na versão aceita até a vigência de cada mudança (v2 em 17/09/2026, v3
          em 26/09/2026), e o texto da versão aceita é fornecido mediante
          solicitação (cláusula 12.1). Cláusulas 1–11 revisadas por assessoria
          jurídica em 16/08/2026, cláusula 12 no parecer de 17/08/2026, cláusula
          4.4 no parecer de 18/08/2026 e cláusulas 3.1, 3.2 e 4.2 no parecer de
          27/08/2026.
        </RodapeVersao>
      </div>
    </>
  );
}
