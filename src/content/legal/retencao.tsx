import Link from "next/link";
import type { ReactNode } from "react";
import { BRAND } from "@/lib/brand";
import { CURRENT_TERMS_VERSION } from "@/lib/termo/versoes";
import { RodapeVersao } from "@/components/PaginaLegal";

// Política de Retenção e Descarte de Dados — transcrição do texto público de
// docs/politica-retencao.md em JSX estático (documento próprio exigido pelo
// parecer jurídico de 16/08/2026). Registro de POLÍTICA: compromissos e
// mecanismos em linguagem de operação, sem detalhe de implementação. Os
// prazos vêm de src/lib/caso/anexos.ts (RETENCAO_DIAS), src/lib/auth/session.ts,
// src/lib/billing/assinatura.ts (CARENCIA_DIAS) e scripts/backup-farolseguro.sh
// (RETENTION_DAYS=14). Os prazos JURÍDICOS (5 anos do aceite/trilha
// contratual e do faturamento/NFS-e, 90 dias do trial, 30 dias das evidências
// de incidente, 5 anos do registro de emissão) foram fixados pelo parecer de
// 17/08/2026 (docs/revisao-juridica/parecer-2-2026-08-17.md, §3.3) — não
// mexer sem nova revisão. Se um mecanismo mudar no código, esta página e o
// doc mudam juntos.

export const RETENCAO_META = {
  title: `Política de Retenção e Descarte de Dados — ${BRAND.name}`,
  description:
    "Por quanto tempo o FarolSeguro guarda cada tipo de dado (relatos, anexos, cadastro, trilha de auditoria, backups, logs, e-mails) e como cada um é eliminado.",
};

export const RETENCAO_TITULO = (
  <>Política de Retenção e Descarte de Dados — {BRAND.name}</>
);

export const RETENCAO_SUBTITULO = (
  <>
    Versão de 17 de agosto de 2026 · detalha as cláusulas 3.3 e 9.3 do{" "}
    <Link href="/termos">Termo de Adesão {CURRENT_TERMS_VERSION}</Link>, o A8 do{" "}
    <Link href="/dpa">DPA</Link> e a seção 6 da{" "}
    <Link href="/privacidade">Política de Privacidade</Link>
  </>
);

export const RETENCAO_RODAPE = (
  <>
    Voltar para <Link href="/">a página inicial</Link> ou{" "}
    <Link href="/comecar">começar grátis</Link>.
  </>
);

