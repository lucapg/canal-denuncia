# Relatório de verificação emitido pela plataforma (fiscalização)

Documentação técnica do relatório que a **Digital Logic** (operadora do
FarolSeguro) emite, a pedido de órgão fiscalizador ou da própria empresa,
atestando a existência e o funcionamento do canal — **só metadados**, com
código público de verificação. Escrita a partir do código; cada afirmação
tem o arquivo-fonte indicado. Última revisão: 2026-08-17.

> **CHANCELADO — formato definitivo.** O parecer jurídico de 17/08/2026
> (`docs/revisao-juridica/parecer-2-2026-08-17.md`, seção 5.B) declarou: "o
> formato implementado (apenas metadados, contadores, protocolos cifrados e
> bloqueio estrutural de campos de texto) atende 100% aos requisitos de
> segurança e conformidade estipulados. Pode ser desmarcado como pendente e
> chancelado como **definitivo**." Não há mais pendência de validação
> jurídica sobre o formato; qualquer campo novo no snapshot volta a exigir
> revisão. O prazo de 5 anos do registro de emissão também foi chancelado
> (§3.2: art. 16, I da LGPD + art. 11 da CLT + art. 174 do CTN) e a menção
> sintética passou à cláusula 8.2 do Termo v11.

## Resumo rápido

| Funcionalidade | Onde no código | Desde (commit) |
|---|---|---|
| Tabela `RelatorioFiscalizacao` (artefatos + snapshot + hashes) | `prisma/schema.prisma` | 2026-08-16 (`fd68da4`) |
| Whitelist Prisma com canário de compilação (`SemProibidos`) | `src/lib/relatorio-fiscalizacao/selecao.ts` | 2026-08-16 (`6a4a683`) |
| Parser de transições de status (único leitor de `AuditLog.detail`) | `src/lib/relatorio-fiscalizacao/transicoes.ts` | 2026-08-16 (`6a4a683`) |
| Protocolo anonimizado (HKDF + HMAC-SHA256 truncado) | `src/lib/relatorio-fiscalizacao/anonimizacao.ts` | 2026-08-16 (`dd6b97f`) |
| Código público `FS-…` (20 chars, 100 bits) e normalização | `src/lib/relatorio-fiscalizacao/codigo.ts`; `ALPHABET`/`randomChars` em `src/lib/protocol.ts` | 2026-08-16 (`dd6b97f`) |
| JSON canônico + SHA-256 | `src/lib/relatorio-fiscalizacao/canonico.ts` | 2026-08-16 (`dd6b97f`) |
| Guarda de runtime (`assertSomenteMetadados`, fail-closed) | `src/lib/relatorio-fiscalizacao/guarda.ts`, `erros.ts` | 2026-08-16 (`6dcd799`) |
| Snapshot de metadados (100% dos casos, sem triagem) | `src/lib/relatorio-fiscalizacao/snapshot.ts`, `datas.ts` | 2026-08-16 (`a541c0a`) |
| Documento neutro (textos fixos, cabeçalho rotulado) e CSV | `src/lib/relatorio-fiscalizacao/documento.ts`, `csv.ts` | 2026-08-16 (`7e506be`) |
| PDF (pdf-lib, Helvetica, QR do link de verificação) | `src/lib/relatorio-fiscalizacao/pdf.ts` | 2026-08-16 (`4899824`) |
| Emissão em transação, revogação, consulta pública, listagem, download | `src/lib/relatorio-fiscalizacao/emissao.ts`, `index.ts` | 2026-08-16 (`7cc1fd6`) |
| Backoffice: emitir, revogar, baixar | `src/app/backoffice/empresas/[id]/RelatorioFiscalizacaoCards.tsx`, `relatorios/actions.ts`, `relatorios/[rid]/[formato]/route.ts` | 2026-08-16 (`538e559`) |
| Painel: listagem (só ADMIN) e download com trilha | `src/app/admin/relatorio/EmissoesPlataforma.tsx`, `emitidos/[rid]/[formato]/route.ts`, `page.tsx` | 2026-08-16 (`2524bdf`) |
| Público: `/verificar` e `/verificar/<código>` + verificador local | `src/app/verificar/**` | 2026-08-16 (`5467ab4`) |
| Testes T1–T4 (canário, estático, guarda, código) | `test/relatorio-fiscalizacao-*.test.ts`, `test/verificacao-codigo.test.ts` | 2026-08-16 (`6dcd799`…`7cc1fd6`) |

