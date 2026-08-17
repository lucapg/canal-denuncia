# Triagem de conflito de interesses

Documentação técnica do mecanismo que impede um avaliador citado numa denúncia
de ver o próprio caso. Escrita a partir do código em produção; cada afirmação
tem o arquivo-fonte indicado. Última revisão: 2026-08-16 (relatório emitido
pela plataforma — §6/§8; commits `2524bdf`, `5467ab4`).

## Resumo rápido

| Funcionalidade | Onde no código | Desde (commit) |
|---|---|---|
| Triagem determinística por termos (nome/setor) | `src/lib/caso/screening.ts` | 2026-07-27 (`2240b93`) |
| Bloqueio na criação da denúncia (inclui nomes de anexos) | `src/lib/caso/reports.ts` → `createReport` | 2026-07-27 (`2240b93`); nomes de anexos em `363fa78`, identidade em `6269831` |
| Re-disparo a cada mensagem do denunciante | `src/lib/caso/reports.ts` → `addReporterMessage` | 2026-07-28 (`6269831`) |
| Re-triagem ao cadastrar avaliador novo | `src/app/admin/usuarios/actions.ts` → `createUser` | 2026-07-27 (`2240b93`) |
| Refino por IA local (só remove bloqueios) | `src/lib/caso/ai-triage-core.ts`, `src/lib/caso/ai-triage.ts` | 2026-07-28 (`6269831`) |
| Benchmark e escolha do modelo (qwen3.5:9b) | `scripts/bench-triagem.mjs`, `docs/bench-triagem.md` | 2026-07-28 (`fe6d253`) |
| Explicabilidade criptografada (`screeningInfoEnc`) | `src/lib/caso/screening-info.ts` | 2026-07-28 (`6269831`) |
| Stand-by quando todos ficam bloqueados + alerta | `src/lib/caso/reports.ts`, `src/app/admin/usuarios/page.tsx` | 2026-07-27 (`2240b93`) |
| Restrição manual de avaliador (com auto-recusa) | `src/app/admin/denuncias/[id]/actions.ts` → `restrictEvaluator` | 2026-07-30 (`45f9819`) |
| Sugestão ao citar colega em mensagem/nota | `src/lib/caso/screening.ts` → `textMentionsFirstName`; `CaseForms.tsx` | 2026-07-30 (`45f9819`) |

## 1. Visão geral e princípio

Uma denúncia que cita o nome ou o setor de um avaliador não pode ser vista por
ele: o investigado não pode ter acesso ao próprio caso. O estado do bloqueio é
um único campo, `Report.screeningBlockedIds` (JSON com IDs de `Admin`), e
TODA a superfície do painel o respeita (ver §6) — não existe caminho que exiba
o caso a um ID listado ali.

O critério é **fail-conservative** em todas as camadas: na dúvida, bloqueia.
Um falso positivo é barato (apenas restringe um avaliador; os demais seguem
tratando o caso); um falso negativo é caro (expõe o relato ao possível
investigado). Por isso:

- a camada determinística bloqueia por primeiro nome comum ou palavra genérica
  de setor, ciente de que exagera;
- a camada de IA só REMOVE bloqueios, nunca adiciona, e qualquer falha dela
  mantém o estado conservador;
- a restrição manual só ADICIONA, sem UI de desfazer.

## 2. Camada determinística (`src/lib/caso/screening.ts`)

Correspondência local, síncrona e sem dependências externas.

**Termos que denunciam um avaliador** (`memberTerms`): nome completo, cada
palavra do nome com ≥ 3 letras, setor completo e cada palavra do setor com
≥ 2 letras (ex.: "TI"). Conectivos ("da", "de", "dos"…) são ignorados
(`STOPWORDS`).

