import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { BRAND } from "@/lib/brand";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";

export const metadata: Metadata = {
  title: `Política de Retenção e Descarte de Dados — ${BRAND.name}`,
  description:
    "Por quanto tempo o FarolSeguro guarda cada tipo de dado (relatos, anexos, cadastro, trilha de auditoria, backups, logs, e-mails) e como cada um é eliminado.",
};

// Política de Retenção e Descarte de Dados — transcrição de
// docs/politica-retencao.md em JSX estático (documento próprio exigido pelo
// parecer jurídico de 16/08/2026). Cada linha espelha o que o código ou a
// operação realmente fazem: prazos vêm de src/lib/attachments.ts
// (RETENTION_DAYS), src/lib/session.ts, src/lib/billing.ts (GRACE_DAYS) e
// scripts/backup-farolseguro.sh (RETENTION_DAYS=14). Se um mecanismo mudar no
// código, esta página e o doc mudam juntos.

const Pendente = () => <strong>[PENDENTE DE PRODUTO]</strong>;
const Confirmar = () => <strong>[CONFIRMAR]</strong>;

type Row = {
  tipo: ReactNode;
  onde: ReactNode;
  prazo: ReactNode;
  descarte: ReactNode;
  base: ReactNode;
};

const ROWS: Row[] = [
  {
    tipo: (
      <>
        <strong>Relato</strong> — descrição, local, testemunhas, indicação de
        evidências, data aproximada, relação declarada com a empresa,
        categoria, status, prioridade, protocolo
      </>
    ),
    onde: (
      <>
        Banco de dados da plataforma (SQLite) no servidor da CONTRATADA,
        datacenter no Brasil (São Paulo). Campos de texto livre em colunas
        cifradas (AES-256-GCM); categoria, status, datas e protocolo em claro
      </>
    ),
    prazo: (
      <>
        Enquanto o contrato com a empresa vigorar e, depois, pelo prazo de
        exportação de 30 dias corridos (Termo 3.3/9.3)
      </>
    ),
    descarte: (
      <>
        <strong>Manual</strong>, pela CONTRATADA, após o prazo de exportação:
        não existe rotina automática de purga de relatos nem exclusão de relato
        pelo painel. Eliminação anterior a pedido da empresa controladora
        (procedimento manual, via encarregado)
      </>
    ),
    base: (
      <>
        Cumprimento de obrigação legal da controladora (Lei 14.457/2022, NR-1);
        término do tratamento ao fim da finalidade (LGPD arts. 15 e 16); DPA
        A8.1/A8.3
      </>
    ),
  },
  {
    tipo: (
      <>
        <strong>Mensagens do caso</strong> (denunciante ↔ empresa) e{" "}
        <strong>notas internas</strong> dos gestores
      </>
    ),
    onde: (
      <>Mesmo banco; corpo das mensagens e notas cifrado, vinculado ao caso</>
    ),
    prazo: <>Mesmo prazo do relato</>,
    descarte: (
      <>
        Junto do relato (a exclusão do caso apaga mensagens e notas em cascata)
      </>
    ),
    base: <>Idem relato</>,
  },
  {
    tipo: (
      <>
        <strong>Identificação opcional do denunciante</strong> (só existe se
        ele decidiu se identificar) e <strong>senha de acompanhamento</strong>
      </>
    ),
    onde: (
      <>
        Mesmo banco; identificação cifrada; senha apenas como hash argon2
        (irrecuperável)
      </>
    ),
    prazo: <>Mesmo prazo do relato</>,
    descarte: (
      <>
        Junto do relato; a pedido do titular que se identificou, mediante
        contato com o encarregado (procedimento manual, sem prazo automático)
      </>
    ),
    base: (
      <>
        Consentimento (LGPD art. 7º, I) e eliminação a pedido (art. 18, VI); a
        senha é credencial do próprio caso
      </>
    ),
  },
  {
    tipo: (
      <>
        <strong>Dados da triagem de conflito de interesse</strong> (lista de
        gestores impedidos e histórico explicativo, este cifrado; resultado do
        refino por IA local, quando ativo)
      </>
    ),
    onde: (
      <>
        Mesmo banco. A IA roda em rede interna isolada, sem persistir relatos
        fora do banco (o volume do serviço guarda só o modelo)
      </>
    ),
    prazo: <>Mesmo prazo do relato</>,
    descarte: <>Junto do relato</>,
    base: (
      <>
        Segurança do procedimento de apuração; legítimo interesse (art. 7º, IX)
      </>
    ),
  },
  {
    tipo: (
      <>
        <strong>Anexos de denúncias</strong> (JPG, PNG ou PDF; até 5 arquivos
        de 5 MB, 15 MB por relato) e seu registro (nome sanitizado, tipo,
        tamanho, data de envio e de expiração)
      </>
    ),
    onde: (
      <>
        Arquivo cifrado em disco no servidor (
        <code>data/anexos/&lt;caso&gt;/&lt;id&gt;.bin</code>) + registro no
        banco
      </>
    ),
    prazo: (
      <>
        <strong>365 dias contados do envio</strong>, prazo informado ao
        denunciante na tela de envio e exibido, por anexo, no painel
      </>
    ),
    descarte: (
      <>
        <strong>Automático</strong>: a rotina de expurgo apaga arquivo e
        registro vencidos; ela roda de forma oportunista ao registrar um novo
        relato no canal e ao abrir o painel (Dashboard) — não há agendador
        dedicado, então o descarte pode ocorrer horas ou dias depois do
        vencimento, no primeiro desses eventos. Se o contrato terminar antes,
        os anexos vão junto do relato (manual). Cópias em backup só desaparecem
        com a rotação (seção 4)
      </>
    ),
    base: (
      <>
        Necessidade e adequação (LGPD art. 6º, III); Termo 3.3; DPA A8.2
      </>
    ),
  },
  {
    tipo: (
      <>
        <strong>Cadastro da empresa contratante</strong> — razão social, CNPJ,
        e-mail e telefone de faturamento, faixa de colaboradores,
        porte/capital/situação cadastral obtidos da Receita, plano, ciclo,
        status da conta, personalização (cor e logo),{" "}
        <strong>registro do aceite do Termo</strong> (data e versão)
      </>
    ),
    onde: <>Banco da plataforma</>,
    prazo: (
      <>
        Enquanto a conta existir (vigência + prazo de exportação). Registro do
        aceite, dados de faturamento e histórico de cobrança podem ser
        conservados após o encerramento pelo tempo necessário à defesa em
        eventual litígio e ao cumprimento de obrigações fiscais —{" "}
        <Confirmar /> prazo com o advogado
      </>
    ),
    descarte: (
      <>
        <strong>Manual</strong>, pela CONTRATADA, no encerramento (seção 5);
        não há exclusão de empresa pelo painel nem pelo backoffice
      </>
    ),
    base: (
      <>
        Execução do contrato (art. 7º, V); obrigação legal/regulatória (art.
        7º, II); exercício regular de direitos (art. 7º, VI)
      </>
    ),
  },
  {
    tipo: (
      <>
        <strong>Dados comerciais de cobrança</strong> — cliente, assinatura e
        pagamentos no gateway Asaas; na plataforma ficam só os identificadores
        e a trilha de eventos do webhook (id do pagamento, evento, empresa,
        data)
      </>
    ),
    onde: (
      <>
        Gateway Asaas (só dados comerciais da contratante; nunca conteúdo de
        denúncias) e banco da plataforma
      </>
    ),
    prazo: (
      <>
        Enquanto houver assinatura; registros de pagamento pelos prazos fiscais
        e contábeis aplicáveis
      </>
    ),
    descarte: (
      <>
        Identificadores locais: manual, com os dados da empresa. No gateway:
        conforme a política de retenção do Asaas — <Confirmar />
      </>
    ),
    base: <>Execução do contrato; obrigação fiscal</>,
  },
  {
    tipo: (
      <>
        <strong>Usuários do painel</strong> — nome, e-mail corporativo, papel,
        setor, hash argon2 da senha, marca de conclusão do tour
      </>
    ),
    onde: <>Banco da plataforma</>,
    prazo: (
      <>Enquanto o vínculo com a empresa existir e até o fim do contrato</>
    ),
    descarte: (
      <>
        <strong>Imediata pelo painel</strong>: um administrador da empresa pode
        excluir usuários (sessões e tokens de senha caem em cascata). O nome do
        autor permanece na trilha de auditoria e como autor de mensagens/notas
        já enviadas. No encerramento, manual com o restante
      </>
    ),
    base: (
      <>
        Execução do contrato (art. 7º, V); rastreabilidade (trilha de
        auditoria)
      </>
    ),
  },
  {
    tipo: (
      <>
        <strong>Registros transitórios de cadastro e de senha</strong> —
        cadastro pendente de confirmação de e-mail (dados do formulário) e
        tokens de redefinição de senha
      </>
    ),
    onde: <>Banco da plataforma</>,
    prazo: (
      <>
        Cadastro pendente: <strong>24 h</strong> de validade; token de senha:{" "}
        <strong>1 h</strong>, uso único
      </>
    ),
    descarte: (
      <>
        Perdem a validade automaticamente pelo prazo; registros anteriores do
        mesmo e-mail são apagados a cada novo pedido; tokens caem com a
        exclusão do usuário. <Pendente /> expurgo periódico dos registros já
        vencidos ou consumidos (hoje ficam no banco, inertes)
      </>
    ),
    base: (
      <>Procedimentos preliminares ao contrato (art. 7º, V); segurança</>
    ),
  },
  {
    tipo: (
      <>
        <strong>Sessões e cookies</strong> — cookie <code>cd_session</code> do
        painel (httpOnly, sameSite, secure) com registro no servidor (hash do
        token); cookie <code>cd_backoffice</code> da área interna da CONTRATADA
        (sem registro no servidor). Nenhum outro cookie: sem analytics nem
        rastreadores; o widget anti-bot (Cloudflare Turnstile), quando ativo
        nos formulários de relato e cadastro, é executado pela Cloudflare e a
        plataforma não guarda o token de validação
      </>
    ),
    onde: (
      <>
        Navegador do usuário; banco da plataforma (só a sessão do painel)
      </>
    ),
    prazo: (
      <>
        Painel: <strong>8 horas</strong> ou até sair; backoffice:{" "}
        <strong>24 horas</strong>
      </>
    ),
    descarte: (
      <>
        Ao sair, cookie e registro são apagados; na troca de senha, as sessões
        dos outros dispositivos são derrubadas; em incidente, revogação em
        massa (plano de resposta, §4). Sessões vencidas deixam de valer no
        ato. <Pendente /> expurgo periódico dos registros de sessão já
        vencidos
      </>
    ),
    base: <>Execução do contrato; segurança</>,
  },
  {
    tipo: (
      <>
        <strong>Trilha de auditoria</strong> — ação, tipo e nome do autor,
        data/hora, detalhe e caso relacionado (nunca o conteúdo do relato)
      </>
    ),
    onde: <>Banco da plataforma</>,
    prazo: (
      <>
        Enquanto a conta existir (vigência + prazo de exportação); sobrevive à
        exclusão de usuários e ao expurgo de anexos; não é editável pelo painel
      </>
    ),
    descarte: (
      <>
        <strong>Manual</strong>, com os dados da empresa, no encerramento
      </>
    ),
    base: (
      <>
        Registro das operações de tratamento (LGPD art. 37); evidência de
        diligência da controladora; DPA A3.5
      </>
    ),
  },
  {
    tipo: (
      <>
        <strong>Relatório de conformidade e exportação CSV</strong> (só
        metadados: protocolo, categoria, status, datas, contagens)
      </>
    ),
    onde: (
      <>Gerados sob demanda no painel; a plataforma não guarda cópia</>
    ),
    prazo: <>Não retidos</>,
    descarte: <>Não se aplica (cabe à empresa arquivar o que baixar)</>,
    base: <>Prestação de contas da controladora</>,
  },
  {
    tipo: (
      <>
        <strong>Backups locais</strong> — snapshot do banco (
        <code>.db.gz</code>) e arquivo dos anexos (<code>.tar.gz</code>), a
        cada 6 horas
      </>
    ),
    onde: (
      <>
        Disco do servidor da CONTRATADA (Brasil), fora do checkout da
        aplicação, diretório e arquivos legíveis só pelo dono do processo.
        Contêm os campos cifrados (a chave não vai no backup); não contêm IP
        nem cadastro do denunciante
      </>
    ),
    prazo: <><strong>14 dias</strong></>,
    descarte: (
      <>
        <strong>Automático</strong>: rotação a cada execução do script — cópias
        com mais de 14 dias são removidas
      </>
    ),
    base: (
      <>
        Continuidade do serviço e integridade da evidência (plano de incidentes
        §7; runbook de restauração)
      </>
    ),
  },
  {
    tipo: (
      <>
        <strong>Espelho externo dos backups</strong> (Backblaze B2, EUA)
      </>
    ),
    onde: (
      <>
        Bucket privado; as cópias são cifradas integralmente no servidor
        (rclone crypt: conteúdo e nomes de arquivo) antes do envio — o provedor
        recebe blocos opacos
      </>
    ),
    prazo: (
      <>
        Mesmos <strong>14 dias</strong>: o sincronismo replica a rotação
        local, e o que sai do disco sai do bucket na execução seguinte (até 6 h
        depois)
      </>
    ),
    descarte: (
      <>
        <strong>Automático</strong>, pelo sincronismo. <Confirmar /> se o
        bucket mantém versões antigas dos arquivos (lifecycle do B2): nesse
        caso a exclusão do sincronismo oculta a cópia, mas não a destrói até a
        regra de ciclo de vida agir
      </>
    ),
    base: (
      <>
        Continuidade (cópia geográfica); transferência internacional com
        salvaguarda de cifra (LGPD arts. 33 e ss.); DPA A4.1-d e A9
      </>
    ),
  },
  {
    tipo: (
      <>
        <strong>Logs da aplicação</strong> (saída do container)
      </>
    ),
    onde: (
      <>
        Host do servidor (driver de logs do Docker); sem dados pessoais — a
        aplicação não registra IP, user-agent, e-mail, protocolo, senha ou
        token (auditoria de 16/08/2026)
      </>
    ),
    prazo: (
      <>
        Até o container ser recriado no deploy seguinte; <Confirmar /> rotação
        por tamanho — não configurada na auditoria (achado B12)
      </>
    ),
    descarte: (
      <>
        Recriação do container / rotação do Docker; em incidente, cópia
        preservada como evidência (plano de resposta §4) — <Confirmar /> prazo
        de descarte dessas cópias após o fechamento do incidente
      </>
    ),
    base: <>Segurança e operação (art. 7º, IX)</>,
  },
  {
    tipo: (
      <>
        <strong>Logs de acesso do servidor web e da camada de rede</strong>
      </>
    ),
    onde: <>Proxy reverso na VPS; Cloudflare (proxy/TLS)</>,
    prazo: (
      <>
        Log de acesso do proxy: desativado (Política de Privacidade §2) —{" "}
        <Confirmar /> estado atual no proxy. Cloudflare: dados técnicos
        transitórios com retenção própria do provedor, sem Logpush
      </>
    ),
    descarte: (
      <>
        Não gerados (proxy) / não controlados pela CONTRATADA (Cloudflare)
      </>
    ),
    base: <>Minimização</>,
  },
  {
    tipo: (
      <>
        <strong>Log do backup</strong> (horários, tamanhos, resultado do
        espelhamento)
      </>
    ),
    onde: <>Disco do servidor, mesmo diretório dos backups</>,
    prazo: (
      <>
        Indeterminado (arquivo de anexação contínua, sem dados pessoais) —{" "}
        <Confirmar /> rotação
      </>
    ),
    descarte: <>Manual</>,
    base: <>Operação</>,
  },
  {
    tipo: (
      <>
        <strong>E-mails transacionais</strong> — verificação de cadastro,
        boas-vindas, convites e liberação de acesso, redefinição de senha,
        alerta interno de cadastro novo (nome da empresa, CNPJ, nome e e-mail
        do responsável, faixa de colaboradores)
      </>
    ),
    onde: (
      <>
        Enviados pela Brevo (processamento na União Europeia). Trafegam nome,
        e-mail, nome da empresa e links com token; <strong>nunca</strong>{" "}
        conteúdo de denúncias. A plataforma não guarda cópia dos e-mails
        enviados
      </>
    ),
    prazo: (
      <>
        Registro de envio conforme a política de retenção de logs transacionais
        da Brevo — <Confirmar /> prazo
      </>
    ),
    descarte: (
      <>No provedor, conforme a política dele; nada a eliminar localmente</>
    ),
    base: (
      <>Execução do contrato / comunicações operacionais; DPA A4.1-c</>
    ),
  },
  {
    tipo: (
      <>
        <strong>Dados após o encerramento do contrato</strong>
      </>
    ),
    onde: <>Banco, disco de anexos e backups</>,
    prazo: (
      <>
        Prazo de exportação de <strong>30 dias corridos</strong> contados do
        encerramento (Termo 9.3); depois, eliminação; cópias em backup
        persistem por até <strong>14 dias</strong> adicionais até a rotação
      </>
    ),
    descarte: (
      <>Ver seção 5 (procedimento manual, com termo de recebimento)</>
    ),
    base: <>Termo 9.3; DPA A8.3/A8.4</>,
  },
  {
    tipo: (
      <>
        <strong>Dados do trial não convertido</strong>
      </>
    ),
    onde: <>Banco, disco de anexos e backups</>,
    prazo: (
      <>
        Trial de 30 dias; vencido, o painel é bloqueado, mas o canal público
        continua no ar e a conta segue existindo — <Pendente /> rotina e prazo
        de eliminação de trials não convertidos; <Confirmar /> prazo a adotar
      </>
    ),
    descarte: (
      <>
        Hoje: <strong>manual</strong>, a pedido da empresa (e-mail de contato
        ou encarregado). Nada é apagado automaticamente
      </>
    ),
    base: (
      <>Procedimentos preliminares/execução do contrato (art. 7º, V)</>
    ),
  },
];