## 1. O que é e de onde vem

- **Termo de Adesão, cláusula 8** (`docs/termo-de-adesao.md`; introduzida na
  v9, retenção do registro de emissão declarada no 8.2 desde a v11): a
  contratante autoriza a CONTRATADA a disponibilizar "relatórios eletrônicos
  de verificação" à auditoria fiscal do trabalho, a órgãos reguladores ou à
  própria contratante, contendo "única e exclusivamente metadados e
  indicadores estatísticos", com "chave pública de validação de
  integridade" — vedados conteúdo, depoimentos, dados pessoais e anexos.
- **Parecer jurídico de 16/08/2026, §3.5**
  (`docs/revisao-juridica/parecer-2026-08-16.md`): base legal LGPD art. 7º,
  II e VI, e art. 11, II, "a"; mitigação exigida: "bloquear no código a
  exportação de qualquer campo de texto livre; só contadores e timestamps".
- **Parecer jurídico de 17/08/2026, §3.2 e seção 5.B**
  (`docs/revisao-juridica/parecer-2-2026-08-17.md`): formato **chancelado
  como definitivo** e retenção do registro de emissão por 5 anos fundamentada
  no art. 16, I da LGPD combinado com o art. 11 da CLT e o art. 174 do CTN.
- O texto da base legal gravado em cada emissão está em `BASE_LEGAL`
  (`documento.ts`) e vai para `RelatorioFiscalizacao.baseLegal` e para o
  próprio documento.

O relatório **não** é o "Relatório de conformidade" do painel
(`/admin/relatorio`, evento `RELATORIO_GERADO`): aquele é gerado por um
avaliador e reflete só os casos que ele pode ver. Este é emitido pela
operadora, cobre 100% dos casos do período (inclusive os bloqueados pela
triagem de conflito e os em stand-by) e é verificável publicamente.

## 2. Garantias — como o bloqueio de texto livre é garantido

Quatro camadas independentes; qualquer uma sozinha já barra o vazamento, e
uma não depende da outra para funcionar.

1. **Whitelist Prisma com canário de compilação** (`selecao.ts`). Toda
   consulta do módulo usa `select` explícito vindo das constantes
   `SELECAO_CASO`, `SELECAO_MENSAGEM`, `SELECAO_ANEXO`, `SELECAO_TRANSICAO`,
   `SELECAO_EMPRESA`, `SELECAO_CANAL`. O tipo `Proibidos` lista o que nunca
   pode entrar (`descriptionEnc`, `locationEnc`, `witnessesEnc`,
   `evidenceEnc`, `identityEnc`, `screeningInfoEnc`, `screeningBlockedIds`,
   `accessPasswordHash`, `incidentDate`, `reporterRelation`, `bodyEnc`,
   `filename`, `mime`, `email`, `name`, `sector`, `passwordHash`,
   `logoData`, `notes`, `authorId`, `actorId`, `actorLabel`); `SemProibidos<T>`
   percorre a seleção em profundidade e as constantes
   `_okCaso: SemProibidos<typeof SELECAO_CASO> = true` (e irmãs) fazem
   `tsc`/`next build` **falharem** se um campo proibido for acrescentado. Os
   tipos de saída (`CasoMeta`, `Snapshot`) não têm nenhum campo de texto
   livre: strings só em enums (`CATEGORY_VALUES`/`STATUS_VALUES`), datas ISO,
   slugs e o código anonimizado.
2. **Isolamento de imports** (teste estático T2,
   `test/relatorio-fiscalizacao-fonte.test.ts`). Nenhum arquivo de
   `src/lib/relatorio-fiscalizacao/` importa `@/lib/caso/crypto`, `@/lib/caso/reports`,
   `@/lib/caso/screening`, `@/lib/caso/screening-info`, `@/lib/caso/ai-triage` ou
   `@/lib/caso/anexos`; nenhum contém os tokens `decrypt`, nomes de colunas
   cifradas, `filename`, `incidentDate`, `accessPasswordHash`, `passwordHash`,
   `reporterRelation`, `internalNote`; `detail` só aparece em
   `transicoes.ts` (e na whitelist que o entrega a ele). O teste também
   garante que `src/app/verificar/**` não importa o Prisma nem o `crypto`
   (a página só vê o DTO de `buscarPorCodigoPublico`) e que toda consulta
   Prisma do módulo usa uma seleção whitelist ou é contagem/gravação.