**Normalização** (`normalize`, definida em `src/lib/caso/ai-triage-core.ts` e
reexportada por `screening.ts` para que as duas camadas usem exatamente a
mesma): decomposição NFD com remoção de acentos + caixa baixa. A comparação é
por **palavra inteira** (`memberMatchedTerms`): regex com fronteiras
`[^\p{L}\p{N}]`, então "Marina" não casa com "Mari", mas "maria" casa com
"Maria", "MARIA" e "María".

**Quando roda** (sempre só adicionando IDs; nada é removido nestes fluxos):

1. **Registro da denúncia** — `createReport` em `src/lib/caso/reports.ts`: varre
   descrição, local, testemunhas, evidências, a identidade do denunciante
   quando informada (ela pode declarar vínculo com um avaliador) e os nomes
   dos arquivos anexados. O bloqueio é gravado ANTES de o caso aparecer para
   a equipe.
2. **Cada mensagem do denunciante no acompanhamento** — `addReporterMessage`
   em `src/lib/caso/reports.ts`: a mensagem nova pode citar alguém que o relato
   original não citava. Merge aditivo com os bloqueios existentes.
3. **Cadastro de avaliador novo** — `createUser` em
   `src/app/admin/usuarios/actions.ts`: todos os casos existentes da empresa
   são re-triados contra o nome/setor do recém-chegado (textos
   descriptografados sob demanda). É este mesmo fluxo que, na prática, libera
   casos em stand-by: o avaliador sem conflito simplesmente não entra na
   lista de bloqueados.

Funções utilitárias usadas pelo resto do sistema: `parseBlockedIds` (JSON →
lista de IDs, tolerante a valor nulo/corrompido) e `isBlockedForAdmin`
(pertence à lista?).

## 3. Refino por IA local (`src/lib/caso/ai-triage-core.ts` + `src/lib/caso/ai-triage.ts`)

Camada 2, **opcional** (desligada sem a env `OLLAMA_TRIAGE_MODEL`), que reduz
os falsos positivos da camada 1. Modelo escolhido por benchmark:
**qwen3.5:9b** — único com zero falsos desbloqueios e utilidade real; ver
`docs/bench-triagem.md` (metodologia, dataset com casos de injection e
números por modelo; reexecutável com `node scripts/bench-triagem.mjs`).

- **Privacidade**: o relato nunca vai a LLM externo. A chamada é HTTP para um
  Ollama local (`OLLAMA_URL`, default `http://localhost:11434`). No
  `docker-compose.yml`, o serviço `farolseguro-ollama` (profile `ia`) fica em
  rede interna `internal: true` — sem saída para a internet e sem porta
  publicada.
- **Assíncrono**: `refineScreeningInBackground` é fire-and-forget; o
  denunciante recebe o protocolo sem esperar o modelo. Os jobs rodam em
  série, um avaliador por vez (o Ollama serializa gerações;
  `OLLAMA_NUM_PARALLEL=1` no compose).
- **Só libera, nunca amplia**: o único efeito possível de qualquer resposta
  do modelo é remover um ID de `screeningBlockedIds`. A remoção relê o campo
  na hora (uma mensagem nova pode ter mexido na lista enquanto o modelo
  pensava).
- **Dupla confirmação** (`evaluateConflictWithDoubleCheck`): desbloquear
  exige a pergunta direta ("o relato se refere ao avaliador?") responder
  "nao" E a pergunta invertida ("o citado é OUTRA pessoa?") confirmar.
  Fraseados independentes; qualquer divergência mantém o bloqueio. A segunda
  chamada só roda quando a primeira nega — o caso comum custa uma chamada.
- **Snippets com caps anti-abuso** (`extractSnippetsForTerms`): o modelo não
  recebe o relato inteiro, só ±200 caracteres ao redor de cada ocorrência dos
  termos que casaram (máx. 3 ocorrências por termo, teto de 2.000 caracteres
  por chamada) e no máximo 10 avaliadores refinados por caso
  (`MAX_CANDIDATES_PER_REPORT`; excedentes seguem bloqueados, com evento
  "erro" na explicabilidade).
