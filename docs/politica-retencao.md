# Política de Retenção e Descarte de Dados — FarolSeguro

**Versão de 17 de agosto de 2026.** Documento canônico; a página pública
`/retencao` (`src/app/retencao/page.tsx`) é a transcrição das seções 1 a 8
deste texto — ao alterar um, altere o outro. O **Anexo interno** ao final
(pendências, prazos assumidos e divergências) **não é publicado**.

> Exigência do parecer jurídico de 16/08/2026
> (`docs/revisao-juridica/parecer-2026-08-16.md`, seção 4): a Política de
> Retenção e Descarte passa a ser documento próprio. Até então o conteúdo
> estava espalhado na seção 6 da Política de Privacidade, na cláusula 3.3 do
> Termo de Adesão e no A8 do DPA.
>
> **Prazos fixados pelo parecer de 17/08/2026**
> (`docs/revisao-juridica/parecer-2-2026-08-17.md`, §3.3 e seção 4): as
> fórmulas genéricas ("pelo tempo necessário", "prazos fiscais e contábeis
> aplicáveis") deram lugar a prazos certos — 5 anos para o registro do aceite
> e a trilha contratual (art. 206, §5º, I do Código Civil), 5 anos para
> faturamento e NFS-e (art. 174 do CTN), 90 dias para o trial não convertido,
> 30 dias para as evidências de incidente após o encerramento do registro
> perante a ANPD/comitê e 5 anos para o registro de emissão de relatórios à
> fiscalização.

---

## Texto público (seções 1 a 8 — idêntico à página /retencao)

Versão de 17 de agosto de 2026 · detalha as cláusulas 3.3 e 9.3 do Termo de
Adesão, o A8 do DPA e a seção 6 da Política de Privacidade.

### 1. Alcance e princípios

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
  serem volumosos e não constituírem repositório de provas, têm prazo próprio
  e curto.
- **Cifra em repouso** — relato, mensagens, notas internas, identificação
  opcional e anexos são armazenados criptografados (AES-256-GCM); a eliminação
  definitiva de qualquer cópia depende de apagar o dado ou de tornar a chave
  inacessível.
- **Descarte verificável** — cada tipo de dado tem um mecanismo nomeado
  (automático ou executado pela CONTRATADA), um prazo e um responsável.

### 2. Tabela de retenção por tipo de dado

| Tipo de dado | Onde fica | Por quanto tempo | Como é eliminado | Base / justificativa |
|---|---|---|---|---|
| **Relato** — descrição, local, testemunhas, indicação de evidências, data aproximada, relação declarada com a empresa, categoria, status, prioridade, protocolo | Banco de dados da plataforma, em servidor da CONTRATADA localizado no Brasil (região de São Paulo). Os campos de texto livre são armazenados cifrados (AES-256-GCM); categoria, status, datas e protocolo em claro | Enquanto o contrato com a empresa vigorar e, depois, pelo prazo de exportação de 30 (trinta) dias corridos (Termo 9.3) | Eliminação executada pela CONTRATADA, mediante procedimento documentado, em até 30 (trinta) dias após o término do prazo de exportação. Eliminação antecipada de um caso específico a pedido da empresa controladora, pelo encarregado, em até 30 (trinta) dias | Cumprimento de obrigação legal da controladora (Lei 14.457/2022, NR-1); término do tratamento ao fim da finalidade (LGPD arts. 15 e 16); DPA A8.1/A8.3 |
| **Mensagens do caso** (denunciante ↔ empresa) e **notas internas** dos gestores | Mesmo banco; corpo das mensagens e notas cifrado, vinculado ao caso | Mesmo prazo do relato | Junto do relato (a eliminação do caso abrange mensagens e notas) | Idem relato |
| **Identificação opcional do denunciante** (só existe se ele decidiu se identificar) e **senha de acompanhamento** | Mesmo banco; identificação cifrada; senha apenas como hash argon2 (irrecuperável) | Mesmo prazo do relato | Junto do relato; a pedido do titular que se identificou, mediante contato com o encarregado, em até 30 (trinta) dias | Consentimento (LGPD art. 7º, I) e eliminação a pedido (art. 18, VI); a senha é credencial do próprio caso |
| **Dados da triagem de conflito de interesse** (lista de gestores impedidos e histórico explicativo, este cifrado; resultado do refino por IA local, quando ativo) | Mesmo banco. A IA executa em rede interna isolada da CONTRATADA e não mantém base própria de relatos | Mesmo prazo do relato | Junto do relato | Segurança do procedimento de apuração; legítimo interesse (art. 7º, IX) |
| **Anexos de denúncias** (JPG, PNG ou PDF; até 5 arquivos de 5 MB, 15 MB por relato) e seu registro (nome, tipo, tamanho, data de envio e de expiração) | Arquivo cifrado em disco no servidor da CONTRATADA (Brasil) + registro no banco | **12 (doze) meses contados do envio**, prazo informado ao denunciante na tela de envio e exibido, por anexo, no painel da empresa | **Eliminação automática** 12 meses após o envio: a rotina de expurgo apaga arquivo e registro vencidos e roda continuamente durante a operação normal do serviço. Se o contrato terminar antes, os anexos são eliminados junto do relato. Cópias em backup são eliminadas pela rotação em até 14 (quatorze) dias (seção 4) | Necessidade e adequação (LGPD art. 6º, III); Termo 3.3; DPA A8.2 |
| **Cadastro da empresa contratante** — razão social, CNPJ, e-mail e telefone de faturamento, faixa de colaboradores, porte/capital/situação cadastral obtidos da Receita, plano, ciclo, status da conta, personalização (cor e logo), **registro do aceite do Termo** (data e versão) | Banco da plataforma | Enquanto a conta existir (vigência + prazo de exportação). Depois do encerramento: o **registro do aceite do Termo e a trilha de auditoria contratual** por **5 (cinco) anos contados do encerramento do contrato**; os **dados de faturamento, o histórico de cobrança e as NFS-e** por **5 (cinco) anos contados da emissão**. Findos esses prazos, são eliminados | Eliminação executada pela CONTRATADA, mediante procedimento documentado, em até 30 (trinta) dias após o término do prazo de exportação (ressalvados os registros acima, eliminados ao fim dos 5 anos) | Execução do contrato (art. 7º, V); obrigação legal/regulatória (art. 7º, II); exercício regular de direitos (art. 7º, VI). Prazos: art. 206, § 5º, I do Código Civil (prescrição de pretensões contratuais) e art. 174 do CTN (prescrição tributária) |
| **Dados comerciais de cobrança** — cliente, assinatura e pagamentos no gateway de pagamento (Asaas); na plataforma ficam só os identificadores e o registro dos eventos de pagamento (id do pagamento, evento, empresa, data) | Gateway de pagamento (só dados comerciais da contratante; nunca conteúdo de denúncias) e banco da plataforma | Enquanto houver assinatura; os registros de pagamento e as NFS-e por **5 (cinco) anos contados da emissão** | Identificadores locais: junto dos dados da empresa. No gateway: conforme a política de retenção do provedor | Execução do contrato; obrigação fiscal (art. 174 do CTN) |
| **Usuários do painel** — nome, e-mail corporativo, papel, setor, hash argon2 da senha, marca de conclusão do tour de primeiro acesso | Banco da plataforma | Enquanto o vínculo com a empresa existir e até o fim do contrato | **Imediata pelo painel**: um administrador da empresa pode excluir usuários a qualquer momento (sessões e tokens de senha caem junto). O nome do autor permanece na trilha de auditoria e como autor de mensagens/notas já enviadas. No encerramento do contrato, junto dos dados da empresa | Execução do contrato (art. 7º, V); rastreabilidade (trilha de auditoria) |
| **Registros transitórios de cadastro e de senha** — cadastro pendente de confirmação de e-mail (dados do formulário) e tokens de redefinição de senha | Banco da plataforma | Cadastro pendente: **24 (vinte e quatro) horas**; token de senha: **1 (uma) hora**, uso único | Tornam-se inválidos no vencimento; registros anteriores do mesmo e-mail são substituídos a cada novo pedido; os registros vencidos ou já utilizados são removidos periodicamente pela CONTRATADA | Procedimentos preliminares ao contrato (art. 7º, V); segurança |
| **Sessões e cookies** — cookie de sessão do painel (httpOnly, essencial) com registro no servidor; cookie de sessão da área interna de administração da CONTRATADA. Nenhum outro cookie: sem analytics nem rastreadores; o widget anti-bot (Cloudflare Turnstile), quando ativo nos formulários de relato e cadastro, é executado pela Cloudflare e a plataforma não guarda o token de validação | Navegador do usuário; banco da plataforma (só a sessão do painel) | Painel: **8 (oito) horas** ou até sair; área interna da CONTRATADA: **24 (vinte e quatro) horas** | Ao sair, cookie e registro são apagados; na troca de senha, as sessões dos outros dispositivos são encerradas; em incidente, revogação em massa (plano de resposta a incidentes). Sessões vencidas tornam-se inválidas no vencimento e os registros são removidos periodicamente pela CONTRATADA | Execução do contrato; segurança |
| **Trilha de auditoria** — ação, tipo e nome do autor, data/hora, detalhe e caso relacionado (nunca o conteúdo do relato) | Banco da plataforma | Enquanto a conta existir (vigência + prazo de exportação); sobrevive à exclusão de usuários e ao expurgo de anexos; não é editável pelo painel. Os **eventos contratuais** (aceite e notificação de versão do Termo) seguem o registro do aceite: **5 (cinco) anos contados do encerramento do contrato** | Junto dos dados da empresa, no encerramento (em até 30 dias após o término do prazo de exportação), ressalvados os eventos contratuais, eliminados ao fim dos 5 anos | Registro das operações de tratamento (LGPD art. 37); evidência de diligência da controladora; DPA A3.5; art. 206, § 5º, I do Código Civil |
| **Relatório de conformidade e exportação CSV** (só metadados: protocolo, categoria, status, datas, contagens) | Gerados sob demanda no painel; a plataforma não guarda cópia | Não retidos | Não se aplica (cabe à empresa arquivar o que baixar) | Prestação de contas da controladora |
| **Registro de emissão de relatório de verificação à fiscalização** (Termo, cláusula 8) — código público de verificação, período coberto, data da emissão, tipo e identificação do solicitante e do destinatário, total de casos, resumos SHA-256 e o PDF/CSV exatamente como entregues. Contém **só metadados e indicadores** (contagens, datas por dia, protocolos anonimizados) mais o nome e o CNPJ da empresa; nunca conteúdo de relatos, mensagens, anexos ou identidade de denunciante | Banco da plataforma | **5 (cinco) anos contados da emissão, mesmo após o encerramento do contrato** | Eliminação executada pela CONTRATADA, mediante procedimento documentado, ao fim do prazo. A revogação de uma emissão não apaga o registro: marca-o como revogado, com o motivo, e a página pública de verificação passa a informar a revogação | Evidência do que a operadora entregou à fiscalização ou à empresa (exercício regular de direitos, art. 7º, VI; conservação para cumprimento de obrigação legal/regulatória, art. 16, I); art. 11 da CLT e art. 174 do CTN; Termo 8.2; DPA A8.6. Prazo chancelado no parecer jurídico de 17/08/2026 |
| **Cópias de segurança locais** — instantâneo do banco e arquivo dos anexos, a cada 6 (seis) horas | Disco do servidor da CONTRATADA (Brasil), em diretório de acesso restrito ao operador. Contêm os campos cifrados (a chave de cifra não acompanha a cópia); não contêm IP nem cadastro do denunciante | **14 (quatorze) dias** | **Eliminação automática pela rotação**: cópias com mais de 14 dias são removidas a cada nova execução do backup | Continuidade do serviço e integridade da evidência (plano de resposta a incidentes; runbook de restauração) |
| **Espelho externo das cópias de segurança** (Backblaze B2, EUA) | Repositório privado; as cópias são cifradas integralmente no servidor da CONTRATADA (conteúdo e nomes de arquivo) antes do envio — o provedor recebe apenas blocos opacos | Mesmos **14 (quatorze) dias**: o espelhamento replica a rotação local, e o que sai do disco sai do repositório externo na sincronização seguinte (até 6 horas depois) | **Eliminação automática pela sincronização**, que espelha as exclusões da rotação local | Continuidade (cópia geográfica); transferência internacional com salvaguarda de cifra (LGPD arts. 33 e ss.); DPA A4.1-d e A9 |
| **Registros técnicos da aplicação** (logs de execução) | Servidor da CONTRATADA; não contêm dados pessoais — a aplicação não registra IP, user-agent, e-mail, protocolo, senha ou token | Vida útil operacional curta: substituídos a cada nova versão publicada do serviço e limitados por rotação | Rotação/substituição na atualização do serviço; em incidente, cópia preservada como evidência e descartada em até **30 (trinta) dias após o encerramento do registro perante a ANPD ou o comitê de crise**, permanecendo o **relatório consolidado** do incidente na trilha de governança | Segurança e operação (art. 7º, IX) |
| **Logs de acesso do servidor web e da camada de rede** | Proxy reverso da CONTRATADA; Cloudflare (proxy/TLS) | Log de acesso do proxy: desativado (Política de Privacidade §2). Cloudflare: dados técnicos transitórios, com retenção própria do provedor, não exportados nem armazenados pela CONTRATADA | Não gerados (proxy) / não controlados pela CONTRATADA (Cloudflare) | Minimização |
| **Registro das cópias de segurança** (horários, tamanhos, resultado do espelhamento) | Servidor da CONTRATADA, junto das cópias | Registro operacional, sem dados pessoais | Rotação periódica pela CONTRATADA | Operação |
| **E-mails transacionais** — verificação de cadastro, boas-vindas, convites e liberação de acesso, redefinição de senha, aviso interno de cadastro novo (nome da empresa, CNPJ, nome e e-mail do responsável, faixa de colaboradores) | Enviados pela Brevo (processamento na União Europeia). Trafegam nome, e-mail, nome da empresa e links com token; **nunca** conteúdo de denúncias. A plataforma não guarda cópia dos e-mails enviados | Registro de envio conforme a política de retenção de logs transacionais do provedor | No provedor, conforme a política dele; nada a eliminar localmente | Execução do contrato / comunicações operacionais; DPA A4.1-c |
| **Dados após o encerramento do contrato** | Banco, disco de anexos e cópias de segurança | Prazo de exportação de **30 (trinta) dias corridos** contados do encerramento (Termo 9.3); depois, eliminação em até 30 (trinta) dias; cópias de segurança são eliminadas pela rotação em até **14 (quatorze) dias** adicionais | Ver seção 5 (procedimento documentado, com termo de recebimento) | Termo 9.3; DPA A8.3/A8.4 |
| **Dados do período de avaliação não convertido** | Banco, disco de anexos e cópias de segurança | Após o término dos 30 (trinta) dias de avaliação sem contratação, o painel é bloqueado; decorridos **90 (noventa) dias sem contratação**, a conta e os dados são eliminados (prazo validado no parecer jurídico de 17/08/2026) | Eliminação executada pela CONTRATADA, mediante procedimento documentado; a qualquer tempo antes disso, a pedido da empresa (e-mail de contato ou encarregado), em até 30 (trinta) dias | Procedimentos preliminares/execução do contrato (art. 7º, V) |

### 3. Como o descarte acontece

**Automático (sem intervenção humana):**

- expurgo de anexos vencidos (12 meses após o envio) — rotina que roda
  continuamente durante a operação normal do serviço;
- rotação das cópias de segurança locais (14 dias) — a cada execução do
  backup, de 6 em 6 horas;
- rotação do espelho externo — a sincronização replica no repositório externo
  as exclusões da rotação local;
- invalidação de sessões (8 h / 24 h), cadastros pendentes (24 h) e tokens de
  senha (1 h) no vencimento.

**Executado pela CONTRATADA, mediante procedimento documentado:**

- eliminação dos dados de uma empresa após o encerramento do contrato
  (seção 5) e das contas de avaliação não convertidas (90 dias após o término
  da avaliação);
- eliminação de dados a pedido de titular ou da empresa controladora, quando
  cabível (caso específico, identificação opcional): a solicitação chega ao
  encarregado (lgpd@farolseguro.com.br), é registrada e executada em até 30
  (trinta) dias, com registro do atendimento;
- remoção periódica dos registros já vencidos de sessões, cadastros pendentes
  e tokens de senha;
- descarte de registros técnicos e evidências copiados durante um incidente,
  em até 30 (trinta) dias após o encerramento do registro perante a ANPD ou o
  comitê de crise; o **relatório consolidado** do incidente permanece na
  trilha de governança.

**Executado pela empresa contratante, no painel:**

- exclusão de usuários do painel (imediata);
- download de anexos e do relatório/CSV antes dos prazos de expurgo — a
  plataforma não é repositório de provas.

Os procedimentos da CONTRATADA são executados pelo responsável técnico pela
operação, com acesso ao servidor exclusivamente por rede privada; toda
intervenção direta nos dados é precedida de cópia de segurança e registrada.

### 4. Cópias de segurança e cópias residuais

Um dado eliminado do banco ou do disco de anexos ainda pode existir dentro de
uma cópia de segurança por até 14 (quatorze) dias (local e espelho externo).
Isso vale inclusive para os anexos expurgados automaticamente aos 12 meses e
para os dados apagados a pedido. As cópias são cifradas (campos sensíveis pela
aplicação; o arquivo inteiro, no espelho externo, antes do envio) e só são
restauradas nos casos previstos no runbook de restauração — nunca para
"recuperar" um dado que foi eliminado de propósito. Restaurar uma cópia depois
de uma eliminação a pedido exige repetir a eliminação sobre a cópia restaurada.

### 5. Encerramento do contrato — linha do tempo

1. **Fim da vigência** (cancelamento ao fim do ciclo, Termo 9.2, ou rescisão).
2. **Carência de 7 (sete) dias**: o painel continua acessível, e a empresa
   pode baixar anexos e o relatório/CSV. Depois disso o painel é bloqueado; o
   canal público do denunciante nunca é bloqueado.
3. **Prazo de exportação de 30 (trinta) dias corridos** (Termo 9.3): a
   CONTRATADA entrega, mediante **termo de recebimento**, cópia de segurança
   cifrada dos dados do canal (banco e anexos vigentes) — DPA A8.4. A
   solicitação é feita pelo e-mail de contato (contato@farolseguro.com.br).
4. **Eliminação definitiva** — formalizado o recebimento, ou transcorridos os
   30 dias sem manifestação: a CONTRATADA elimina, mediante procedimento
   documentado e em até 30 (trinta) dias, relatos, mensagens, notas, anexos,
   usuários, trilha de auditoria e cadastro da empresa. Ressalvados, na forma
   da seção 2: o registro do aceite do Termo e a trilha de auditoria
   contratual (5 anos do encerramento), os dados de faturamento e as NFS-e
   (5 anos da emissão) e o registro de emissão de relatórios de verificação à
   fiscalização (5 anos da emissão).
5. **Rotação das cópias de segurança** — até 14 (quatorze) dias depois da
   eliminação, as cópias que ainda continham os dados são removidas pela
   rotação (local e espelho externo).

### 6. Direitos dos titulares

Denunciantes anônimos exercem seus direitos sobre o próprio caso, com
protocolo e senha, no acompanhamento — inclusive complementar ou corrigir o
relato — sem identificação. Denunciantes que optaram por se identificar,
usuários do painel e contratantes podem pedir eliminação ao encarregado
(lgpd@farolseguro.com.br); o pedido é atendido no prazo da LGPD, observadas
as obrigações legais de guarda da controladora e as ressalvas da seção 4.

### 7. Relação com os demais documentos

- **Termo de Adesão** (`/termos`, `docs/termo-de-adesao.md`) — cláusula 3.3
  (retenção de anexos por 12 meses e dever da contratante de baixar as provas)
  e cláusula 9.3 (30 dias de exportação e eliminação): esta política detalha
  como esses prazos são cumpridos.
- **DPA (Anexo I)** (`/dpa`, `docs/contrato-modelo-saas.md`) — A8.1 a A8.6
  (retenção e eliminação, termo de recebimento): esta política é o
  detalhamento por tipo de dado; A4.1 (suboperadores) e A9 (transferência
  internacional) explicam onde ficam as cópias de segurança e os e-mails.
- **Política de Privacidade** (`/privacidade`) — seção 6 (armazenamento e
  retenção) resume esta política; seções 2 e 8 detalham o que não é coletado
  e o que sai do Brasil.

Em caso de divergência entre este documento e os demais quanto a prazos e
mecanismos de retenção, prevalece esta política; os documentos contratuais são
ajustados junto.

### 8. Alterações

Mudanças nesta política atualizam a data no topo desta página. Se um mecanismo
de descarte mudar no serviço (por exemplo, o prazo de expurgo dos anexos ou a
rotação das cópias de segurança), esta política muda junto — e o Termo 3.3, o
DPA A8 e a Privacidade §6 são conferidos.

---

## Anexo interno — pendências e divergências (não publicado)

Levantado em 16/08/2026 a partir de `src/lib/caso/anexos.ts`,
`src/lib/auth/session.ts`, `src/lib/billing/assinatura.ts`, `src/lib/auth/backoffice.ts`,
`prisma/schema.prisma`, `scripts/backup-farolseguro.sh`,
`docs/runbook-restauracao.md`, `docs/plano-resposta-incidentes.md`,
`docs/anonimato.md` e `docs/auditoria-seguranca-2026-08-16.md`. Este anexo é
o backlog que sustenta as promessas do texto público; **não vai para a
página**.

### A. Prazos do texto público — CONFIRMADOS pelo Lucas em 16/08/2026 e pelo advogado em 17/08/2026 (passam a ser compromisso; a coluna "estado real" é o backlog para honrá-los)

| Promessa publicada | Fonte | Situação |
|---|---|---|
| Eliminação de relatos, trilha e cadastro da empresa "em até 30 dias após o término do prazo de exportação" | confirmado 16/08 | Não há rotina nem procedimento escrito; hoje seria DELETE manual no banco + `data/anexos` |
| Eliminação a pedido (caso específico, identificação opcional, trial a pedido) "em até 30 dias" | confirmado 16/08 | Manual; sem procedimento escrito |
| Trial não convertido: "decorridos 90 dias sem contratação, a conta e os dados são eliminados" | confirmado 16/08; **validado pelo advogado em 17/08** (parecer 2, §3.3) | Nada é apagado hoje; `painelBloqueado` só bloqueia o painel e o canal `/c/[slug]` segue recebendo relatos que ninguém lê |
| Sessões, cadastros pendentes e tokens vencidos "removidos periodicamente pela CONTRATADA" | confirmado 16/08 | Não existe rotina; as linhas ficam no banco (inertes) |
| Evidências de incidente descartadas "em até 30 dias após o encerramento do registro perante a ANPD/comitê", mantido o relatório consolidado na trilha | confirmado 16/08; **fixado pelo advogado em 17/08** (parecer 2, §3.3) e detalhado em 18/08 (parecer 3, §3.4) | **Escrito** na seção 9.1 do plano de incidentes: o marco é a emissão do relatório interno conclusivo (vale também quando não houve comunicação à ANPD); evidências técnicas brutas descartadas em 30 dias; relatório consolidado guardado por 5 anos |
| Registro do aceite + trilha contratual: **5 anos do encerramento do contrato** (art. 206, § 5º, I do Código Civil); faturamento e NFS-e: **5 anos da emissão** (art. 174 do CTN) | **fixado pelo advogado em 17/08** (parecer 2, §3.3 e seção 4) — substitui a redação genérica anterior | Não há rotina de expurgo seletivo: hoje a eliminação da empresa levaria tudo junto. Backlog: separar o que sobrevive 5 anos (aceite, eventos TERMO_*, faturamento) do que é eliminado em 30 dias |
| Registros técnicos "limitados por rotação"; log do backup com "rotação periódica" | confirmado 16/08 | Docker sem `max-size/max-file` (auditoria B12); `backup.log` é append infinito |
| Registro de emissão de relatório de verificação (`RelatorioFiscalizacao`) eliminado "ao fim do prazo" de 5 anos | decisão 5 do plano (`docs/relatorio-fiscalizacao-plano.md` §6), 16/08/2026; **chancelado pelo advogado em 17/08** (parecer 2, §3.2: art. 16, I da LGPD + art. 11 da CLT + art. 174 do CTN) | Não há rotina; primeiro vencimento só em 2031. A tabela não tem `onDelete: Cascade` — uma futura exclusão de empresa precisa preservá-la (ou o registro perde a relação) |

### B. Fatos do código que a redação pública suaviza (mas não contradiz)

- **Expurgo de anexos** ("roda continuamente durante a operação normal"): na
  prática `expurgaAnexosVencidos()` é disparada ao registrar novo relato
  (`src/app/c/[slug]/actions.ts`) e ao abrir o dashboard do painel
  (`src/app/admin/page.tsx`) — não há agendador; um canal parado pode atrasar
  o descarte dias. `RETENCAO_DIAS = 365`. Desde 17/08/2026 (refatoração,
  Fase 2 §10b) o disparo é **assíncrono**: `agendarExpurgoDeAnexos()`
  (`src/lib/caso/anexos.ts`) usa o `after()` do Next 15 e o expurgo roda
  depois de a resposta ser enviada — continua oportunista (mesmos gatilhos),
  mas fora do caminho da requisição, e uma falha de disco/banco no expurgo
  vai para o log sem afetar a página nem o registro do relato. A rotina
  agendada segue no backlog (§D).
- **Registros técnicos**: `docker logs` json-file, apagados quando o container
  é recriado no deploy; sem rotação configurada.
- **Log de acesso do proxy (NPM)**: a Privacidade §2 afirma desativado;
  `docs/anonimato.md` documenta como; o estado real no NPM da VPS não é
  verificável pelo repositório — CONFIRMAR na VPS.
- **Espelho B2**: `rclone sync` replica exclusões, mas se o bucket mantiver
  versões antigas (lifecycle padrão do B2), a cópia só fica oculta —
  CONFIRMAR regra de lifecycle do bucket.
- **Sessões**: cookie `cd_session` 8 h com registro em `Session`; backoffice
  `cd_backoffice` 24 h stateless (HMAC).
- **Retenção da Brevo e do Asaas**: não levantada — CONFIRMAR nas políticas
  dos provedores.

### C. Divergências entre documentos e código

1. **Termo 9.3** ("dados estruturados do canal para exportação pela
   CONTRATANTE por 30 dias"): não existe exportação estruturada — só CSV de
   metadados e download de anexos — e o painel bloqueia 7 dias após o fim da
   vigência (`CARENCIA_DIAS`). Os 30 dias só se cumprem pela entrega manual do
   DPA A8.4 (cópia cifrada + termo de recebimento), cujo formato e forma de
   decifração pela contratante não estão definidos.
2. **DPA A8.3 / Privacidade §6** ("eliminará definitivamente"): sem
   automação, sem procedimento escrito, sem exclusão de empresa/relato no
   painel ou no backoffice.
3. **Privacidade §3** ("o único cookie do produto é o de sessão do painel,
   expira ao sair"): o cookie tem `expires` de 8 h e existe o `cd_backoffice`.
4. **docs/anonimato.md §3** ("Backups: contêm apenas o banco"): desatualizado
   — o script também empacota `data/anexos`.
5. **DPA A4.1 / Privacidade**: não citam o Asaas (dados comerciais) nem o
   widget Turnstile (Cloudflare) no fluxo do denunciante; a política pública
   cita ambos.

### D. Backlog de produto derivado

- [ ] Expurgo agendado de anexos (cron/timer no container), em vez de
      oportunista.
- [ ] Eliminação automática de trials não convertidos aos 90 dias (ou o prazo
      que o Lucas confirmar), com aviso prévio por e-mail.
- [ ] Limpeza periódica de `Session`, `PendingSignup` e `PasswordResetToken`
      vencidos/consumidos.
- [ ] Pedidos de troca de senha vencidos (`PasswordChangeRequest`, ver
      `docs/senhas-painel.md`): hoje um pedido novo apaga os vencidos do mesmo
      vínculo e invalida os pendentes; os que sobram ficam inertes (token
      hasheado, hash argon2 da senha nunca aplicada) até a mesma limpeza
      periódica.
- [ ] Exclusão de empresa (dados + anexos + trilha) pelo backoffice, com
      confirmação forte e registro — hoje é SQL manual.
- [ ] Na exclusão de empresa, preservar `RelatorioFiscalizacao` (5 anos da
      emissão) — hoje a relação sem cascade impediria o DELETE da empresa
      enquanto houver emissão; decidir: desvincular (guardar nome/CNPJ no
      próprio registro) ou só eliminar após o prazo.
- [ ] Exportação estruturada do canal (Termo 9.3) e formato da entrega cifrada
      do DPA A8.4; decidir se o painel fica acessível pelos 30 dias.
- [ ] Rotação de logs do Docker (`max-size`/`max-file`) e do `backup.log`.
- [ ] Verificar/registrar: access log do NPM desligado; lifecycle do bucket
      B2; políticas de retenção Brevo e Asaas.
- [ ] Definir no plano de incidentes o prazo de descarte das evidências (30
      dias após o encerramento do registro perante a ANPD/comitê) e a guarda
      do relatório consolidado na trilha de governança — parecer 2, §3.3.
- [ ] Expurgo seletivo no encerramento: preservar por 5 anos o registro do
      aceite, os eventos contratuais da trilha (`TERMO_ACEITO`,
      `TERMO_NOTIFICADO`) e os dados de faturamento/NFS-e, eliminando o resto
      em 30 dias.
- [ ] Escrever o procedimento documentado de eliminação (runbook), citado no
      texto público.
