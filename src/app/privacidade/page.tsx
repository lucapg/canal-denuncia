import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { BrandMark } from "@/components/BrandLogo";
import { SiteFooter } from "@/components/SiteFooter";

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
      <nav className="lp-nav">
        <div className="lp-nav-inner">
          <Link href="/" className="brand-mark">
            <BrandMark />
          </Link>
          <div className="lp-nav-links">
            <Link href="/">← Voltar ao site</Link>
          </div>
        </div>
      </nav>

      <main className="container-wide" style={{ maxWidth: 860 }}>
        <h1 style={{ marginTop: 32 }}>Política de Privacidade</h1>
        <p className="muted">
          Última atualização: 25 de julho de 2026 · {BRAND.name} ·{" "}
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
        </div>

        <div className="card">
          <h2>6. Armazenamento e retenção</h2>
          <p>
            Os dados ficam hospedados em datacenter no Brasil (região de São
            Paulo). São mantidos enquanto o contrato com a empresa estiver
            vigente ou enquanto houver obrigação legal de guarda; encerrado o
            contrato, são excluídos de forma definitiva mediante solicitação da
            controladora.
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
          <h2>7. Seus direitos (LGPD)</h2>
          <p>
            Todo titular pode solicitar confirmação de tratamento, acesso,
            correção, anonimização, portabilidade ou exclusão de seus dados,
            além de revogar consentimentos. Um detalhe importante do nosso
            desenho: <strong>se você denunciou anonimamente, nem nós nem a
            empresa conseguimos localizar “os seus” dados</strong> — não há
            vínculo com você. Nesse caso, o exercício de direitos sobre o
            relato é feito pelo próprio caso, usando protocolo e senha no chat
            de acompanhamento.
          </p>
          <p>
            Para exercer qualquer direito, escreva para{" "}
            <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a>.
            Respondemos no prazo da LGPD.
          </p>
        </div>

        <div className="card">
          <h2>8. Alterações desta política</h2>
          <p>
            Se esta política mudar, a data de atualização no topo muda junto e
            alterações relevantes serão destacadas nesta página. Não usaremos
            dados para finalidades diferentes das descritas aqui sem base legal
            para isso.
          </p>
        </div>

        <div className="card">
          <h2>9. Encarregado e contato</h2>
          <p>
            Dúvidas sobre privacidade e o encarregado pelo tratamento de dados
            (DPO) podem ser direcionadas a{" "}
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