- **Defesas contra prompt injection** (detalhadas no cabeçalho de
  `ai-triage.ts`): instruções apenas no system prompt; o relato entra na
  mensagem do usuário como DADO, entre delimitadores `<<<RELATO>>>` /
  `<<<FIM_RELATO>>>`, com aviso explícito de que é conteúdo não confiável;
  saída forçada por JSON Schema (`format` do Ollama) com enum estrito
  sim/nao/incerto e `maxLength` no motivo; `temperature: 0`,
  `num_predict: 150`, `think: false`; o motivo devolvido pelo modelo é
  sanitizado (`sanitizeModelText`: remove caracteres de controle e trunca em
  300) antes de ir a auditoria/explicabilidade.
- **Erro mantém o bloqueio**: timeout (60 s por chamada), HTTP ≠ 200, JSON
  fora do schema, veredito fora do enum, Ollama fora do ar, "incerto" — tudo
  cai no mesmo resultado: nada muda, e o evento fica registrado para revisão
  humana.

## 4. Restrição manual e sugestão ao citar colega

A triagem automática só varre textos do denunciante. Quando a suspeita nasce
DENTRO da investigação (ex.: a investigadora pergunta ao denunciante se um
colega estava envolvido), o bloqueio é decisão humana, com dois apoios:

**Restrição manual** (`restrictEvaluator` em
`src/app/admin/denuncias/[id]/actions.ts`; card "Conflito de interesses" na
aba Visão geral do caso):

- Qualquer avaliador **com acesso ao caso** pode restringir outro avaliador
  **da mesma empresa** — ou a si mesmo (auto-recusa/impedimento declarado é
  legítimo; nesse caso a action redireciona para a lista, pois o caso deixa
  de existir para o autor).
- Quem está bloqueado no caso não acessa a ação: todas as server actions do
  caso passam pelo mesmo guard (`authorize`, que verifica empresa e
  `isBlockedForAdmin`), não só a página.
- Motivo é **obrigatório** e vai **criptografado** para o histórico da
  triagem (evento `restricao-manual` em `screeningInfoEnc`, ver §5) — nunca
  em claro na trilha de auditoria, porque pode revelar suspeitas da
  investigação.
- Mesma semântica da triagem: só ADICIONA um ID a `screeningBlockedIds`, sem
  UI de desfazer. O refino por IA **nunca** desfaz uma restrição manual: ele
  só reavalia candidatos gerados pela varredura de textos do denunciante.
- Se a restrição esgotar os avaliadores, vale o mesmo stand-by da triagem
  (§7) — o alerta conta bloqueios pelo campo, seja qual for a origem.

**Sugestão ao citar colega** (`textMentionsFirstName` em
`src/lib/caso/screening.ts`; aviso em `CaseForms.tsx`):

- Quando um avaliador envia mensagem ao denunciante ou nota interna cujo
  texto cita o **primeiro nome** de outro avaliador da empresa (mesma
  normalização e comparação por palavra inteira da triagem; primeiro nome
  com < 3 letras ou stopword não conta), o autor vê um aviso não-bloqueante:
  "Você citou <Nome>. Ele(a) está envolvido(a) nos fatos? Se sim,
  restrinja-o(a) deste caso."
