# Política de Retenção e Descarte de Dados — FarolSeguro

**Versão de 16 de agosto de 2026.** Documento canônico; a página pública
`/retencao` (`src/app/retencao/page.tsx`) é a transcrição deste texto — ao
alterar um, altere o outro.

> Exigência do parecer jurídico de 16/08/2026
> (`docs/revisao-juridica/parecer-2026-08-16.md`, seção 4): a Política de
> Retenção e Descarte passa a ser documento próprio. Até então o conteúdo
> estava espalhado na seção 6 da Política de Privacidade, na cláusula 3.3 do
> Termo de Adesão v9 e no A8 do DPA. Cada linha abaixo espelha o que o código
> ou a operação realmente fazem; o que ainda não existe está marcado
> **[PENDENTE DE PRODUTO]** e o que não pôde ser confirmado, **[CONFIRMAR]**.

## 1. Alcance e princípios

Esta política descreve, para cada tipo de dado tratado pela plataforma
FarolSeguro (operada por Digital Logic Desenvolvimento de Software Ltda., a
CONTRATADA), onde ele fica, por quanto tempo é mantido, como é eliminado e
com que fundamento. Aplica-se aos dados das denúncias (dos quais a empresa
contratante é controladora e a CONTRATADA, operadora) e aos dados de cadastro
das empresas e dos usuários do painel (dos quais a CONTRATADA é controladora).

Princípios que orientam os prazos:

- **Minimização** — o dado mais protegido é o que não existe: a plataforma
  não coleta IP, user-agent, geolocalização nem cadastro do denunciante, então
  não há o que reter nem descartar nessa categoria.
- **Retenção pela finalidade** — os dados do canal existem para a apuração
  pela empresa e ficam disponíveis enquanto o contrato durar; anexos, por
  serem volumosos e não constituírem repositório de provas, têm prazo
  próprio e curto.
- **Cifra em repouso** — relato, mensagens, notas internas, identificação
  opcional e anexos são armazenados criptografados (AES-256-GCM); a eliminação
  definitiva de qualquer cópia depende de apagar o dado ou de tornar a chave
  inacessível.
- **Descarte verificável** — cada tipo de dado tem um mecanismo nomeado
  (automático ou manual) e um responsável.

## 2. Tabela de retenção por tipo de dado