3. **Guarda de runtime** (`guarda.ts` → `assertSomenteMetadados`). Antes de
   virar documento, o snapshot é percorrido inteiro: só passam chaves
   conhecidas e folhas `number`/`boolean`/`null`; strings só onde a chave
   prevê vocabulário fechado (enum, dia/instante ISO, código anonimizado,
   slug, versão de termo). Qualquer outra string, em qualquer profundidade,
   lança `ErroConteudoNaoPermitido` e a emissão aborta (fail-closed). Cobre
   bug futuro em `snapshot.ts`. Nome/CNPJ da empresa, solicitante e
   destinatário **não** passam pela guarda: entram depois, em `documento.ts`,
   em campos rotulados do cabeçalho — a única leitura de `Company.name` do
   módulo está declarada à vista em `emissao.ts` (`SELECAO_CABECALHO`).
4. **Canário fim a fim** (T1, `test/relatorio-fiscalizacao-canario.test.ts`,
   SQLite descartável). Semeia empresa, canal, casos com **sentinelas
   únicas** cifradas em descrição, local, testemunhas, evidências,
   identidade, mensagens (denunciante e equipe), notas internas, nome de
   anexo e `incidentDate`; um caso em stand-by (todos os avaliadores
   bloqueados); transições de status. Emite e afirma que nenhuma sentinela
   aparece no `conteudoJson`, no documento, no CSV, no `detail` da auditoria
   nem no **PDF com os streams FlateDecode inflados** (`zlib.inflateSync`
   sobre cada `stream…endstream`); o protocolo real está ausente; o caso em
   stand-by conta; hashes batem (`conteudoHash = sha256(conteudoJson)`,
   `pdfHash = sha256(pdf)`, `csvHash = sha256(csv)`); a auditoria é gravada
   na mesma transação; termo v8 é recusado sem gravar nada. Há um **controle
   negativo**: uma sentinela injetada de propósito no documento **é**
   detectada pelo extrator — prova que o canário enxerga o que procura.

Complementos: o **código anonimizado** do protocolo é HMAC-SHA256 com chave
derivada por HKDF da `APP_ENCRYPTION_KEY` (`salt` e `info` fixos), truncado a
10 hex — estável entre emissões (o auditor cruza relatórios), irreversível
sem a chave, e o arquivo não sabe decifrar nada. O **código público**
`FS-XXXXX-XXXXX-XXXXX-XXXXX` usa o alfabeto sem ambiguidade de
`src/lib/protocol.ts` (32 símbolos × 20 = 100 bits, CSPRNG) — não enumerável.

## 3. Como auditar em 2 minutos

```bash
# 1. O módulo não importa crypto/reports/screening e não decifra nada
grep -rn "lib/crypto\|lib/reports\|lib/screening\|decrypt" src/lib/relatorio-fiscalizacao/
#   esperado: só linhas de comentário (anonimizacao.ts, snapshot.ts, index.ts); nenhum `import`

# 2. Nenhuma coluna cifrada ou de texto livre é lida pelo módulo
grep -rn "descriptionEnc\|bodyEnc\|identityEnc\|filename\|incidentDate\|screeningInfoEnc" src/lib/relatorio-fiscalizacao/
#   esperado: só o tipo Proibidos e comentários em selecao.ts, e o `filename=` do
#   Content-Disposition num comentário de index.ts; nenhuma seleção/consulta

# 3. `detail` da trilha só é LIDO em transicoes.ts (vira código de status)
grep -rln "detail" src/lib/relatorio-fiscalizacao/
#   esperado: transicoes.ts (parser), selecao.ts (whitelist SELECAO_TRANSICAO),
#   emissao.ts (só ESCREVE o detail dos eventos de auditoria), index.ts (comentário)

# 4. Canário de compilação: as seis asserções de tipo existem
grep -c "SemProibidos<typeof SELECAO" src/lib/relatorio-fiscalizacao/selecao.ts   # esperado: 6

# 5. A página pública não toca o banco
grep -rn "lib/db\|@prisma/client" src/app/verificar/                            # esperado: vazio

# 6. Testes do módulo (T1 canário + T2 estático + T3 guarda + T4 código)
node --import tsx --test test/relatorio-fiscalizacao-*.test.ts test/verificacao-codigo.test.ts

# 7. Tipos (o canário de compilação roda aqui)
npx tsc --noEmit -p .
```

Prova rápida do canário de compilação: acrescente `descriptionEnc: true` a
`SELECAO_CASO` em `selecao.ts` e rode `npx tsc --noEmit -p .` — falha com
"Type 'true' is not assignable to type 'never'". Desfaça.