- Nada é bloqueado automaticamente. O botão de 1 clique abre a restrição
  manual pré-preenchida (`?restringir=<id>#restricao`, motivo "Citado em
  mensagem da investigação", editável).
- Não sugere o próprio autor nem quem já está bloqueado. O aviso é efêmero
  (vive no estado da action, some ao navegar); a dispensa ("Não está
  envolvido(a)") é lembrada por caso via `sessionStorage` — best-effort, sem
  estado novo no banco.

## 5. Explicabilidade e auditoria

**`Report.screeningInfoEnc`** (`src/lib/caso/screening-info.ts`): histórico
append-only de POR QUE cada avaliador foi bloqueado (ou liberado),
criptografado com o mesmo AES-256-GCM dos demais campos sensíveis
(`src/lib/caso/crypto.ts`) — os termos casados e os motivos revelam trechos do
relato. Três tipos de evento:

- `bloqueio` — camada determinística: avaliador, origem (`criacao` |
  `mensagem` | `novo-avaliador`) e termos que casaram;
- `refino-ia` — veredito (`sim`/`nao`/`incerto`/`erro`), motivo sanitizado do
  modelo e se liberou; registrado mesmo em falha;
- `restricao-manual` — alvo, quem restringiu (ID e nome), motivo informado.

Ainda sem UI; destina-se à revisão humana futura.

**Trilha de auditoria** (`AuditLog`):

- `TRIAGEM_CONFLITO` (ator SYSTEM "Triagem automática"): registrado na
  criação, em mensagem nova e na re-triagem de avaliador novo. O `detail` é
  propositalmente genérico — informa QUANTOS foram impedidos, sem nomear —
  porque a trilha do caso é visível a quem tem acesso a ele.
- `RESTRICAO_MANUAL` (ator = quem restringiu): nomeia o alvo no `detail`.
- **Regra de visibilidade**: os dois eventos têm `reportId` preenchido, e o
  relatório de conformidade filtra a trilha removendo eventos de casos
  bloqueados para quem o gera (`src/app/admin/relatorio/page.tsx`). A trilha
  dentro do caso só é alcançável por quem acessa o caso. Resultado: **o
  restrito nunca vê que foi restrito, nem por quem**.

## 6. Efeitos no painel

Tudo que exibe casos filtra por `isBlockedForAdmin`/`parseBlockedIds` — um
avaliador bloqueado não vê o caso nem infere a existência dele por números:

| Superfície | Arquivo | Comportamento para o bloqueado |
|---|---|---|
| Lista de denúncias | `src/app/admin/denuncias/page.tsx` | caso ausente |
| Detalhe do caso | `src/app/admin/denuncias/[id]/page.tsx` | 404 (`notFound()`), como se não existisse |
| Server actions do caso (status, prioridade, nota, resposta, restrição) | `src/app/admin/denuncias/[id]/actions.ts` → `authorize` | "Não autorizado" |
| Dashboard (KPIs, gráficos, recentes) | `src/app/admin/page.tsx` | caso fora de todas as contagens e séries |
| Relatório de conformidade (tabela, KPIs, trilha) | `src/app/admin/relatorio/page.tsx` | caso e eventos de auditoria dele omitidos |
| Exportação CSV | `src/app/admin/relatorio/csv/route.ts` | mesmas linhas da página do relatório |
| Download de anexos | `src/app/admin/anexos/[id]/route.ts` | negado por caso bloqueado |
| Mensagens e notas | via detalhe do caso (404) | inalcançáveis |
| Contagem de stand-by | `src/app/admin/usuarios/page.tsx` | ver §7 |
| Relatórios emitidos pela plataforma (listagem, download, eventos na trilha) | `src/app/admin/relatorio/EmissoesPlataforma.tsx`, `emitidos/[rid]/[formato]/route.ts`, `page.tsx` | **exceção controlada** — o relatório da plataforma cobre 100% dos casos; por isso listagem, downloads e os eventos `RELATORIO_FISCALIZACAO_*` da trilha só aparecem ao papel ADMIN (ver §8) |

## 7. Stand-by (todos os avaliadores bloqueados)

Se a triagem (ou a restrição manual) impedir TODOS os avaliadores atuais da
empresa, o caso fica protegido em stand-by: ninguém o vê, e o conteúdo
permanece criptografado até existir avaliador sem conflito.

- A auditoria registra o estado no próprio evento (`createReport` e
  `restrictEvaluator` verificam se `blocked == members` e escrevem "caso em
  stand-by até haver avaliador sem conflito" no `detail`).
- A página **Usuários** (`src/app/admin/usuarios/page.tsx`) alerta: "Há N
  denúncia(s) em stand-by… Cadastre um novo usuário de outro setor para
  liberá-la(s)". A contagem usa `parseBlockedIds` — cobre bloqueios de
  qualquer origem, automática ou manual.
- A saída é cadastrar um avaliador sem conflito: a re-triagem do `createUser`
  (§2.3) verifica nome/setor do novo usuário contra cada caso; se ele não é
  citado, não entra na lista de bloqueados e passa a ver o caso normalmente.

## 8. Limites conhecidos

Registrados de propósito — o mecanismo é bom, não mágico:

- **Análise textual, não relacional.** A triagem só enxerga o que está
  escrito. Parentesco, amizade, subordinação ou qualquer conflito do mundo
  real que não apareça no texto passam despercebidos. Mitigação: restrição
  manual (auto-recusa e restrição por terceiros com acesso ao caso).
- **Mensagens de avaliadores não disparam triagem automática.** Decisão de
  desenho: bloquear automaticamente a partir de texto da própria equipe
  geraria falsos positivos operacionais demais (ex.: "encaminhei ao João do
  RH" bloquearia o João a cada despacho). Mitigação: sugestão não-bloqueante
  ao citar colega + restrição manual em 1 clique (§4).
- **A sugestão cobre o primeiro nome.** Citar um colega só pelo sobrenome ou
  por apelido não dispara o aviso.
- **Relatório gerado por quem tem bloqueio sai sem os casos vedados.** É o
  comportamento correto para a tela (quem gera não pode ver o que lhe é
  vedado), mas significa que o documento exportado por essa pessoa fica
  incompleto como retrato da empresa. Para o retrato completo existe, desde
  16/08/2026, o **relatório de verificação emitido pela plataforma**
  (`docs/relatorio-fiscalizacao.md`; Termo v9, cl. 8): emitido pela
  operadora no backoffice, a pedido de órgão fiscalizador ou da própria
  empresa, e não por um avaliador — por isso inclui **100% dos casos do
  período**, inclusive os bloqueados pela triagem e os em stand-by (o módulo
  `src/lib/relatorio-fiscalizacao/` não importa `screening.ts` de
  propósito). Ele traz só metadados (contagens, datas por dia, protocolos
  anonimizados por HMAC), mas totais e datas de abertura bastariam para um
  avaliador bloqueado inferir a existência de um caso vedado — o que
  contradiria a promessa "não infere por números" do §6. Como isso convive
  com a triagem (**decisão 2 do plano, 16/08/2026**): no painel, a listagem
  das emissões, os downloads (`/admin/relatorio/emitidos/...` responde 404 a
  GESTOR) e os eventos `RELATORIO_FISCALIZACAO_*` da trilha só aparecem ao
  papel **ADMIN**; GESTOR vê apenas o parágrafo explicativo. O PDF/CSV, com
  os totais completos, só chega a ADMIN pelo painel, ao próprio destinatário
  informado na emissão e à página pública `/verificar/<código>` (que mostra
  o total do período, mas cujo código não é enumerável e não é exibido a
  GESTOR). Limite assumido: um **ADMIN** bloqueado num caso continua vendo a
  listagem e o total — a empresa escolhe quem é ADMIN sabendo disso; a
  alternativa (esconder de todos e entregar o documento por fora) foi
  descartada por tirar da empresa a prova de que a operadora emitiu.
- **Falsos positivos assumidos.** Homônimos e palavras genéricas de setor
  ("TI", "produção") bloqueiam por precaução; o refino por IA reduz parte
  disso, mas mantém o bloqueio sempre que há dúvida — inclusive nos próprios
  acertos do benchmark há "bloqueios desnecessários" aceitos como custo.
- **Refino por IA é opcional e local.** Sem `OLLAMA_TRIAGE_MODEL`, só a
  camada por termos existe (mais conservadora). Com hardware fraco, a fila
  fica lenta — mas nunca insegura: lentidão só atrasa desbloqueios.