| Tipo de dado | Onde fica | Por quanto tempo | Como é eliminado | Base / justificativa |
|---|---|---|---|---|
| **Relato** — descrição, local, testemunhas, indicação de evidências, data aproximada, relação declarada com a empresa, categoria, status, prioridade, protocolo | Banco de dados da plataforma (SQLite) no servidor da CONTRATADA, datacenter no Brasil (São Paulo). Campos de texto livre em colunas cifradas (AES-256-GCM); categoria, status, datas e protocolo em claro | Enquanto o contrato com a empresa vigorar e, depois, pelo prazo de exportação de 30 dias corridos (Termo 3.3/9.3) | **Manual**, pela CONTRATADA, após o prazo de exportação: não existe rotina automática de purga de relatos nem exclusão de relato pelo painel. Eliminação anterior a pedido da empresa controladora (procedimento manual, via encarregado) | Cumprimento de obrigação legal da controladora (Lei 14.457/2022, NR-1); término do tratamento ao fim da finalidade (LGPD arts. 15 e 16); DPA A8.1/A8.3 |
| **Mensagens do caso** (denunciante ↔ empresa) e **notas internas** dos gestores | Mesmo banco; corpo das mensagens e notas cifrado, vinculado ao caso | Mesmo prazo do relato | Junto do relato (a exclusão do caso apaga mensagens e notas em cascata) | Idem relato |
| **Identificação opcional do denunciante** (só existe se ele decidiu se identificar) e **senha de acompanhamento** | Mesmo banco; identificação cifrada; senha apenas como hash argon2 (irrecuperável) | Mesmo prazo do relato | Junto do relato; a pedido do titular que se identificou, mediante contato com o encarregado (procedimento manual, sem prazo automático) | Consentimento (LGPD art. 7º, I) e eliminação a pedido (art. 18, VI); a senha é credencial do próprio caso |
| **Dados da triagem de conflito de interesse** (lista de gestores impedidos e histórico explicativo, este cifrado; resultado do refino por IA local, quando ativo) | Mesmo banco. A IA roda em rede interna isolada, sem persistir relatos fora do banco (o volume do serviço guarda só o modelo) | Mesmo prazo do relato | Junto do relato | Segurança do procedimento de apuração; legítimo interesse (art. 7º, IX) |
| **Anexos de denúncias** (JPG, PNG ou PDF; até 5 arquivos de 5 MB, 15 MB por relato) e seu registro (nome sanitizado, tipo, tamanho, data de envio e de expiração) | Arquivo cifrado em disco no servidor (`data/anexos/<caso>/<id>.bin`) + registro no banco | **365 dias contados do envio** (`RETENTION_DAYS` em `src/lib/attachments.ts`), prazo informado ao denunciante na tela de envio e exibido, por anexo, no painel | **Automático**: a rotina de expurgo apaga arquivo e registro vencidos; ela roda de forma oportunista ao registrar um novo relato no canal e ao abrir o painel (Dashboard) — não há agendador dedicado, então o descarte pode ocorrer horas ou dias depois do vencimento, no primeiro desses eventos. Se o contrato terminar antes, os anexos vão junto do relato (manual). Cópias em backup só desaparecem com a rotação (seção 4) | Necessidade e adequação (LGPD art. 6º, III); Termo 3.3; DPA A8.2 |
| **Cadastro da empresa contratante** — razão social, CNPJ, e-mail e telefone de faturamento, faixa de colaboradores, porte/capital/situação cadastral obtidos da Receita, plano, ciclo, status da conta, personalização (cor e logo), **registro do aceite do Termo** (data e versão) | Banco da plataforma | Enquanto a conta existir (vigência + prazo de exportação). Registro do aceite, dados de faturamento e histórico de cobrança podem ser conservados após o encerramento pelo tempo necessário à defesa em eventual litígio e ao cumprimento de obrigações fiscais — **[CONFIRMAR]** prazo com o advogado | **Manual**, pela CONTRATADA, no encerramento (seção 5); não há exclusão de empresa pelo painel nem pelo backoffice | Execução do contrato (art. 7º, V); obrigação legal/regulatória (art. 7º, II); exercício regular de direitos (art. 7º, VI) |
| **Dados comerciais de cobrança** — cliente, assinatura e pagamentos no gateway Asaas; na plataforma ficam só os identificadores e a trilha de eventos do webhook (id do pagamento, evento, empresa, data) | Gateway Asaas (só dados comerciais da contratante; nunca conteúdo de denúncias) e banco da plataforma | Enquanto houver assinatura; registros de pagamento pelos prazos fiscais e contábeis aplicáveis | Identificadores locais: manual, com os dados da empresa. No gateway: conforme a política de retenção do Asaas — **[CONFIRMAR]** | Execução do contrato; obrigação fiscal |
| **Usuários do painel** — nome, e-mail corporativo, papel, setor, hash argon2 da senha, marca de conclusão do tour | Banco da plataforma | Enquanto o vínculo com a empresa existir e até o fim do contrato | **Imediata pelo painel**: um administrador da empresa pode excluir usuários (sessões e tokens de senha caem em cascata). O nome do autor permanece na trilha de auditoria e como autor de mensagens/notas já enviadas. No encerramento, manual com o restante | Execução do contrato (art. 7º, V); rastreabilidade (trilha de auditoria) |
| **Registros transitórios de cadastro e de senha** — cadastro pendente de confirmação de e-mail (dados do formulário) e tokens de redefinição de senha | Banco da plataforma | Cadastro pendente: **24 h** de validade; token de senha: **1 h**, uso único | Perdem a validade automaticamente pelo prazo; registros anteriores do mesmo e-mail são apagados a cada novo pedido; tokens caem com a exclusão do usuário. **[PENDENTE DE PRODUTO]** expurgo periódico dos registros já vencidos ou consumidos (hoje ficam no banco, inertes) | Procedimentos preliminares ao contrato (art. 7º, V); segurança |
| **Sessões e cookies** — cookie `cd_session` do painel (httpOnly, sameSite, secure) com registro no servidor (hash do token); cookie `cd_backoffice` da área interna da CONTRATADA (sem registro no servidor). Nenhum outro cookie: sem analytics nem rastreadores; o widget anti-bot (Cloudflare Turnstile), quando ativo nos formulários de relato e cadastro, é executado pela Cloudflare e a plataforma não guarda o token de validação | Navegador do usuário; banco da plataforma (só a sessão do painel) | Painel: **8 horas** ou até sair; backoffice: **24 horas** | Ao sair, cookie e registro são apagados; na troca de senha, as sessões dos outros dispositivos são derrubadas; em incidente, revogação em massa (plano de resposta, §4). Sessões vencidas deixam de valer no ato. **[PENDENTE DE PRODUTO]** expurgo periódico dos registros de sessão já vencidos | Execução do contrato; segurança |
| **Trilha de auditoria** — ação, tipo e nome do autor, data/hora, detalhe e caso relacionado (nunca o conteúdo do relato) | Banco da plataforma | Enquanto a conta existir (vigência + prazo de exportação); sobrevive à exclusão de usuários e ao expurgo de anexos; não é editável pelo painel | **Manual**, com os dados da empresa, no encerramento | Registro das operações de tratamento (LGPD art. 37); evidência de diligência da controladora; DPA A3.5 |
| **Relatório de conformidade e exportação CSV** (só metadados: protocolo, categoria, status, datas, contagens) | Gerados sob demanda no painel; a plataforma não guarda cópia | Não retidos | Não se aplica (cabe à empresa arquivar o que baixar) | Prestação de contas da controladora |
| **Backups locais** — snapshot do banco (`.db.gz`) e arquivo dos anexos (`.tar.gz`), a cada 6 horas | Disco do servidor da CONTRATADA (Brasil), fora do checkout da aplicação, diretório e arquivos legíveis só pelo dono do processo. Contêm os campos cifrados (a chave não vai no backup); não contêm IP nem cadastro do denunciante | **14 dias** (`RETENTION_DAYS=14` em `scripts/backup-farolseguro.sh`) | **Automático**: rotação a cada execução do script — cópias com mais de 14 dias são removidas | Continuidade do serviço e integridade da evidência (plano de incidentes §7; runbook de restauração) |
| **Espelho externo dos backups** (Backblaze B2, EUA) | Bucket privado; as cópias são cifradas integralmente no servidor (`rclone crypt`: conteúdo e nomes de arquivo) antes do envio — o provedor recebe blocos opacos | Mesmos **14 dias**: o `rclone sync` replica a rotação local, e o que sai do disco sai do bucket na execução seguinte (até 6 h depois) | **Automático**, pelo sync. **[CONFIRMAR]** se o bucket mantém versões antigas dos arquivos (lifecycle do B2): nesse caso a exclusão do sync oculta a cópia, mas não a destrói até a regra de ciclo de vida agir | Continuidade (cópia geográfica); transferência internacional com salvaguarda de cifra (LGPD arts. 33 e ss.); DPA A4.1-d e A9 |
| **Logs da aplicação** (saída do container) | Host do servidor (driver de logs do Docker); sem dados pessoais — a aplicação não registra IP, user-agent, e-mail, protocolo, senha ou token (auditoria de 16/08/2026) | Até o container ser recriado no deploy seguinte; **[CONFIRMAR]** rotação por tamanho (`max-size`/`max-file`) — não configurada na auditoria (achado B12) | Recriação do container / rotação do Docker; em incidente, cópia preservada como evidência (plano de resposta §4) — **[CONFIRMAR]** prazo de descarte dessas cópias após o fechamento do incidente | Segurança e operação (art. 7º, IX) |
| **Logs de acesso do servidor web e da camada de rede** | Proxy reverso na VPS; Cloudflare (proxy/TLS) | Log de acesso do proxy: desativado (Política de Privacidade §2; configuração em `docs/anonimato.md`) — **[CONFIRMAR]** estado atual no proxy. Cloudflare: dados técnicos transitórios com retenção própria do provedor, sem Logpush | Não gerados (proxy) / não controlados pela CONTRATADA (Cloudflare) | Minimização; docs/anonimato.md §3 |
| **Log do backup** (`backup.log`: horários, tamanhos, resultado do espelhamento) | Disco do servidor, mesmo diretório dos backups | Indeterminado (arquivo de anexação contínua, sem dados pessoais) — **[CONFIRMAR]** rotação | Manual | Operação |
| **E-mails transacionais** — verificação de cadastro, boas-vindas, convites e liberação de acesso, redefinição de senha, alerta interno de cadastro novo (nome da empresa, CNPJ, nome e e-mail do responsável, faixa de colaboradores) | Enviados pela Brevo (processamento na União Europeia). Trafegam nome, e-mail, nome da empresa e links com token; **nunca** conteúdo de denúncias. A plataforma não guarda cópia dos e-mails enviados | Registro de envio conforme a política de retenção de logs transacionais da Brevo — **[CONFIRMAR]** prazo | No provedor, conforme a política dele; nada a eliminar localmente | Execução do contrato / comunicações operacionais; DPA A4.1-c |
| **Dados após o encerramento do contrato** | Banco, disco de anexos e backups | Prazo de exportação de **30 dias corridos** contados do encerramento (Termo 9.3); depois, eliminação; cópias em backup persistem por até **14 dias** adicionais até a rotação | Ver seção 5 (procedimento manual, com termo de recebimento) | Termo 9.3; DPA A8.3/A8.4 |
| **Dados do trial não convertido** | Banco, disco de anexos e backups | Trial de 30 dias; vencido, o painel é bloqueado, mas o canal público continua no ar e a conta segue existindo — **[PENDENTE DE PRODUTO]** rotina e prazo de eliminação de trials não convertidos; **[CONFIRMAR]** prazo a adotar | Hoje: **manual**, a pedido da empresa (e-mail de contato ou encarregado). Nada é apagado automaticamente | Procedimentos preliminares/execução do contrato (art. 7º, V) |