## 4. Superfícies

| Superfície | Arquivo | Quem acessa | O que faz |
|---|---|---|---|
| Backoffice — cards "Relatório à fiscalização" e "Emissões" | `src/app/backoffice/empresas/[id]/RelatorioFiscalizacaoCards.tsx`, `page.tsx` | Sessão do backoffice (`isBackofficeSession`); o middleware responde 404 a `/backoffice/**` no domínio público (só tailnet) | Formulário (período, tipo do solicitante, identificação, destinatário, caixa de confirmação); faixa âmbar e formulário desabilitado se `termsVersion` < v9; histórico com downloads, link `/verificar/<código>` e "Revogar" com motivo |
| Backoffice — server actions | `src/app/backoffice/empresas/[id]/relatorios/actions.ts` | idem | `emitirRelatorioFiscalizacao`, `revogarRelatorioFiscalizacao`; erros do módulo viram `?msg=rel-erro&erro=<código>` (whitelist, nada de texto livre na URL) |
| Backoffice — download | `src/app/backoffice/empresas/[id]/relatorios/[rid]/[formato]/route.ts` | idem (401 sem sessão) | Bytes exatos gravados; `[id]` da empresa restringe (`obterArquivo(rid, formato, {companyId})` — rid de outra empresa = 404); sem auditoria (quem baixa é a operadora) |
| Painel — card "Relatórios emitidos pela plataforma" | `src/app/admin/relatorio/EmissoesPlataforma.tsx`, `page.tsx` | Painel; **listagem e links só para papel ADMIN** (decisão 2); GESTOR vê só o parágrafo explicativo | Tabela com emitido em, período, **tipo** do solicitante (nunca identificação nem destinatário — a página projeta com `paraPainel` antes de passar ao componente), código, PDF/CSV/Verificar |
| Painel — download | `src/app/admin/relatorio/emitidos/[rid]/[formato]/route.ts` | `requirePainelAccess` (401/403); papel ADMIN; `companyId` da sessão obrigatório em `obterArquivo` | GESTOR, rid de outra empresa ou formato inválido = **404** (mesma resposta de "não existe"); grava `RELATORIO_FISCALIZACAO_BAIXADO` com `recordAuditDedup` (janela de 2 min — recarga/gerenciador de download não afogam a trilha) |
| Painel — trilha | `src/app/admin/relatorio/page.tsx`, `AuditTrail.tsx` | Painel | Rótulos `RELATORIO_FISCALIZACAO_EMITIDO`/`_REVOGADO`/`_BAIXADO` em `ACTION_LABELS`; `_EMITIDO` e `_REVOGADO` entram no filtro padrão da trilha impressa (`DEFAULT_ACTIONS`); `_BAIXADO` é evento de acesso e fica fora do padrão. Para GESTOR, os três eventos são omitidos da trilha (o `detail` traz o código e o total de casos — ver §7) |
| Público — `/verificar` | `src/app/verificar/page.tsx`, `FormularioCodigo.tsx`, `VerificarShell.tsx` | Qualquer pessoa, sem login | Campo único; normaliza o código e redireciona para `/verificar/<código>`; não consulta o banco; `noindex` |
| Público — `/verificar/<código>` | `src/app/verificar/[codigo]/page.tsx` | Qualquer pessoa | `force-dynamic`; **rate limit 30/min por origem + 600/min global** (`rateLimitBySource("verificar", clientKey())`); resposta **uniforme** "Código não encontrado" para inválido e inexistente; selo "Documento autêntico" / "Emissão revogada em dd/mm/aaaa"; dados da emissão (empresa + CNPJ completo, período, emitido em, emitido por, total de casos, **só o tipo** do solicitante); três SHA-256 com copiar. Desvio documentado: o App Router não permite a uma página definir status HTTP, então "Muitas consultas" sai como página amigável com **200**, não 429 |
| Público — verificador local | `src/app/verificar/[codigo]/VerificadorArquivo.tsx` | Qualquer pessoa | Client component: o visitante escolhe o PDF/CSV, o navegador calcula SHA-256 (`crypto.subtle.digest`) e compara com `pdfHash`/`csvHash`; **nada é enviado** (sem fetch/upload; CSP `connect-src 'self'` continua) |

## 5. Regras de negócio

