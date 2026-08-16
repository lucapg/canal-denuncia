import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";

export const metadata: Metadata = {
  title: `Política de Privacidade — ${BRAND.name}`,
  description:
    "Como o FarolSeguro trata (e principalmente o que ele não coleta de) dados pessoais: minimização, criptografia e anonimato verificável.",
};

// Política de privacidade centrada no denunciante — o titular mais sensível do
// produto. Cada afirmação aqui espelha o comportamento real do sistema
// (minimização, criptografia, ausência de rastreadores); se o comportamento
// mudar, esta página precisa mudar junto.
export default function PrivacidadePage() {
  return (
    <div className="lp">
      <SiteNav />

      <main className="container-wide" style={{ maxWidth: 860 }}>
        <h1 style={{ marginTop: 32 }}>Política de Privacidade</h1>
        <p className="muted">
          Última atualização: 16 de agosto de 2026 · {BRAND.name} ·{" "}
          {BRAND.domain}
        </p>

        <div className="card">
          <h2>O resumo que importa</h2>
          <p>
            O {BRAND.name} é um canal de denúncias construído sobre um
            princípio: <strong>o dado mais protegido é o que não existe</strong>
            . Não coletamos IP, localização, dispositivo ou qualquer metadado
            capaz de identificar quem denuncia. Não usamos Google Analytics nem
            qualquer rastreador de terceiros — em nenhuma página. O conteúdo
            das denúncias é criptografado em repouso e nem a nossa equipe tem
            interesse ou meios de saber quem relatou.
          </p>
        </div>

        <div className="card">
          <h2>1. Papéis no tratamento (LGPD)</h2>
          <p>
            Nos termos da Lei nº 13.709/2018 (LGPD), os papéis são assim
            divididos:
          </p>
          <ul>
            <li>
              <strong>Empresa contratante — controladora</strong> dos dados das
              denúncias recebidas em seu canal: é ela quem decide como apurar e
              responder os relatos.
            </li>
            <li>
              <strong>{BRAND.name} — operador</strong>: fornecemos e mantemos a
              plataforma, tratando os dados exclusivamente conforme esta
              política e o contrato com a empresa.
            </li>
            <li>
              Para os dados de <strong>gestores e contratantes</strong> (contas
              do painel), o {BRAND.name} é o controlador.
            </li>
          </ul>
          <p className="muted">
            {BRAND.name} é a marca do produto operado por {BRAND.legalName},
            CNPJ {BRAND.legalCnpj}, responsável pelo tratamento nos papéis
            descritos acima.
          </p>
        </div>

        <div className="card">
          <h2>2. O que NÃO coletamos</h2>
          <ul>
            <li>Endereço IP de quem acessa o canal de denúncias;</li>
            <li>Geolocalização, tipo de navegador ou dispositivo;</li>
            <li>Cookies de rastreamento, analytics ou publicidade;</li>
            <li>Cadastro, e-mail ou telefone do denunciante;</li>
            <li>
              Qualquer metadado que permita vincular um relato a uma pessoa.
            </li>
          </ul>
          <p className="muted">
            Nossos servidores de aplicação não registram IP nem user-agent das
            requisições do canal, e o log de acesso do servidor web fica
            desativado. O tráfego passa pela Cloudflare como camada de
            proteção (TLS e mitigação de ataques), que pode processar dados
            técnicos transitórios para esse fim — esses dados não são
            armazenados por nós nem associados a denúncias.
          </p>
        </div>

        <div className="card">
          <h2>3. O que coletamos, de quem e por quê</h2>
          <h3>De quem denuncia</h3>
          <ul>
            <li>
              <strong>O relato e as mensagens do caso</strong> — armazenados
              criptografados (AES-256-GCM). Finalidade: permitir a apuração
              pela empresa. Base legal: cumprimento de obrigação legal da
              controladora (Lei 14.457/2022, NR-1) e legítimo interesse na
              apuração de irregularidades.
            </li>
            <li>
              <strong>Identificação opcional</strong> — apenas se a pessoa
              decidir se identificar no próprio relato; também criptografada.
              Base legal: consentimento.
            </li>
            <li>
              <strong>Protocolo e senha de acompanhamento</strong> — a senha é
              armazenada somente como hash (argon2); não temos como recuperá-la.
            </li>
          </ul>
          <h3>De gestores do painel</h3>
          <ul>
            <li>
              Nome, e-mail corporativo e senha (apenas hash argon2).
              Finalidade: autenticação e rastreabilidade das ações na trilha de
              auditoria. Base legal: execução do contrato.
            </li>
          </ul>
          <h3>De visitantes do site</h3>
          <ul>
            <li>
              Nada. A página pública não usa cookies nem rastreadores. O único
              cookie do produto é o de sessão do painel administrativo
              (httpOnly, essencial, expira ao sair).
            </li>
          </ul>
        </div>

        <div className="card">
          <h2>4. Segurança</h2>
          <ul>
            <li>
              Criptografia em repouso (AES-256-GCM) para relato, mensagens e
              identificação opcional;
            </li>
            <li>Criptografia em trânsito (TLS) em todas as páginas;</li>
            <li>Senhas exclusivamente como hash argon2;</li>
            <li>
              Acesso ao caso somente com protocolo <em>e</em> senha, juntos;
            </li>
            <li>
              Trilha de auditoria de toda ação administrativa (quem fez o quê e
              quando);
            </li>
            <li>
              Cabeçalhos de segurança estritos (CSP, X-Frame-Options,
              Referrer-Policy) e limite de frequência contra abuso.
            </li>
          </ul>
        </div>

        <div className="card">
          <h2>5. Compartilhamento</h2>
          <p>
            Não vendemos, alugamos nem compartilhamos dados pessoais com
            terceiros — nem para “parceiros”, nem para marketing. Os dados das
            denúncias são acessíveis apenas aos gestores designados pela
            empresa contratante. A única exceção é ordem judicial ou de
            autoridade competente; ainda nesse caso, o que existe para
            entregar é limitado por desenho: não há IP, não há cadastro do
            denunciante e o conteúdo é criptografado.
          </p>
          <p>
            <strong>Relatório de verificação à fiscalização:</strong> a
            pedido de órgão fiscalizador ou da própria empresa contratante, e
            nos termos da cláusula 8 do Termo de Adesão, a plataforma pode
            emitir um relatório eletrônico que atesta a existência e o
            funcionamento do canal, com código público de verificação de
            integridade. Ele contém <strong>somente metadados e
            indicadores</strong> — contagens, datas por dia, protocolos
            anonimizados, status e categoria genérica, tempos de resposta — e{" "}
            <strong>nunca</strong> o conteúdo de relatos, mensagens, anexos ou
            a identidade de denunciantes; o bloqueio desses campos é feito no
            código e verificado por testes automatizados.
          </p>
          <p>
            Nossa política de comunicação segue a mesma lógica: não enviamos
            e-mails não solicitados — os únicos e-mails do produto são
            transacionais (confirmação de cadastro, boas-vindas, convites de
            equipe e redefinição de senha).
          </p>
        </div>

        <div className="card">
          <h2>6. Armazenamento e retenção</h2>
          <p>
            Os dados ficam hospedados em datacenter no Brasil (região de São
            Paulo). São mantidos enquanto o contrato com a empresa estiver
            vigente ou enquanto houver obrigação legal de guarda.
          </p>
          <p>
            <strong>Término do tratamento:</strong> no encerramento do
            contrato, os dados do canal são entregues à empresa controladora em
            cópia de segurança cifrada, mediante <strong>termo de
            recebimento</strong> — e só então excluídos definitivamente da
            plataforma, salvo obrigação legal de guarda. Ninguém fica sem os
            seus dados, e nada fica para trás conosco.
          </p>
          <p>
            <strong>Anexos de denúncias</strong> (arquivos enviados
            voluntariamente pelo denunciante junto ao relato) são armazenados
            criptografados e{" "}
            <strong>excluídos automaticamente 12 meses após o envio</strong> —
            essa retenção é informada na própria tela de envio. A empresa
            contratante é orientada a baixar e conservar em arquivo próprio os
            anexos necessários à apuração além desse prazo.
          </p>
          <p>
            <strong>Registro de emissão de relatórios de verificação</strong>{" "}
            (seção 5): cada emissão feita a pedido da fiscalização ou da
            empresa fica registrada — código, período, data, solicitante,
            total de casos, resumos de integridade e o próprio documento, que
            contém só metadados e o nome/CNPJ da empresa — e é conservada por{" "}
            <strong>5 anos a partir da emissão, mesmo após o encerramento do
            contrato</strong>, como evidência do que foi entregue.
          </p>
          <p>
            Detalhes por tipo de dado — relatos, anexos, cadastro, trilha de
            auditoria, backups, logs, e-mails, sessões e o que acontece no
            encerramento do contrato — na{" "}
            <Link href="/retencao">
              Política de Retenção e Descarte de Dados
            </Link>
            .
          </p>
          <p className="muted">
            Orientação à empresa contratante: por recomendação jurídica, as
            apurações concluídas devem ser conservadas em arquivo seguro pelo
            prazo prescricional trabalhista (5 anos na vigência do contrato de
            trabalho e até 2 anos após o desligamento — art. 7º, XXIX, da
            CF/88). O relatório de conformidade do painel, que contém apenas
            metadados, atende a essa guarda sem expor o denunciante.
          </p>
        </div>

        <div className="card">
          <h2>7. Seus direitos (art. 18 da LGPD)</h2>
          <p>
            O art. 18 da LGPD garante a todo titular os direitos de:
          </p>
          <ul>
            <li>confirmação da existência de tratamento de seus dados;</li>
            <li>acesso aos dados;</li>
            <li>
              correção de dados incompletos, inexatos ou desatualizados;
            </li>
            <li>
              anonimização, bloqueio ou eliminação de dados desnecessários,
              excessivos ou tratados em desconformidade com a lei;
            </li>
            <li>
              portabilidade dos dados a outro fornecedor, observada a
              regulamentação da ANPD;
            </li>
            <li>eliminação dos dados tratados com o seu consentimento;</li>
            <li>
              informação sobre com quem compartilhamos seus dados (seção 5);
            </li>
            <li>
              informação sobre a possibilidade de não fornecer consentimento e
              sobre as consequências da negativa;
            </li>
            <li>revogação do consentimento, a qualquer momento;</li>
            <li>
              oposição a tratamento realizado em desconformidade com a LGPD.
            </li>
          </ul>
          <p>
            Um detalhe importante do nosso desenho:{" "}
            <strong>
              se você denunciou anonimamente, nem nós nem a empresa conseguimos
              localizar “os seus” dados
            </strong>{" "}
            — não há vínculo com você. Nesse caso, os direitos sobre o relato
            são exercidos <strong>pelo próprio caso</strong>: com protocolo e
            senha, no chat de acompanhamento, dá para acessar o que foi
            registrado, corrigir e complementar informações e pedir
            providências — <strong>sem precisar se identificar</strong>. Jamais
            pediremos documento ou qualquer identificação para isso.
          </p>
          <p>
            Os demais titulares (gestores do painel, contratantes e
            denunciantes que optaram por se identificar) exercem seus direitos
            escrevendo ao Encarregado de Dados:{" "}
            <a href={`mailto:${BRAND.privacyEmail}`}>{BRAND.privacyEmail}</a>.
            Respondemos no prazo da LGPD.
          </p>
        </div>

        <div className="card">
          <h2>8. Transferência internacional de dados</h2>
          <p>
            <strong>O conteúdo das denúncias não sai do Brasil.</strong> Os
            servidores de aplicação e o banco de dados ficam em datacenter no
            Brasil (região de São Paulo). A triagem assistida por IA, quando
            ativa, roda <strong>100% local</strong>, no nosso próprio servidor,
            em rede interna isolada e sem acesso à internet — nenhum relato é
            enviado a provedores externos de IA nem a qualquer nuvem
            estrangeira.
          </p>
          <p className="muted">
            Ressalvas honestas: (a) o tráfego passa pela Cloudflare como camada
            de proteção (TLS e mitigação de ataques), cuja rede global pode
            processar dados técnicos transitórios fora do Brasil — dados que
            não armazenamos nem associamos a denúncias (seção 2); (b) os
            e-mails transacionais a gestores são enviados pela Brevo, com
            processamento na União Europeia — apenas nome e e-mail da conta do
            gestor, nunca conteúdo de denúncias; (c) uma cópia de segurança do
            banco é espelhada em armazenamento de backup fora do Brasil
            (Backblaze) — <strong>o arquivo inteiro é criptografado no nosso
            servidor antes do envio</strong> (inclusive os nomes dos
            arquivos), de modo que o provedor recebe apenas blocos opacos;
            dentro da cópia, os campos sensíveis (relato, mensagens e
            identificação opcional) permanecem criptografados (AES-256-GCM), e
            a cópia não contém IP nem cadastro do denunciante.{" "}
            <strong>[REVISÃO JURÍDICA]</strong>
          </p>
        </div>

        <div className="card">
          <h2>9. Resposta a incidentes</h2>
          <p>
            Mantemos um plano de resposta a incidentes de segurança, que cobre
            detecção, contenção, avaliação de risco aos titulares e
            comunicação. Confirmado um incidente que possa acarretar risco ou
            dano relevante, comunicamos a(s) empresa(s) controladora(s)
            afetada(s) em até 48 (quarenta e oito) horas úteis da ciência, com
            as informações técnicas necessárias para que elas comuniquem a ANPD
            e os titulares no prazo de 3 (três) dias úteis previsto na
            Resolução CD/ANPD nº 15/2024 (art. 48 da LGPD). Quando o{" "}
            {BRAND.name} for o próprio controlador dos dados afetados, fazemos
            essa comunicação diretamente, no mesmo prazo.
          </p>
        </div>

        <div className="card">
          <h2>10. Alterações desta política</h2>
          <p>
            Se esta política mudar, a data de atualização no topo muda junto e
            alterações relevantes serão destacadas nesta página. Não usaremos
            dados para finalidades diferentes das descritas aqui sem base legal
            para isso.
          </p>
        </div>

        {/* O encarregado é a FUNÇÃO (decisão do Lucas), não uma pessoa nomeada,
            até formalizar. PENDÊNCIA OPERACIONAL: a caixa lgpd@farolseguro.com.br
            (BRAND.privacyEmail) ainda precisa ser criada na hospedagem. */}
        <div className="card">
          <h2>11. Encarregado e contato</h2>
          <p>
            O encarregado pelo tratamento de dados pessoais (art. 41 da LGPD) é
            o <strong>Encarregado de Dados — {BRAND.name}</strong>, com canal
            dedicado:{" "}
            <a href={`mailto:${BRAND.privacyEmail}`}>{BRAND.privacyEmail}</a>.
            É por ele que passam pedidos de titulares, dúvidas sobre esta
            política e comunicações da ANPD. Para assuntos comerciais e de
            suporte, use{" "}
            <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a>.
          </p>
        </div>

        <p className="muted" style={{ margin: "24px 0 48px" }}>
          {BRAND.name} · {BRAND.domain} · Canal de denúncias com anonimato
          verificável.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