## 3. Como o descarte acontece

**Automático (sem intervenção humana):**

- expurgo de anexos vencidos (365 dias) — executado pela aplicação de forma
  oportunista, ao registrar um novo relato ou ao abrir o painel;
- rotação de backups locais (14 dias) — a cada execução do script de backup,
  de 6 em 6 horas;
- rotação do espelho externo — o `rclone sync` do mesmo script apaga no B2 o
  que a rotação local apagou;
- expiração de sessões (8 h / 24 h), cadastros pendentes (24 h) e tokens de
  senha (1 h) — o registro perde a validade no prazo, ainda que a linha fique
  no banco até o expurgo previsto em [PENDENTE DE PRODUTO].

**Manual (executado pela CONTRATADA):**

- eliminação dos dados de uma empresa após o encerramento do contrato
  (seção 5) e de trials não convertidos, mediante pedido;
- eliminação de dados a pedido de titular ou da empresa controladora, quando
  cabível (relato específico, identificação opcional): a solicitação chega ao
  encarregado (`lgpd@`), é registrada e executada diretamente no banco e no
  disco de anexos, com registro na trilha interna do atendimento;
- descarte de logs e evidências copiados durante um incidente (plano de
  resposta a incidentes, §4) — o plano ainda não fixa quando: **[CONFIRMAR]**.