- **Emissão exige termo v9 ou posterior** (`termoAutorizaRelatorio`:
  `^v(\d+)$` com número ≥ 9). Empresas com v6–v8 (todas de teste) ou sem
  versão são recusadas com `TERMO_SEM_CLAUSULA_8`; não há caminho de
  "autorização escrita" (decisão 1). `autorizacao` no banco é sempre
  `"TERMO_V9"`.
- **Período** em dias `AAAA-MM-DD` (horário de Brasília, deslocamento fixo
  −03:00), inclusivo; início ≤ fim; fim não pode ser futuro. **Período sem
  casos não é erro**: emite com `totalCasos = 0` (atesta a existência do
  canal — canais e datas de criação, situação da conta, nº de avaliadores,
  versão/data do termo continuam no snapshot).
- **Datas por caso só por dia**; tempos em horas (1ª resposta) e dias
  (encerramento) inteiros — nunca minutos (decisão 3).
- **Protocolo anonimizado**: `AB12-CD34-EF` por HMAC/HKDF (§2). O protocolo
  real não entra no snapshot, no documento nem nos artefatos.
- **Código público** `FS-XXXXX-XXXXX-XXXXX-XXXXX`; `normalizarCodigo` aceita
  minúsculas, espaços, pontos, sem hífens e sem prefixo; a rota `/verificar`
  aceita o que o humano digitou.
- **Hashes**: `conteudoHash` = SHA-256 do JSON canônico (impresso no PDF em
  todas as páginas e na 1ª linha do CSV); `pdfHash`/`csvHash` = SHA-256 dos
  bytes gravados (um arquivo não pode conter o próprio hash — por isso ficam
  só na `/verificar`). PDF com `CreationDate/ModDate = emitidoEm` e
  `producer/creator` fixos.
- **Emissão atômica**: registro + evento `RELATORIO_FISCALIZACAO_EMITIDO`
  (ator SYSTEM, "Backoffice — Digital Logic") na mesma `$transaction`.
- **Revogação** com motivo obrigatório (≤ 300 chars); grava `revogadoEm` +
  `revogadoMotivo` + `RELATORIO_FISCALIZACAO_REVOGADO`; não apaga o
  registro; `/verificar` passa a mostrar "Emissão revogada em …"; painel e
  backoffice riscam a linha. Só o backoffice revoga (`companyId` restringe).
- **Solicitante e destinatário** (texto livre até 300 chars, digitados pela
  operadora) ficam **só no backoffice**: nunca vão para o painel, para o DTO
  público nem para o `detail` da trilha (que traz só o tipo).
- **Retenção do registro de emissão**: 5 anos após a emissão, mesmo após o
  encerramento do contrato (decisão 5) — o registro contém só metadados +
  nome/CNPJ da empresa e é a evidência do que a operadora entregou. Consta
  em `docs/politica-retencao.md`, `/retencao`, Privacidade §6, DPA A8.6.

## 6. Modelo de dados

`RelatorioFiscalizacao` (`prisma/schema.prisma`): `id`, `companyId`,
`codigo` (único), `emitidoEm`, `periodoInicio/Fim`, `solicitanteTipo`
(`ORGAO_FISCALIZADOR` | `EMPRESA`), `solicitante`, `destinatario`,
`baseLegal`, `autorizacao` (`TERMO_V9`), `termosVersao`, `totalCasos`,
`conteudoJson`, `conteudoHash`, `pdfHash`, `csvHash`, `pdf` (Bytes), `csv`
(Bytes), `revogadoEm`, `revogadoMotivo`; relação `Company.relatoriosFiscalizacao`;
índice `[companyId, emitidoEm]`. Sem `onDelete: Cascade` (é trilha da
operadora). Nada nesta tabela vem de campo cifrado.

## 7. Limites honestos

- **Encerramento derivado da trilha.** A data de encerramento é o 1º
  `STATUS_CHANGED` cujo `detail` casa exatamente com
  `"<rótulo> → <rótulo>"` para CONCLUIDA/ARQUIVADA
  (`transicoes.ts`, rótulos de `src/lib/constants.ts`). Se um rótulo mudar,
  transições antigas deixam de ser reconhecidas (o caso aparece como não
  encerrado; o painel já tem a mesma fragilidade). Alternativa futura:
  coluna `Report.closedAt`.
- **`_BAIXADO` fora do filtro padrão da trilha impressa.** É evento de
  acesso; aparece só quando o auditor marca "todas" (como `REPORT_VIEWED` e
  `ATTACHMENT_DOWNLOADED`). `_EMITIDO` e `_REVOGADO` entram por padrão.