const cellStyle = { verticalAlign: "top" as const, fontSize: "0.88rem" };

export default function RetencaoPage() {
  return (
    <div className="lp">
      <SiteNav />

      <main className="container-wide" style={{ maxWidth: 860 }}>
        <h1 style={{ marginTop: 32 }}>
          Política de Retenção e Descarte de Dados — {BRAND.name}
        </h1>
        <p className="muted">
          Versão de 16 de agosto de 2026 · detalha a cláusula 3.3 e 9.3 do{" "}
          <Link href="/termos">Termo de Adesão v9</Link>, o A8 do{" "}
          <Link href="/dpa">DPA</Link> e a seção 6 da{" "}
          <Link href="/privacidade">Política de Privacidade</Link>
        </p>

        <div className="card">
          <h2>1. Alcance e princípios</h2>
          <p>
            Esta política descreve, para cada tipo de dado tratado pela
            plataforma {BRAND.name} (operada por {BRAND.legalName}, a
            CONTRATADA), onde ele fica, por quanto tempo é mantido, como é
            eliminado e com que fundamento. Aplica-se aos dados das denúncias
            (dos quais a empresa contratante é controladora e a CONTRATADA,
            operadora) e aos dados de cadastro das empresas e dos usuários do
            painel (dos quais a CONTRATADA é controladora).
          </p>
          <p>
            Cada linha espelha o que o sistema e a operação realmente fazem: o
            que ainda não existe está marcado <Pendente /> e o que não pôde ser
            confirmado nesta versão, <Confirmar />.
          </p>
          <p>Princípios que orientam os prazos:</p>
          <ul>
            <li>
              <strong>Minimização</strong> — o dado mais protegido é o que não
              existe: a plataforma não coleta IP, user-agent, geolocalização
              nem cadastro do denunciante, então não há o que reter nem
              descartar nessa categoria.
            </li>
            <li>
              <strong>Retenção pela finalidade</strong> — os dados do canal
              existem para a apuração pela empresa e ficam disponíveis enquanto
              o contrato durar; anexos, por serem volumosos e não constituírem
              repositório de provas, têm prazo próprio e curto.
            </li>
            <li>
              <strong>Cifra em repouso</strong> — relato, mensagens, notas
              internas, identificação opcional e anexos são armazenados
              criptografados (AES-256-GCM); a eliminação definitiva de qualquer
              cópia depende de apagar o dado ou de tornar a chave inacessível.
            </li>
            <li>
              <strong>Descarte verificável</strong> — cada tipo de dado tem um
              mecanismo nomeado (automático ou manual) e um responsável.
            </li>
          </ul>
        </div>

        <div className="card">
          <h2>2. Tabela de retenção por tipo de dado</h2>
          <div className="table-wrap">
            <table style={{ minWidth: 980 }}>
              <thead>
                <tr>
                  <th style={{ verticalAlign: "top" }}>Tipo de dado</th>
                  <th style={{ verticalAlign: "top" }}>Onde fica</th>
                  <th style={{ verticalAlign: "top" }}>Por quanto tempo</th>
                  <th style={{ verticalAlign: "top" }}>Como é eliminado</th>
                  <th style={{ verticalAlign: "top" }}>Base / justificativa</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r, i) => (
                  <tr key={i}>
                    <td style={cellStyle}>{r.tipo}</td>
                    <td style={cellStyle}>{r.onde}</td>
                    <td style={cellStyle}>{r.prazo}</td>
                    <td style={cellStyle}>{r.descarte}</td>
                    <td style={cellStyle}>{r.base}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2>3. Como o descarte acontece</h2>
          <p>
            <strong>Automático (sem intervenção humana):</strong>
          </p>
          <ul>
            <li>
              expurgo de anexos vencidos (365 dias) — executado pela aplicação
              de forma oportunista, ao registrar um novo relato ou ao abrir o
              painel;
            </li>
            <li>
              rotação de backups locais (14 dias) — a cada execução do script
              de backup, de 6 em 6 horas;
            </li>
            <li>
              rotação do espelho externo — o sincronismo do mesmo script apaga
              no B2 o que a rotação local apagou;
            </li>
            <li>
              expiração de sessões (8 h / 24 h), cadastros pendentes (24 h) e
              tokens de senha (1 h) — o registro perde a validade no prazo,
              ainda que a linha fique no banco até o expurgo previsto em{" "}
              <Pendente />.
            </li>
          </ul>
          <p>
            <strong>Manual (executado pela CONTRATADA):</strong>
          </p>
          <ul>
            <li>
              eliminação dos dados de uma empresa após o encerramento do
              contrato (seção 5) e de trials não convertidos, mediante pedido;
            </li>
            <li>
              eliminação de dados a pedido de titular ou da empresa
              controladora, quando cabível (relato específico, identificação
              opcional): a solicitação chega ao encarregado (
              <a href={`mailto:${BRAND.privacyEmail}`}>{BRAND.privacyEmail}</a>
              ), é registrada e executada diretamente no banco e no disco de
              anexos, com registro na trilha interna do atendimento;
            </li>
            <li>
              descarte de logs e evidências copiados durante um incidente (plano
              de resposta a incidentes, §4) — o plano ainda não fixa quando:{" "}
              <Confirmar />.
            </li>
          </ul>
          <p>
            <strong>Manual (executado pela empresa contratante, no painel):</strong>
          </p>
          <ul>
            <li>exclusão de usuários do painel (imediata);</li>
            <li>
              download de anexos e do relatório/CSV antes dos prazos de
              expurgo — a plataforma não é repositório de provas.
            </li>
          </ul>
          <p>
            Quem executa os procedimentos manuais da CONTRATADA é o responsável
            técnico pela operação (hoje, o próprio dono da plataforma), com
            acesso ao servidor por rede privada; toda intervenção direta no
            banco é precedida de backup, conforme o runbook de restauração.
          </p>
        </div>

        <div className="card">
          <h2>4. Backups e cópias residuais</h2>
          <p>
            Um dado eliminado do banco ou do disco de anexos ainda pode existir
            dentro de um backup por até 14 dias (local e espelho). Isso vale
            inclusive para os anexos expurgados automaticamente aos 365 dias e
            para os dados apagados a pedido. Os backups são cifrados (campos
            sensíveis pela aplicação; o arquivo inteiro, no espelho externo,
            pelo rclone crypt) e só são restaurados nos casos previstos no
            runbook — nunca para &quot;recuperar&quot; um dado que foi
            eliminado de propósito. Restaurar um backup depois de uma
            eliminação a pedido exige repetir a eliminação sobre a cópia
            restaurada.
          </p>
        </div>

        <div className="card">
          <h2>5. Encerramento do contrato — linha do tempo</h2>
          <ol>
            <li>
              <strong>Fim da vigência</strong> (cancelamento ao fim do ciclo,
              Termo 9.2, ou rescisão).
            </li>
            <li>
              <strong>Carência de 7 dias</strong>: o painel continua acessível,
              e a empresa pode baixar anexos e o relatório/CSV. Depois disso o
              painel é bloqueado; o canal público do denunciante nunca é
              bloqueado.
            </li>
            <li>
              <strong>Prazo de exportação de 30 dias corridos</strong> (Termo
              9.3): a CONTRATADA entrega, mediante{" "}
              <strong>termo de recebimento</strong>, cópia de segurança cifrada
              dos dados do canal (banco e anexos vigentes) — DPA A8.4.
              Procedimento manual, por solicitação ao e-mail de contato.{" "}
              <Confirmar /> formato de entrega e forma de decifração pela
              contratante; <Confirmar /> se o acesso ao painel deve ser mantido
              pelos 30 dias (hoje o bloqueio ocorre aos 7).
            </li>
            <li>
              <strong>Eliminação definitiva</strong> — formalizado o
              recebimento, ou transcorridos os 30 dias sem manifestação: a
              CONTRATADA apaga, manualmente, relatos, mensagens, notas, anexos,
              usuários, trilha de auditoria e cadastro da empresa (ressalvados
              registro do aceite e dados de faturamento, seção 2). Não há
              rotina automática. <Confirmar /> prazo máximo para a execução
              manual após o dia 30.
            </li>
            <li>
              <strong>Rotação dos backups</strong> — até 14 dias depois da
              eliminação, as cópias que ainda continham os dados são removidas
              pela rotação (local e B2).
            </li>
          </ol>
        </div>

        <div className="card">
          <h2>6. Direitos dos titulares</h2>
          <p>
            Denunciantes anônimos exercem seus direitos sobre o próprio caso,
            com protocolo e senha, no acompanhamento — inclusive complementar
            ou corrigir o relato — sem identificação. Denunciantes que optaram
            por se identificar, usuários do painel e contratantes podem pedir
            eliminação ao encarregado (
            <a href={`mailto:${BRAND.privacyEmail}`}>{BRAND.privacyEmail}</a>
            ); o pedido é atendido no prazo da LGPD, observadas as obrigações
            legais de guarda da controladora e as ressalvas da seção 4.
          </p>
        </div>

        <div className="card">
          <h2>7. Relação com os demais documentos</h2>
          <ul>
            <li>
              <Link href="/termos">Termo de Adesão v9</Link> — cláusula 3.3
              (retenção de anexos por 12 meses e dever da contratante de baixar
              as provas) e cláusula 9.3 (30 dias de exportação e eliminação):
              esta política detalha como esses prazos são cumpridos.
            </li>
            <li>
              <Link href="/dpa">DPA (Anexo I)</Link> — A8.1 a A8.4 (retenção e
              eliminação, termo de recebimento): esta política é o detalhamento
              por tipo de dado; A4.1 (suboperadores) e A9 (transferência
              internacional) explicam onde ficam os backups e os e-mails.
            </li>
            <li>
              <Link href="/privacidade">Política de Privacidade</Link> — seção
              6 (armazenamento e retenção) resume esta política; seções 2 e 8
              detalham o que não é coletado e o que sai do Brasil.
            </li>
          </ul>
          <p>
            Em caso de divergência, prevalecem os prazos e mecanismos descritos
            aqui, porque refletem o comportamento efetivo do sistema; os
            documentos contratuais devem ser ajustados junto.
          </p>
        </div>

        <div className="card">
          <h2>8. Itens em aberto nesta versão</h2>
          <ul>
            <li>
              <Pendente /> rotina e prazo de eliminação de trials não
              convertidos (hoje a conta e o canal continuam existindo
              indefinidamente).
            </li>
            <li>
              <Pendente /> expurgo periódico de registros já vencidos: sessões,
              cadastros pendentes e tokens de senha (inertes, mas permanecem no
              banco).
            </li>
            <li>
              <Confirmar /> prazo de conservação, após o encerramento, do
              registro do aceite do Termo e dos dados de faturamento.
            </li>
            <li>
              <Confirmar /> política de retenção do Asaas (dados comerciais) e
              da Brevo (logs de e-mail transacional).
            </li>
            <li>
              <Confirmar /> versionamento/lifecycle do bucket B2 (se versões
              antigas sobrevivem ao sincronismo).
            </li>
            <li>
              <Confirmar /> rotação dos logs do container e do log do backup;
              estado atual do log de acesso no proxy reverso; prazo de descarte
              das evidências copiadas em incidentes.
            </li>
            <li>
              <Confirmar /> formato de entrega da cópia cifrada no
              encerramento, se o painel deve seguir acessível pelos 30 dias de
              exportação e prazo máximo para a eliminação manual após o dia 30.
            </li>
          </ul>
        </div>

        <div className="card">
          <h2>9. Alterações</h2>
          <p>
            Mudanças nesta política atualizam a data no topo desta página. Se
            um mecanismo de descarte mudar no sistema (por exemplo, o prazo de
            expurgo dos anexos ou a rotação dos backups), esta política muda
            junto — e o Termo 3.3, o DPA A8 e a Privacidade §6 são conferidos.
          </p>
          <p className="muted" style={{ marginBottom: 0 }}>
            Versão de 16 de agosto de 2026. Leia também o{" "}
            <Link href="/termos">Termo de Adesão v9</Link>, o{" "}
            <Link href="/dpa">DPA</Link> e a{" "}
            <Link href="/privacidade">Política de Privacidade</Link>.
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