**Manual (executado pela empresa contratante, no painel):**

- exclusão de usuários do painel (imediata);
- download de anexos e do relatório/CSV antes dos prazos de expurgo — a
  plataforma não é repositório de provas.

Quem executa os procedimentos manuais da CONTRATADA é o responsável técnico
pela operação (hoje, o próprio dono da plataforma), com acesso ao servidor por
rede privada; toda intervenção direta no banco é precedida de backup, conforme
`docs/runbook-restauracao.md`.

## 4. Backups e cópias residuais

Um dado eliminado do banco ou do disco de anexos ainda pode existir dentro de
um backup por até 14 dias (local e espelho). Isso vale inclusive para os
anexos expurgados automaticamente aos 365 dias e para os dados apagados a
pedido. Os backups são cifrados (campos sensíveis pela aplicação; o arquivo
inteiro, no espelho externo, pelo `rclone crypt`) e só são restaurados nos
casos previstos no runbook — nunca para "recuperar" um dado que foi eliminado
de propósito. Restaurar um backup depois de uma eliminação a pedido exige
repetir a eliminação sobre a cópia restaurada.

## 5. Encerramento do contrato — linha do tempo

1. **Fim da vigência** (cancelamento ao fim do ciclo, Termo 9.2, ou rescisão).
2. **Carência de 7 dias** (`GRACE_DAYS`): o painel continua acessível, e a
   empresa pode baixar anexos e o relatório/CSV. Depois disso o painel é
   bloqueado; o canal público do denunciante nunca é bloqueado.