- **Trilha e GESTOR.** O `detail` de `_EMITIDO` traz o código público e o
  total de casos; um GESTOR bloqueado pela triagem que visse esse evento
  poderia visitar `/verificar/<código>` e comparar totais. Por isso a página
  do relatório omite os eventos `RELATORIO_FISCALIZACAO_*` para quem não é
  ADMIN — coerente com a decisão 2 (`page.tsx`). Um ADMIN bloqueado num caso
  vê a listagem e o total (aceito na decisão 2; ver
  `docs/triagem-conflito.md` §8).
- **`/verificar` sem Turnstile.** Rota pública nova, só leitura, código de
  100 bits não enumerável, rate limit por origem + teto global; o excesso
  responde 200 com página amigável (limitação do App Router), não 429.
- **CNPJ completo na `/verificar`** (decisão 4): dado público da PJ; a página
  não expõe solicitante, destinatário nem casos.
- **Rate limit em memória** (`src/lib/auth/ratelimit.ts`): por processo; reinício
  zera contadores. Suficiente para uma rota de leitura.
- **`Bytes` no SQLite**: PDF/CSV ficam no `prod.db` (dezenas/centenas de KB
  por emissão); o backup já cobre. Volume esperado é baixo (emissões
  pontuais).
- **Nome da empresa e solicitante são texto livre digitado pela operadora**
  e vão para o PDF/CSV em campos rotulados — a responsabilidade de não
  escrever ali algo indevido é da operadora (o canário só cobre o que vem
  do banco de casos).

## 8. Checklist de deploy

1. `git status` limpo na VPS; backup (`backup-farolseguro.sh`).
2. **Schema**: `git diff` do `prisma/schema.prisma` deve mostrar só a tabela
   `RelatorioFiscalizacao` + relação em `Company` (adição; `db push` cria a
   tabela sem aviso de perda).
3. `docker compose build` e, antes de subir, conferir que `pdf-lib` entrou
   na imagem. Atenção: `pdf-lib`, `pako` e `@pdf-lib/*` são JS puro e o
   webpack do Next os **empacota dentro de um chunk do servidor** — eles NÃO
   aparecem em `.next/standalone/node_modules` (só ficam lá os externos como
   `@prisma`, `argon2`, `sharp`). Conferência certa, dentro da imagem:
   `docker compose run --rm --entrypoint sh app -c 'grep -l Helvetica-Bold
   .next/server/chunks/*.js'` deve listar pelo menos um chunk (no build local
   de 16/08: `chunks/6041.js`, ~420 KB, com as fontes padrão embutidas).
   Sem o chunk a emissão falharia em runtime ao renderizar o PDF.
4. `APP_ENCRYPTION_KEY` presente (o anonimizador deriva a chave dela; a
   emissão lança erro claro se faltar).
5. Após subir: emitir um relatório de teste numa empresa v9 pelo backoffice,
   abrir o PDF, `shasum -a 256 relatorio-verificacao-<código>.pdf` bate com
   `/verificar/<código>`; revogar o teste com motivo "teste de deploy".

## Ressalvas do check de segurança (16/08/2026) e tratamento

- Dedupe do `RELATORIO_FISCALIZACAO_BAIXADO` agora casa também o `detail`
  (código + formato): PDF e CSV, ou relatórios distintos, geram linhas
  próprias na trilha; a janela de 2 min só colapsa o duplo clique.
- `obterArquivo` e `revogarRelatorio` exigem `companyId` (painel: o da
  sessão; backoffice: o da URL) — sem escopo por empresa não há leitura.
- União `Proibidos` de `selecao.ts` ampliada com `billingEmail`,
  `billingPhone`, `token` e os campos `asaas*`.
- `pdf.ts` usa também `qrcode` (dependência pré-existente, MIT) para o QR
  do link de verificação.
- Página "Muitas consultas" e "Código não encontrado" respondem HTTP 200
  (limitação de páginas do App Router); o texto é o sinal.
- Rate limit por origem depende do `cf-connecting-ip`: a VPS só aceita
  80/443 dos ranges da Cloudflare (docker-firewall, auditoria 16/08).
- Registrado, de design: código anonimizado de 40 bits pode colidir entre
  casos da mesma empresa (probabilidade ~n²/2⁴¹); o motivo da revogação vai à
  trilha visível ao ADMIN da empresa.
- Pendente: teste de integração das rotas/actions (IDOR, GESTOR → 404).