// Tabela de retenção por tipo de dado (seção 2) — uma linha por tipo. É o
// coração do documento: 25 linhas × 5 colunas, com marcação inline (<strong>)
// no texto de cada célula.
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
        evidências, data aproximada, relação declarada com a empresa, categoria,
        status, prioridade, protocolo
      </>
    ),
    onde: (
      <>
        Banco de dados da plataforma, em servidor da CONTRATADA localizado no
        Brasil (região de São Paulo). Os campos de texto livre são armazenados
        cifrados (AES-256-GCM); categoria, status, datas e protocolo em claro
      </>
    ),
    prazo: (
      <>
        Enquanto o contrato com a empresa vigorar e, depois, pelo prazo de
        exportação de 30 (trinta) dias corridos (Termo 9.3)
      </>
    ),
    descarte: (
      <>
        Eliminação executada pela CONTRATADA, mediante procedimento documentado,
        em até 30 (trinta) dias após o término do prazo de exportação.
        Eliminação antecipada de um caso específico a pedido da empresa
        controladora, pelo encarregado, em até 30 (trinta) dias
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
      <>Junto do relato (a eliminação do caso abrange mensagens e notas)</>
    ),
    base: <>Idem relato</>,
  },
  {
    tipo: (
      <>
        <strong>Identificação opcional do denunciante</strong> (só existe se ele
        decidiu se identificar) e <strong>senha de acompanhamento</strong>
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
        contato com o encarregado, em até 30 (trinta) dias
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
        Mesmo banco. A IA executa em rede interna isolada da CONTRATADA e não
        mantém base própria de relatos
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
        <strong>Anexos de denúncias</strong> (JPG, PNG ou PDF; até 5 arquivos de
        5 MB, 15 MB por relato) e seu registro (nome, tipo, tamanho, data de
        envio e de expiração)
      </>
    ),
    onde: (
      <>
        Arquivo cifrado em disco no servidor da CONTRATADA (Brasil) + registro
        no banco
      </>
    ),
    prazo: (
      <>
        <strong>12 (doze) meses contados do envio</strong>, prazo informado ao
        denunciante na tela de envio e exibido, por anexo, no painel da empresa
      </>
    ),
    descarte: (
      <>
        <strong>Eliminação automática</strong> 12 meses após o envio: a rotina
        de expurgo apaga arquivo e registro vencidos e roda continuamente
        durante a operação normal do serviço. Se o contrato terminar antes, os
        anexos são eliminados junto do relato. Cópias em backup são eliminadas
        pela rotação em até 14 (quatorze) dias (seção 4)
      </>
    ),
    base: <>Necessidade e adequação (LGPD art. 6º, III); Termo 3.3; DPA A8.2</>,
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
        Enquanto a conta existir (vigência + prazo de exportação). Depois do
        encerramento: o{" "}
        <strong>
          registro do aceite do Termo e a trilha de auditoria contratual
        </strong>{" "}
        por <strong>5 (cinco) anos contados do encerramento do contrato</strong>
        ; os{" "}
        <strong>
          dados de faturamento, o histórico de cobrança e as NFS-e
        </strong>{" "}
        por <strong>5 (cinco) anos contados da emissão</strong>. Findos esses
        prazos, são eliminados
      </>
    ),
    descarte: (
      <>
        Eliminação executada pela CONTRATADA, mediante procedimento documentado,
        em até 30 (trinta) dias após o término do prazo de exportação
        (ressalvados os registros acima, eliminados ao fim dos 5 anos)
      </>
    ),
    base: (
      <>
        Execução do contrato (art. 7º, V); obrigação legal/regulatória (art. 7º,
        II); exercício regular de direitos (art. 7º, VI). Prazos: art. 206, §
        5º, I do Código Civil (prescrição de pretensões contratuais) e art. 174
        do CTN (prescrição tributária)
      </>
    ),
  },
  {
    tipo: (
      <>
        <strong>Dados comerciais de cobrança</strong> — cliente, assinatura e
        pagamentos no gateway de pagamento (Asaas); na plataforma ficam só os
        identificadores e o registro dos eventos de pagamento (id do pagamento,
        evento, empresa, data)
      </>
    ),
    onde: (
      <>
        Gateway de pagamento (só dados comerciais da contratante; nunca conteúdo
        de denúncias) e banco da plataforma
      </>
    ),
    prazo: (
      <>
        Enquanto houver assinatura; os registros de pagamento e as NFS-e por{" "}
        <strong>5 (cinco) anos contados da emissão</strong>
      </>
    ),
    descarte: (
      <>
        Identificadores locais: junto dos dados da empresa. No gateway: conforme
        a política de retenção do provedor
      </>
    ),
    base: <>Execução do contrato; obrigação fiscal (art. 174 do CTN)</>,
  },
  {
    tipo: (
      <>
        <strong>Usuários do painel</strong> — nome, e-mail corporativo, papel,
        setor, hash argon2 da senha, marca de conclusão do tour de primeiro
        acesso
      </>
    ),
    onde: <>Banco da plataforma</>,
    prazo: (
      <>Enquanto o vínculo com a empresa existir e até o fim do contrato</>
    ),
    descarte: (
      <>
        <strong>Imediata pelo painel</strong>: um administrador da empresa pode
        excluir usuários a qualquer momento (sessões e tokens de senha caem
        junto). O nome do autor permanece na trilha de auditoria e como autor de
        mensagens/notas já enviadas. No encerramento do contrato, junto dos
        dados da empresa
      </>
    ),
    base: (
      <>
        Execução do contrato (art. 7º, V); rastreabilidade (trilha de auditoria)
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
        Cadastro pendente: <strong>24 (vinte e quatro) horas</strong>; token de
        senha: <strong>1 (uma) hora</strong>, uso único
      </>
    ),
    descarte: (
      <>
        Tornam-se inválidos no vencimento; registros anteriores do mesmo e-mail
        são substituídos a cada novo pedido; os registros vencidos ou já
        utilizados são removidos periodicamente pela CONTRATADA
      </>
    ),
    base: <>Procedimentos preliminares ao contrato (art. 7º, V); segurança</>,
  },
  {
    tipo: (
      <>
        <strong>Sessões e cookies</strong> — cookie de sessão do painel
        (httpOnly, essencial) com registro no servidor; cookie de sessão da área
        interna de administração da CONTRATADA. Nenhum outro cookie: sem
        analytics nem rastreadores; o widget anti-bot (Cloudflare Turnstile),
        quando ativo nos formulários de relato e cadastro, é executado pela
        Cloudflare e a plataforma não guarda o token de validação
      </>
    ),
    onde: (
      <>Navegador do usuário; banco da plataforma (só a sessão do painel)</>
    ),
    prazo: (
      <>
        Painel: <strong>8 (oito) horas</strong> ou até sair; área interna da
        CONTRATADA: <strong>24 (vinte e quatro) horas</strong>
      </>
    ),
    descarte: (
      <>
        Ao sair, cookie e registro são apagados; na troca de senha, as sessões
        dos outros dispositivos são encerradas; em incidente, revogação em massa
        (plano de resposta a incidentes). Sessões vencidas tornam-se inválidas
        no vencimento e os registros são removidos periodicamente pela
        CONTRATADA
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
        exclusão de usuários e ao expurgo de anexos; não é editável pelo painel.
        Os <strong>eventos contratuais</strong> (aceite e notificação de versão
        do Termo) seguem o registro do aceite:{" "}
        <strong>5 (cinco) anos contados do encerramento do contrato</strong>
      </>
    ),
    descarte: (
      <>
        Junto dos dados da empresa, no encerramento (em até 30 dias após o
        término do prazo de exportação), ressalvados os eventos contratuais,
        eliminados ao fim dos 5 anos
      </>
    ),
    base: (
      <>
        Registro das operações de tratamento (LGPD art. 37); evidência de
        diligência da controladora; DPA A3.5; art. 206, § 5º, I do Código Civil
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
    onde: <>Gerados sob demanda no painel; a plataforma não guarda cópia</>,
    prazo: <>Não retidos</>,
    descarte: <>Não se aplica (cabe à empresa arquivar o que baixar)</>,
    base: <>Prestação de contas da controladora</>,
  },
  {
    tipo: (
      <>
        <strong>
          Registro de emissão de relatório de verificação à fiscalização
        </strong>{" "}
        (Termo, cláusula 8) — código público de verificação, período coberto,
        data da emissão, tipo e identificação do solicitante e do destinatário,
        total de casos, resumos SHA-256 e o PDF/CSV exatamente como entregues.
        Contém <strong>só metadados e indicadores</strong> (contagens, datas por
        dia, protocolos anonimizados) mais o nome e o CNPJ da empresa; nunca
        conteúdo de relatos, mensagens, anexos ou identidade de denunciante
      </>
    ),
    onde: <>Banco da plataforma</>,
    prazo: (
      <>
        <strong>
          5 (cinco) anos contados da emissão, mesmo após o encerramento do
          contrato
        </strong>
      </>
    ),
    descarte: (
      <>
        Eliminação executada pela CONTRATADA, mediante procedimento documentado,
        ao fim do prazo. A revogação de uma emissão não apaga o registro:
        marca-o como revogado, com o motivo, e a página pública de verificação
        passa a informar a revogação
      </>
    ),
    base: (
      <>
        Evidência do que a operadora entregou à fiscalização ou à empresa
        (exercício regular de direitos, art. 7º, VI; conservação para
        cumprimento de obrigação legal/regulatória, art. 16, I); art. 11 da CLT
        e art. 174 do CTN; Termo 8.2; DPA A8.6
      </>
    ),
  },
  {
    tipo: (
      <>
        <strong>Cópias de segurança locais</strong> — instantâneo do banco e
        arquivo dos anexos, a cada 6 (seis) horas
      </>
    ),
    onde: (
      <>
        Disco do servidor da CONTRATADA (Brasil), em diretório de acesso
        restrito ao operador. Contêm os campos cifrados (a chave de cifra não
        acompanha a cópia); não contêm IP nem cadastro do denunciante
      </>
    ),
    prazo: (
      <>
        <strong>14 (quatorze) dias</strong>
      </>
    ),
    descarte: (
      <>
        <strong>Eliminação automática pela rotação</strong>: cópias com mais de
        14 dias são removidas a cada nova execução do backup
      </>
    ),
    base: (
      <>
        Continuidade do serviço e integridade da evidência (plano de resposta a
        incidentes; runbook de restauração)
      </>
    ),
  },
  {
    tipo: (
      <>
        <strong>Espelho externo das cópias de segurança</strong> (Backblaze B2,
        EUA)
      </>
    ),
    onde: (
      <>
        Repositório privado; as cópias são cifradas integralmente no servidor da
        CONTRATADA (conteúdo e nomes de arquivo) antes do envio — o provedor
        recebe apenas blocos opacos
      </>
    ),
    prazo: (
      <>
        Mesmos <strong>14 (quatorze) dias</strong>: o espelhamento replica a
        rotação local, e o que sai do disco sai do repositório externo na
        sincronização seguinte (até 6 horas depois)
      </>
    ),
    descarte: (
      <>
        <strong>Eliminação automática pela sincronização</strong>, que espelha
        as exclusões da rotação local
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
        <strong>Registros técnicos da aplicação</strong> (logs de execução)
      </>
    ),
    onde: (
      <>
        Servidor da CONTRATADA; não contêm dados pessoais — a aplicação não
        registra IP, user-agent, e-mail, protocolo, senha ou token
      </>
    ),
    prazo: (
      <>
        Vida útil operacional curta: substituídos a cada nova versão publicada
        do serviço e limitados por rotação
      </>
    ),
    descarte: (
      <>
        Rotação/substituição na atualização do serviço; em incidente, cópia
        preservada como evidência e descartada em até{" "}
        <strong>
          30 (trinta) dias após o encerramento do registro perante a ANPD ou o
          comitê de crise
        </strong>
        , permanecendo o <strong>relatório consolidado</strong> do incidente na
        trilha de governança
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
    onde: <>Proxy reverso da CONTRATADA; Cloudflare (proxy/TLS)</>,
    prazo: (
      <>
        Log de acesso do proxy: desativado (Política de Privacidade §2).
        Cloudflare: dados técnicos transitórios, com retenção própria do
        provedor, não exportados nem armazenados pela CONTRATADA
      </>
    ),
    descarte: (
      <>Não gerados (proxy) / não controlados pela CONTRATADA (Cloudflare)</>
    ),
    base: <>Minimização</>,
  },
  {
    tipo: (
      <>
        <strong>Registro das cópias de segurança</strong> (horários, tamanhos,
        resultado do espelhamento)
      </>
    ),
    onde: <>Servidor da CONTRATADA, junto das cópias</>,
    prazo: <>Registro operacional, sem dados pessoais</>,
    descarte: <>Rotação periódica pela CONTRATADA</>,
    base: <>Operação</>,
  },
  {
    tipo: (
      <>
        <strong>E-mails transacionais</strong> — verificação de cadastro,
        boas-vindas, convites e liberação de acesso, redefinição de senha, aviso
        interno de cadastro novo (nome da empresa, CNPJ, nome e e-mail do
        responsável, faixa de colaboradores)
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
        do provedor
      </>
    ),
    descarte: (
      <>No provedor, conforme a política dele; nada a eliminar localmente</>
    ),
    base: <>Execução do contrato / comunicações operacionais; DPA A4.1-c</>,
  },
  {
    tipo: (
      <>
        <strong>Dados após o encerramento do contrato</strong>
      </>
    ),
    onde: <>Banco, disco de anexos e cópias de segurança</>,
    prazo: (
      <>
        Prazo de exportação de <strong>30 (trinta) dias corridos</strong>{" "}
        contados do encerramento (Termo 9.3); depois, eliminação em até 30
        (trinta) dias; cópias de segurança são eliminadas pela rotação em até{" "}
        <strong>14 (quatorze) dias</strong> adicionais
      </>
    ),
    descarte: (
      <>Ver seção 5 (procedimento documentado, com termo de recebimento)</>
    ),
    base: <>Termo 9.3; DPA A8.3/A8.4</>,
  },
  {
    tipo: (
      <>
        <strong>Dados do período de avaliação não convertido</strong>
      </>
    ),
    onde: <>Banco, disco de anexos e cópias de segurança</>,
    prazo: (
      <>
        Após o término dos 30 (trinta) dias de avaliação sem contratação, o
        painel é bloqueado; decorridos{" "}
        <strong>90 (noventa) dias sem contratação</strong>, a conta e os dados
        são eliminados (prazo validado no parecer jurídico de 17/08/2026)
      </>
    ),
    descarte: (
      <>
        Eliminação executada pela CONTRATADA, mediante procedimento documentado;
        a qualquer tempo antes disso, a pedido da empresa (e-mail de contato ou
        encarregado), em até 30 (trinta) dias
      </>
    ),
    base: <>Procedimentos preliminares/execução do contrato (art. 7º, V)</>,
  },
];

const cellStyle = { verticalAlign: "top" as const, fontSize: "0.88rem" };

// Corpo da política — seções 1 a 8, cada uma no seu card.
export function TextoRetencao() {
  return (
    <>
      <div className="card">
        <h2>1. Alcance e princípios</h2>
        <p>
          Esta política descreve, para cada tipo de dado tratado pela plataforma{" "}
          {BRAND.name} (operada por {BRAND.legalName}, a CONTRATADA), onde ele
          fica, por quanto tempo é mantido, como é eliminado e com que
          fundamento. Aplica-se aos dados das denúncias (dos quais a empresa
          contratante é controladora e a CONTRATADA, operadora) e aos dados de
          cadastro das empresas e dos usuários do painel (dos quais a CONTRATADA
          é controladora).
        </p>
        <p>Princípios que orientam os prazos:</p>
        <ul>
          <li>
            <strong>Minimização</strong> — o dado mais protegido é o que não
            existe: a plataforma não coleta IP, user-agent, geolocalização nem
            cadastro do denunciante, então não há o que reter nem descartar
            nessa categoria.
          </li>
          <li>
            <strong>Retenção pela finalidade</strong> — os dados do canal
            existem para a apuração pela empresa e ficam disponíveis enquanto o
            contrato durar; anexos, por serem volumosos e não constituírem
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
            mecanismo nomeado (automático ou executado pela CONTRATADA), um
            prazo e um responsável.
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
            expurgo de anexos vencidos (12 meses após o envio) — rotina que roda
            continuamente durante a operação normal do serviço;
          </li>
          <li>
            rotação das cópias de segurança locais (14 dias) — a cada execução
            do backup, de 6 em 6 horas;
          </li>
          <li>
            rotação do espelho externo — a sincronização replica no repositório
            externo as exclusões da rotação local;
          </li>
          <li>
            invalidação de sessões (8 h / 24 h), cadastros pendentes (24 h) e
            tokens de senha (1 h) no vencimento.
          </li>
        </ul>
        <p>
          <strong>
            Executado pela CONTRATADA, mediante procedimento documentado:
          </strong>
        </p>
        <ul>
          <li>
            eliminação dos dados de uma empresa após o encerramento do contrato
            (seção 5) e das contas de avaliação não convertidas (90 dias após o
            término da avaliação);
          </li>
          <li>
            eliminação de dados a pedido de titular ou da empresa controladora,
            quando cabível (caso específico, identificação opcional): a
            solicitação chega ao encarregado (
            <a href={`mailto:${BRAND.privacyEmail}`}>{BRAND.privacyEmail}</a>
            ), é registrada e executada em até 30 (trinta) dias, com registro do
            atendimento;
          </li>
          <li>
            remoção periódica dos registros já vencidos de sessões, cadastros
            pendentes e tokens de senha;
          </li>
          <li>
            descarte de registros técnicos e evidências copiados durante um
            incidente, em até 30 (trinta) dias após o encerramento do registro
            perante a ANPD ou o comitê de crise; o{" "}
            <strong>relatório consolidado</strong> do incidente permanece na
            trilha de governança.
          </li>
        </ul>
        <p>
          <strong>Executado pela empresa contratante, no painel:</strong>
        </p>
        <ul>
          <li>exclusão de usuários do painel (imediata);</li>
          <li>
            download de anexos e do relatório/CSV antes dos prazos de expurgo —
            a plataforma não é repositório de provas.
          </li>
        </ul>
        <p>
          Os procedimentos da CONTRATADA são executados pelo responsável técnico
          pela operação, com acesso ao servidor exclusivamente por rede privada;
          toda intervenção direta nos dados é precedida de cópia de segurança e
          registrada.
        </p>
      </div>

      <div className="card">
        <h2>4. Cópias de segurança e cópias residuais</h2>
        <p>
          Um dado eliminado do banco ou do disco de anexos ainda pode existir
          dentro de uma cópia de segurança por até 14 (quatorze) dias (local e
          espelho externo). Isso vale inclusive para os anexos expurgados
          automaticamente aos 12 meses e para os dados apagados a pedido. As
          cópias são cifradas (campos sensíveis pela aplicação; o arquivo
          inteiro, no espelho externo, antes do envio) e só são restauradas nos
          casos previstos no runbook de restauração — nunca para
          &quot;recuperar&quot; um dado que foi eliminado de propósito.
          Restaurar uma cópia depois de uma eliminação a pedido exige repetir a
          eliminação sobre a cópia restaurada.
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
            <strong>Carência de 7 (sete) dias</strong>: o painel continua
            acessível, e a empresa pode baixar anexos e o relatório/CSV. Depois
            disso o painel é bloqueado; o canal público do denunciante nunca é
            bloqueado.
          </li>
          <li>
            <strong>Prazo de exportação de 30 (trinta) dias corridos</strong>{" "}
            (Termo 9.3): a CONTRATADA entrega, mediante{" "}
            <strong>termo de recebimento</strong>, cópia de segurança cifrada
            dos dados do canal (banco e anexos vigentes) — DPA A8.4. A
            solicitação é feita pelo e-mail de contato (
            <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a>
            ).
          </li>
          <li>
            <strong>Eliminação definitiva</strong> — formalizado o recebimento,
            ou transcorridos os 30 dias sem manifestação: a CONTRATADA elimina,
            mediante procedimento documentado e em até 30 (trinta) dias,
            relatos, mensagens, notas, anexos, usuários, trilha de auditoria e
            cadastro da empresa. Ressalvados, na forma da seção 2: o registro do
            aceite do Termo e a trilha de auditoria contratual (5 anos do
            encerramento), os dados de faturamento e as NFS-e (5 anos da
            emissão) e o registro de emissão de relatórios de verificação à
            fiscalização (5 anos da emissão).
          </li>
          <li>
            <strong>Rotação das cópias de segurança</strong> — até 14 (quatorze)
            dias depois da eliminação, as cópias que ainda continham os dados
            são removidas pela rotação (local e espelho externo).
          </li>
        </ol>
      </div>

      <div className="card">
        <h2>6. Direitos dos titulares</h2>
        <p>
          Denunciantes anônimos exercem seus direitos sobre o próprio caso, com
          protocolo e senha, no acompanhamento — inclusive complementar ou
          corrigir o relato — sem identificação. Denunciantes que optaram por se
          identificar, usuários do painel e contratantes podem pedir eliminação
          ao encarregado (
          <a href={`mailto:${BRAND.privacyEmail}`}>{BRAND.privacyEmail}</a>
          ); o pedido é atendido no prazo da LGPD, observadas as obrigações
          legais de guarda da controladora e as ressalvas da seção 4.
        </p>
      </div>

      <div className="card">
        <h2>7. Relação com os demais documentos</h2>
        <ul>
          <li>
            <Link href="/termos">Termo de Adesão {CURRENT_TERMS_VERSION}</Link>{" "}
            — cláusula 3.3 (retenção de anexos por 12 meses e dever da
            contratante de baixar as provas) e cláusula 9.3 (30 dias de
            exportação e eliminação): esta política detalha como esses prazos
            são cumpridos.
          </li>
          <li>
            <Link href="/dpa">DPA (Anexo I)</Link> — A8.1 a A8.6 (retenção e
            eliminação, termo de recebimento): esta política é o detalhamento
            por tipo de dado; A4.1 (suboperadores) e A9 (transferência
            internacional) explicam onde ficam as cópias de segurança e os
            e-mails.
          </li>
          <li>
            <Link href="/privacidade">Política de Privacidade</Link> — seção 6
            (armazenamento e retenção) resume esta política; seções 2 e 8
            detalham o que não é coletado e o que sai do Brasil.
          </li>
        </ul>
        <p>
          Em caso de divergência entre este documento e os demais quanto a
          prazos e mecanismos de retenção, prevalece esta política; os
          documentos contratuais são ajustados junto.
        </p>
      </div>

      <div className="card">
        <h2>8. Alterações</h2>
        <p>
          Mudanças nesta política atualizam a data no topo desta página. Se um
          mecanismo de descarte mudar no serviço (por exemplo, o prazo de
          expurgo dos anexos ou a rotação das cópias de segurança), esta
          política muda junto — e o Termo 3.3, o DPA A8 e a Privacidade §6 são
          conferidos.
        </p>
        <RodapeVersao>
          Versão de 17 de agosto de 2026. Leia também o{" "}
          <Link href="/termos">Termo de Adesão {CURRENT_TERMS_VERSION}</Link>, o{" "}
          <Link href="/dpa">DPA</Link> e a{" "}
          <Link href="/privacidade">Política de Privacidade</Link>.
        </RodapeVersao>
      </div>
    </>
  );
}