3. **Prazo de exportação de 30 dias corridos** (Termo 9.3): a CONTRATADA
   entrega, mediante **termo de recebimento**, cópia de segurança cifrada dos
   dados do canal (banco e anexos vigentes) — DPA A8.4. Procedimento manual,
   por solicitação ao e-mail de contato. **[CONFIRMAR]** formato de entrega e
   forma de decifração pela contratante; **[CONFIRMAR]** se o acesso ao painel
   deve ser mantido pelos 30 dias (hoje o bloqueio ocorre aos 7).
4. **Eliminação definitiva** — formalizado o recebimento, ou transcorridos os
   30 dias sem manifestação: a CONTRATADA apaga, manualmente, relatos,
   mensagens, notas, anexos, usuários, trilha de auditoria e cadastro da
   empresa (ressalvados registro do aceite e dados de faturamento, seção 2).
   Não há rotina automática. **[CONFIRMAR]** prazo máximo para a execução
   manual após o dia 30.
5. **Rotação dos backups** — até 14 dias depois da eliminação, as cópias que
   ainda continham os dados são removidas pela rotação (local e B2).

## 6. Direitos dos titulares

Denunciantes anônimos exercem seus direitos sobre o próprio caso, com
protocolo e senha, no acompanhamento — inclusive complementar ou corrigir o
relato — sem identificação. Denunciantes que optaram por se identificar,
usuários do painel e contratantes podem pedir eliminação ao encarregado
(`lgpd@farolseguro.com.br`); o pedido é atendido no prazo da LGPD, observadas
as obrigações legais de guarda da controladora e as ressalvas da seção 4.

## 7. Relação com os demais documentos

- **Termo de Adesão v9** — cláusula 3.3 (retenção de anexos por 12 meses e
  dever da contratante de baixar as provas) e cláusula 9.3 (30 dias de
  exportação e eliminação): esta política detalha como esses prazos são
  cumpridos.
- **DPA (Anexo I)** — A8.1 a A8.4 (retenção e eliminação, termo de
  recebimento): esta política é o detalhamento por tipo de dado; A4.1
  (suboperadores) e A9 (transferência internacional) explicam onde ficam os
  backups e os e-mails.
- **Política de Privacidade** — seção 6 (armazenamento e retenção) resume esta
  política; seções 2 e 8 detalham o que não é coletado e o que sai do Brasil.
- **docs/anonimato.md** §3, **docs/plano-resposta-incidentes.md** e
  **docs/runbook-restauracao.md** — lastro técnico dos itens de logs, backups
  e restauração.

Em caso de divergência, prevalecem os prazos e mecanismos descritos aqui,
porque refletem o comportamento efetivo do sistema; os documentos contratuais
devem ser ajustados junto.

## 8. Itens em aberto nesta versão

- **[PENDENTE DE PRODUTO]** rotina e prazo de eliminação de trials não
  convertidos (hoje a conta e o canal continuam existindo indefinidamente).
- **[PENDENTE DE PRODUTO]** expurgo periódico de registros já vencidos:
  sessões, cadastros pendentes e tokens de senha (inertes, mas permanecem no
  banco).
- **[CONFIRMAR]** prazo de conservação, após o encerramento, do registro do
  aceite do Termo e dos dados de faturamento.
- **[CONFIRMAR]** política de retenção do Asaas (dados comerciais) e da Brevo
  (logs de e-mail transacional).
- **[CONFIRMAR]** versionamento/lifecycle do bucket B2 (se versões antigas
  sobrevivem ao `rclone sync`).
- **[CONFIRMAR]** rotação dos logs do container (B12) e do `backup.log`;
  estado atual do log de acesso no proxy reverso; prazo de descarte das
  evidências copiadas em incidentes.
- **[CONFIRMAR]** formato de entrega da cópia cifrada no encerramento, se o
  painel deve seguir acessível pelos 30 dias de exportação e prazo máximo
  para a eliminação manual após o dia 30.

## 9. Alterações

Mudanças nesta política atualizam a data no topo e a página `/retencao`. Se
um mecanismo de descarte mudar no código (por exemplo, `RETENTION_DAYS` em
`src/lib/attachments.ts` ou `RETENTION_DAYS` em
`scripts/backup-farolseguro.sh`), esta política precisa mudar junto — e o
Termo 3.3, o DPA A8 e a Privacidade §6 devem ser conferidos.
