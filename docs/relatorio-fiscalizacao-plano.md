# Plano — Relatório de conformidade emitido pela plataforma à fiscalização

> **IMPLEMENTADO em 16/08/2026 — ver `docs/relatorio-fiscalizacao.md`.**

> Plano de implementação elaborado em 16/08/2026 a partir do parecer jurídico
> (`docs/revisao-juridica/parecer-2026-08-16.md`, §3.5) e da cláusula 8 do
> Termo v9. Decisões da seção 6 tomadas em 16/08/2026; implementação autorizada
> na mesma data. Cada passo da seção 7 é um commit.

## 0. Leitura de contexto (o que condiciona o desenho)

- Termo v9, cláusula 8 (`docs/termo-de-adesao.md`, linhas 73–77): autoriza a CONTRATADA a disponibilizar "relatórios eletrônicos de verificação" à auditoria fiscal, órgãos reguladores ou à própria contratante, com "única e exclusivamente metadados", "chave pública de validação de integridade" e vedação de conteúdo/depoimentos/dados pessoais/anexos. O 8.1 diz "quando essa funcionalidade estiver disponível" — não é preciso mexer no termo (evita v10).
- Parecer 16/08 §3.5 e matriz de riscos (`docs/revisao-juridica/parecer-2026-08-16.md`, linhas 73–78 e 97–105): base legal art. 7º II / art. 11 II "a" ou art. 7º VI; mitigação exigida = "bloquear no código a exportação de qualquer campo de texto livre; só contadores e timestamps".
- Ponto crítico de LGPD encontrado: a cláusula 8 só existe no **v9**. Empresas que aceitaram v6/v7/v8 (`Company.termsVersion`) **não** deram essa autorização prévia. O fluxo precisa tratar isso (ver §6).
- Tensão com a triagem de conflito (`docs/triagem-conflito.md` §6/§8): hoje nenhuma superfície do painel deixa um avaliador bloqueado inferir a existência do caso "por números". O relatório da plataforma, por requisito, traz 100% dos casos — se ficar visível no painel a qualquer usuário, um avaliador bloqueado compara totais e infere. Tratado em §4 e §6.

---

## 1. Mapa do que já existe e será reutilizado

| Peça | Arquivo / função | Como será usada |
|---|---|---|
| Modelo de caso e trilha | `prisma/schema.prisma` — `Report` (só metadados: `protocol`, `category`, `status`, `channelId`, `isAnonymous`, `createdAt`, `updatedAt`), `Message` (`sender`, `createdAt`), `Attachment` (`createdAt`, `size`), `AuditLog` (`action`, `reportId`, `createdAt`, `detail`), `Channel` (`slug`, `name`, `createdAt`), `Company` (`name`, `cnpj`, `status`, `termsVersion`, `termsAcceptedAt`, `createdAt`) | Fonte do snapshot, via seleção Prisma restrita (§3). Campos `*Enc`, `bodyEnc`, `identityEnc`, `filename`, `incidentDate`, `accessPasswordHash`, `screeningInfoEnc` ficam fora por construção. |
| Trilha de auditoria | `src/lib/audit.ts` → `recordAudit`, `recordAuditDedup` | Evento `RELATORIO_FISCALIZACAO_EMITIDO` (ator SYSTEM, rótulo "Backoffice — Digital Logic") e `RELATORIO_FISCALIZACAO_BAIXADO` (dedup) no download pelo painel. |
| Relatório atual do painel | `src/app/admin/relatorio/page.tsx` (KPIs, tempo de 1ª resposta = `createdAt` → 1ª `Message` ADMIN; tempo até conclusão = 1º `STATUS_CHANGED` cujo `detail` termina com `statusLabel("CONCLUIDA")`; `fmtDuration`; `ACTION_LABELS`), `src/app/admin/relatorio/csv/route.ts` (`csvField`, `fmtDateTime`, BOM + `;` + CRLF) | Regras de cálculo copiadas para o módulo novo (não importar da page: ela lê `detail` da trilha e filtra por triagem — o módulo novo não filtra). `ACTION_LABELS` ganha as duas ações novas para o rótulo aparecer na trilha do painel. |
| Triagem | `src/lib/caso/screening.ts` → `isBlockedForAdmin`, `parseBlockedIds` | **Não** usada no módulo do relatório (é o ponto: 100% dos casos). Usada só no painel para decidir quem vê a listagem de emissões (§4/§6). |
| Backoffice | `src/lib/auth/backoffice.ts` → `isBackofficeSession`; `src/app/backoffice/empresas/[id]/actions.ts` (padrão `requireBackoffice`, `backTo(companyId, flag)`, `recordAudit` com `actorType: "SYSTEM", actorLabel: "Backoffice"`); `src/app/backoffice/empresas/[id]/page.tsx` (cards + `MSGS`); `src/middleware.ts` (`backofficeBloqueadoPorHost` — 404 no domínio público, cobre também route handlers sob `/backoffice`) | A emissão nasce como card + server action nessa página; download por route handler sob `/backoffice/empresas/[id]/relatorios/[rid]/`. |
| Painel (empresa) | `src/lib/auth/session.ts` → `requireCompanyAccess` (páginas) e `requirePainelAccess` (route handlers, 401/403 sem redirect); `AdminShell` (`active="none"` no relatório) | Listagem das emissões no `/admin/relatorio` e rotas de download. |
| Geração de PDF/CSV | **Não há lib de PDF**. PDF hoje é `window.print()` (`src/app/admin/relatorio/PrintButton.tsx`, `@media print` em `globals.css`). CSV é montado à mão em `csv/route.ts`. `qrcode` já está nas deps (`src/app/admin/divulgacao/cartaz/page.tsx`) | CSV: reaproveitar `csvField`/formato. PDF: nova dependência local (§3, decisão). QR do link `/verificar/<código>` pode ir no PDF via `QRCode.toBuffer` (PNG) — já é dependência. |
| Códigos não enumeráveis | `src/lib/protocol.ts` (`ALPHABET` de 32 chars sem ambiguidade, `randomChars` privado); `src/lib/auth/token.ts` (`newToken`, `tokenKey`) | Código público: mesmo alfabeto, 20 chars (100 bits). Exportar `randomChars` (mudança aditiva) ou copiar o alfabeto para o módulo novo. |
| Chave/derivação | `src/lib/caso/crypto.ts` (`getKey` privado; APP_ENCRYPTION_KEY), `src/lib/auth/backoffice.ts` (padrão HKDF com `hkdfSync` da APP_ENCRYPTION_KEY + info) | O módulo do relatório **não importa `crypto.ts`**. Para o HMAC do protocolo anonimizado, deriva-se uma chave própria via HKDF (`info = "relatorio-fiscalizacao/protocolo"`) num arquivo pequeno e auditável, sem `decrypt`. |
| Rate limit / origem | `src/lib/auth/ratelimit.ts` → `rateLimitBySource`; `src/lib/auth/client-key.ts` → `clientKey` (permitido fora de `src/app/c/**`) | `/verificar/[codigo]`: limite por origem (ex.: 30/min) + teto global (600/min). |
| URL pública | `src/lib/public-url.ts` → `publicBaseUrl` | URL do canal (`/c/<slug>`) e do `/verificar/<código>` dentro do PDF. |
| Marca/razão social | `src/lib/brand.ts` → `BRAND.legalName`, `BRAND.legalCnpj`, `BRAND.domain` | Cabeçalho/rodapé do PDF ("emitido por Digital Logic Desenvolvimento de Software Ltda, CNPJ …"). |
| Padrão de teste com banco descartável | `test/asaas-webhook.test.ts` (SQLite temporário + `prisma db push`, `node --import tsx --test`) | Base do teste de integração do módulo. |
| Componentes | `src/components/CopyField.tsx` | Copiar código/hash na `/verificar` e no painel. |

---

## 2. Mudanças de schema (só adições)

```prisma
// Emissão de relatório de verificação à fiscalização (Termo v9, cl. 8).
// Guarda o artefato exato entregue (PDF/CSV) e o snapshot canônico de
// metadados que o originou; nada aqui vem de campo cifrado.
model RelatorioFiscalizacao {
  id              String    @id @default(cuid())
  companyId       String
  codigo          String    @unique   // código público de verificação (20 chars, alfabeto de protocol.ts)
  emitidoEm       DateTime  @default(now())
  periodoInicio   DateTime
  periodoFim      DateTime
  solicitanteTipo String              // "ORGAO_FISCALIZADOR" | "EMPRESA"
  solicitante     String              // identificação (ex.: "AFT — SRTb/PR, ofício nº …" ou "Empresa — nome/e-mail")
  destinatario    String              // a quem o documento foi entregue
  baseLegal       String              // texto fixo gravado na emissão (Termo v9 cl. 8; LGPD art. 7º II/VI, art. 11 II "a")
  autorizacao     String              // "TERMO_V9" ou "AUTORIZACAO_ESCRITA:<referência>" (empresas pré-v9)
  termosVersao    String?             // Company.termsVersion no momento
  totalCasos      Int
  conteudoJson    String              // snapshot canônico (só metadados)
  conteudoHash    String              // sha256(conteudoJson) — impresso no PDF/CSV
  pdfHash         String              // sha256 dos bytes do PDF — exibido em /verificar
  csvHash         String
  pdf             Bytes
  csv             Bytes
  revogadoEm      DateTime?
  revogadoMotivo  String?

  company Company @relation(fields: [companyId], references: [id])
  @@index([companyId, emitidoEm])
}
```
E em `Company`: `relatoriosFiscalizacao RelatorioFiscalizacao[]`.

> **Aplicado em 16/08/2026 (passo 1):** o schema acima está em
> `prisma/schema.prisma` (só adição: tabela nova + relação em `Company`).
> Checklist do próximo deploy: o `git diff` do schema na VPS deve mostrar
> apenas essas adições; o `db push` do start cria a tabela sem aviso de
> perda. Diferença em relação ao esboço: `autorizacao` é sempre `"TERMO_V9"`
> (decisão 1) e o comentário do período registra a semântica por dia.

Notas: sem `onDelete: Cascade` (é trilha da operadora); `Bytes` vira BLOB no SQLite (PDF de dezenas/centenas de KB — o backup do `prod.db` já cobre); `db push` cria a tabela sem aviso de perda. Não se altera `Report` (data de encerramento é derivada da trilha, como já faz o painel).

---

## 3. Módulos novos (caminho e responsabilidade)

Diretório único, isolado e auditável: **`src/lib/relatorio-fiscalizacao/`**

| Arquivo | Responsabilidade |
|---|---|
| `selecao.ts` | Whitelist Prisma: `SELECAO_CASO`, `SELECAO_MENSAGEM` (`sender`, `createdAt`), `SELECAO_ANEXO` (`createdAt`, `size`), `SELECAO_TRANSICAO` (AuditLog `STATUS_CHANGED`: `reportId`, `createdAt`, `detail`), `SELECAO_EMPRESA`, `SELECAO_CANAL` — todos com `satisfies Prisma.ReportSelect` etc. Mais **asserções de tipo** que quebram o `next build`/`tsc` se um campo proibido entrar: `type Proibidos = "descriptionEnc" \| "locationEnc" \| "witnessesEnc" \| "evidenceEnc" \| "identityEnc" \| "screeningInfoEnc" \| "accessPasswordHash" \| "incidentDate" \| "bodyEnc" \| "filename" \| "mime" \| "email" \| "name" \| "sector"`; `type SemProibidos<T> = Extract<keyof T, Proibidos> extends never ? true : never; const _ok: SemProibidos<typeof SELECAO_CASO> = true;` (idem para as demais). Também tipos de saída (`CasoMeta`, `Snapshot`) definidos **sem nenhum campo string livre**: strings só em enums (`category`/`status` conferidos contra `CATEGORY_VALUES`/`STATUS_VALUES`), hashes hex e ISO datas. |
| `transicoes.ts` | Único arquivo que toca `AuditLog.detail`: `parseTransicaoStatus(detail): {de, para} \| null` a partir dos rótulos de `constants.ts` (formato `"${label} → ${label}"` de `src/app/admin/denuncias/[id]/actions.ts:85`). Devolve códigos de status, nunca o texto. |
| `anonimizacao.ts` | `protocoloAnonimizado(protocol)`: HMAC-SHA256 com chave derivada por HKDF da `APP_ENCRYPTION_KEY` (info fixa), truncado a 10 chars hex, formatado `AB12-CD34-EF`. Estável entre emissões (o auditor consegue cruzar dois relatórios), irreversível (60 bits de protocolo não são força-brutáveis sem a chave). Não importa `crypto.ts`. |
| `snapshot.ts` | `montarSnapshot(companyId, periodo, agora)`: consulta com as seleções acima; **sem** filtro por `screeningBlockedIds` (100% dos casos, inclusive stand-by); calcula por caso: código anonimizado, categoria, status, abertura (dia), 1ª resposta (ms), encerramento (1º `STATUS_CHANGED` → CONCLUIDA/ARQUIVADA), nº mensagens (denunciante/equipe), nº anexos; agregados: total, por status, por categoria, por unidade (contagem), médias/medianas de 1ª resposta e conclusão, % respondidas em 7 dias, casos abertos no fim do período; existência: canal(is) desde `Channel.createdAt`, URLs, `Company.status`, nº de avaliadores, versão/data do termo. Termina chamando `assertSomenteMetadados(snapshot)`. |
| `guarda.ts` | `assertSomenteMetadados(x)`: percorre o objeto e só aceita folhas number/boolean/null, datas ISO, códigos anonimizados (regex), valores de `CATEGORY_VALUES`/`STATUS_VALUES`, slugs (`^[a-z0-9-]+$`) e um pequeno enum de chaves conhecidas. Qualquer outra string lança `ErroConteudoNaoPermitido`. É a barreira em runtime (fail-closed) — cobre bug futuro em `snapshot.ts`. Nome da empresa e do solicitante entram só depois, no `documento.ts`, em campos explicitamente rotulados. |
| `documento.ts` | `montarDocumento(snapshot, cabecalho)`: modelo intermediário neutro (`{titulo, secoes: [{titulo, paragrafos, tabelas}]}`) — a **única entrada** dos dois renderizadores. Inclui os textos fixos (base legal, "o que este relatório não contém", método de anonimização, como verificar), o código e o `conteudoHash`. |
| `canonico.ts` | `jsonCanonico(snapshot)` (chaves ordenadas, sem espaços) e `sha256Hex`. |
| `pdf.ts` | `renderPdf(documento, {codigo, urlVerificacao, qrPng}) → Uint8Array` com **pdf-lib** (ver decisão abaixo): A4, fontes padrão Helvetica/Helvetica-Bold (WinAnsi cobre acentuação pt-BR; evitar "→", usar "->"), quebra de página manual, rodapé com "página X de Y", código e `conteudoHash` em todas as páginas, `setCreationDate/ModificationDate = emitidoEm`, `producer/creator` fixos (bytes reprodutíveis). |
| `csv.ts` | `renderCsv(documento)`: linhas de cabeçalho (`Código de verificação;…`, `Hash do conteúdo;…`, `Emitido em;…`, `Verificação;<url>`), depois blocos de agregados e a tabela por caso. Mesmo dialeto do CSV atual (BOM, `;`, CRLF, `csvField`). |
| `codigo.ts` | `gerarCodigo()` (20 chars, alfabeto sem ambiguidade, `FS-XXXXX-XXXXX-XXXXX-XXXXX`), `normalizarCodigo(input)` (maiúsculas, remove espaços/hífens, aceita sem prefixo), `codigoValido(regex)`. |
| `emissao.ts` | `emitirRelatorio({companyId, periodo, solicitanteTipo, solicitante, destinatario, autorizacao})`: valida (empresa existe; `termsVersion === "v9"` **ou** `autorizacao` escrita informada), monta snapshot → documento → PDF/CSV, hashes, código, grava `RelatorioFiscalizacao` + `recordAudit(RELATORIO_FISCALIZACAO_EMITIDO)` numa `prisma.$transaction`; `revogarRelatorio(id, motivo)`; `buscarPorCodigoPublico(codigo)` → só campos públicos (`{codigo, empresaNome, cnpj (mascarado ou não — decisão), periodo, emitidoEm, totalCasos, conteudoHash, pdfHash, csvHash, revogadoEm, solicitanteTipo}`), sem `solicitante`/`destinatario`. |
| `index.ts` | Reexporta a API pública do módulo. |

**Como o bloqueio estrutural é garantido (quatro camadas, independentes):**
1. **Seleção Prisma whitelist + asserção de tipo** (`selecao.ts`) — o TypeScript recusa compilar se um campo proibido entrar no `select`; sem `select` explícito o Prisma retornaria tudo, por isso toda consulta do módulo passa por essas constantes.
2. **Isolamento de import** — o diretório não importa `@/lib/crypto`, `@/lib/screening`, nem `@/lib/reports`; o teste estático (§5, T2) falha se aparecer `decrypt`, `crypto`, `descriptionEnc`, `bodyEnc`, `identityEnc`, `filename`, etc. em qualquer arquivo do diretório (exceção controlada: `detail` só em `transicoes.ts`).
3. **Guarda de runtime** (`guarda.ts`) — o snapshot é validado por forma antes de virar documento; string fora do vocabulário → erro, emissão abortada.
4. **Teste canário fim a fim** (§5, T1) — relatos, mensagens, notas, identidade e nomes de anexo com sentinelas únicas; PDF (streams inflados), CSV, JSON e documento não podem contê-las, e o protocolo real não pode aparecer.

**Decisão da lib de PDF (recomendação):** `pdf-lib` — JS puro (sem binário nativo, funciona no `node:22-alpine` sem mudar o `Dockerfile`), sem rede, deps mínimas (`pako`, `tslib`, `@pdf-lib/standard-fonts`, `@pdf-lib/upng`), entra no trace do `output: "standalone"` por import estático, permite fixar datas/produtor (bytes reprodutíveis) e embutir PNG (QR). Alternativa: `pdfkit` (fluxo de texto automático e manutenção mais ativa, porém mais pesado e baseado em streams). Descartados: Chromium/puppeteer (peso), `@react-pdf/renderer` (peso), serviço externo (proibido). Fonte: padrão Helvetica; opcionalmente embutir Besley/Archivo em TTF (`public/fonts/`) com `@pdf-lib/fontkit` para manter a identidade — decisão do dono (§6).

**Sobre o hash "dentro" do PDF:** um arquivo não pode conter o próprio hash. O PDF/CSV trazem o **código** e o **hash do conteúdo** (`conteudoHash` = SHA-256 do JSON canônico); a página `/verificar` mostra os três: `conteudoHash`, `pdfHash` e `csvHash`, e o auditor confere o arquivo recebido pelo hash do arquivo (ou pelo verificador no navegador, §4).

**Superfícies (rotas) novas:**

| Caminho | Responsabilidade |
|---|---|
| `src/app/backoffice/empresas/[id]/relatorios/actions.ts` | `emitirRelatorioFiscalizacao(formData)`, `revogarRelatorioFiscalizacao(formData)` — `requireBackoffice`, validação, chama `emissao.ts`, `backTo(companyId, "relatorio-emitido")`. |
| `src/app/backoffice/empresas/[id]/relatorios/[rid]/[formato]/route.ts` | Download (`pdf` \| `csv`) dos bytes gravados; sessão do backoffice; `Content-Disposition` com `relatorio-verificacao-<codigo>.pdf`. |
| `src/app/backoffice/empresas/[id]/page.tsx` | Card "Relatório à fiscalização" (formulário) + card "Emissões" (histórico com downloads, link `/verificar`, revogar). |
| `src/app/admin/relatorio/page.tsx` | Card `no-print` "Relatórios emitidos pela plataforma" (lista + downloads) e `ACTION_LABELS` novos. |
| `src/app/admin/relatorio/emitidos/[rid]/[formato]/route.ts` | Download pelo painel: `requirePainelAccess`, `companyId` bate, papel ADMIN (decisão §6), `recordAuditDedup(RELATORIO_FISCALIZACAO_BAIXADO)`. |
| `src/app/verificar/page.tsx` | Formulário GET simples: digitar o código → redireciona para `/verificar/<código>`. `robots: noindex`. |
| `src/app/verificar/[codigo]/page.tsx` | Verificação pública (server component, `force-dynamic`), rate limit por origem, `notFound()`-like uniforme para código inexistente/inválido. |
| `src/app/verificar/[codigo]/VerificadorArquivo.tsx` | Client component: o usuário escolhe o arquivo local, `crypto.subtle.digest("SHA-256")` no navegador, compara com `pdfHash`/`csvHash`. Nada é enviado (CSP `connect-src 'self'` continua; não há fetch). |
| `docs/relatorio-fiscalizacao.md` | Documentação técnica no padrão de `docs/triagem-conflito.md` (garantias, onde no código, como auditar em 2 minutos com `grep`). Atualizar `docs/triagem-conflito.md` §8 (o "relatório oficial em discussão" passou a existir) e `CLAUDE.md` (regra: módulo `relatorio-fiscalizacao` nunca importa `crypto.ts`). |

---

## 4. Fluxos (UX)

**Backoffice — `/backoffice/empresas/[id]`, card "Relatório à fiscalização (Termo v9, cl. 8)"**
1. O card abre com um aviso curto: "Só metadados; 100% dos casos, inclusive os bloqueados pela triagem; a emissão fica na trilha da empresa e visível no painel dela."
2. Se `termsVersion !== "v9"`, faixa âmbar: "Esta empresa aceitou o termo vX, sem a cláusula 8 — informe a autorização escrita" e o campo "Autorização da contratante (referência)" vira obrigatório.
3. Campos: Período (início/fim, default = criação do canal → hoje), Solicitante (select: Órgão fiscalizador / Própria empresa), Identificação do solicitante (texto), Destinatário (texto), checkbox "Confirmo que a solicitação está amparada na cláusula 8 / autorização registrada".
4. Botão `btn-beacon` "Emitir relatório". A action valida, emite e volta com `?msg=relatorio-emitido&rid=…`.
5. O `notice` mostra: código de verificação (com `CopyField`), links "Baixar PDF" / "Baixar CSV" e o link `/verificar/<código>`.
6. Card "Emissões" lista as anteriores: data, período, solicitante, total, código, downloads, "Revogar" (com motivo) — revogada aparece riscada e a `/verificar` passa a dizer "Revogado".
7. Tudo em pt-BR, tabelas no estilo já usado na página (`table-wrap`), sem novo shell.

**Painel da empresa — `/admin/relatorio`, card "Relatórios emitidos pela plataforma"**
1. Card `no-print` abaixo do cabeçalho: explica que a Digital Logic pode emitir, a pedido da fiscalização ou da empresa, um relatório verificável de metadados (cl. 8), e que cada emissão fica na trilha.
2. Tabela: emitido em, período, solicitante (tipo), código, "PDF" / "CSV" / "Verificar".
3. Sem emissões: "Nenhum relatório emitido pela plataforma até agora."
4. Trilha do relatório passa a rotular `RELATORIO_FISCALIZACAO_EMITIDO` / `_BAIXADO`.
5. Visibilidade condicionada ao papel ADMIN (decisão §6) — GESTOR vê só o parágrafo explicativo.

**Público — `/verificar/<código>`** (visual coerente com a identidade farol: fundo navy profundo com feixe âmbar suave, tipografia Besley/Archivo já do layout, "selo" de resultado grande; `prefers-reduced-motion` respeitado; contraste AA)
1. Sem login, sem tracking, `noindex`; código normalizado (aceita maiúsc./minúsc., com ou sem hífens).
2. Resultado em destaque: "Documento autêntico" (âmbar) / "Código não encontrado" (neutro, mesma resposta para inválido e inexistente) / "Emissão revogada em dd/mm/aaaa".
3. Bloco de dados: empresa (razão social + CNPJ), período coberto, emitido em, emitido por Digital Logic (CNPJ), total de casos, solicitante (só o tipo).
4. Bloco "Integridade": `conteudoHash` (impresso no PDF), `pdfHash`, `csvHash` — monoespaçado, com copiar.
5. "Conferir o arquivo que você recebeu": seletor de arquivo; o hash é calculado no navegador; resultado "confere / não confere" — texto deixa claro que nada é enviado.
6. Rodapé: o que o relatório contém/não contém, link para `/termos#8`, `/privacidade`, e-mail do encarregado (`BRAND.privacyEmail`).
7. Rate limit por origem: excedeu → "Muitas consultas, aguarde um minuto" (429).
8. `/verificar` (sem código): campo único "Código de verificação" + botão, no mesmo visual.

---

## 5. Testes (`test/`, `node --import tsx --test`)

- **T1 `test/relatorio-fiscalizacao-canario.test.ts`** (SQLite temporário, padrão do `asaas-webhook.test.ts`; `APP_ENCRYPTION_KEY` de teste): semeia empresa, 2 admins, canal, ~6 casos com sentinelas únicas cifradas em descrição/local/testemunhas/evidências/identidade, mensagens (denunciante e equipe), notas internas, anexo com `filename` sentinela, `incidentDate` sentinela; um caso com `screeningBlockedIds` = todos os admins (stand-by); transições de status na trilha. Emite. Afirma: nenhuma sentinela em `conteudoJson`, `JSON.stringify(documento)`, CSV, e no PDF **com streams FlateDecode inflados** (`zlib.inflateSync` sobre cada `stream…endstream`); protocolo real ausente; código anonimizado presente e estável (mesma entrada → mesmo código; empresa diferente não altera — HMAC global); `totalCasos` conta o caso em stand-by; contagens por categoria/status; 1ª resposta e conclusão calculadas; `conteudoHash === sha256(conteudoJson)`; `pdfHash === sha256(pdf)`; PDF começa com `%PDF`; a linha do `AuditLog` `RELATORIO_FISCALIZACAO_EMITIDO` existe com `companyId` certo; a emissão falha para empresa `termsVersion: "v8"` sem `autorizacao`.
- **T2 `test/relatorio-fiscalizacao-fonte.test.ts`** (estático): lê `src/lib/relatorio-fiscalizacao/*.ts` e falha se qualquer arquivo importar `@/lib/crypto`, `./crypto`, `@/lib/reports`, `@/lib/screening`, ou contiver `decrypt`, `descriptionEnc`, `locationEnc`, `witnessesEnc`, `evidenceEnc`, `identityEnc`, `screeningInfoEnc`, `bodyEnc`, `filename`, `incidentDate`, `accessPasswordHash`; `detail` permitido apenas em `transicoes.ts`. Também garante que nenhum arquivo em `src/app/verificar/**` importa `prisma` diretamente fora de `buscarPorCodigoPublico` (a página só vê o DTO público).
- **T3 `test/relatorio-fiscalizacao-guarda.test.ts`**: `assertSomenteMetadados` aceita um snapshot válido e lança ao injetar uma string livre em qualquer profundidade; enum fora de `CATEGORY_VALUES` lança.
- **T4 `test/verificacao-codigo.test.ts`**: `gerarCodigo` (comprimento, alfabeto, 1.000 gerações sem colisão), `normalizarCodigo` (espaços, hífens, minúsculas, prefixo), `buscarPorCodigoPublico` devolve só o DTO (sem `solicitante`/`destinatario`/bytes) e `null` para inexistente; revogado sinalizado.
- **T5 (tipo)**: a asserção `SemProibidos` em `selecao.ts` é verificada pelo `npm run build`; documentar no teste T2 um "canário de compilação" (comentário mostrando que adicionar `descriptionEnc: true` quebra o build).
- Manual antes do deploy: `docker compose build` local para confirmar que `pdf-lib` entra no standalone; abrir o PDF gerado num leitor; `shasum -a 256` bate com `/verificar`.

---

## 6. Riscos e decisões — DECIDIDAS em 16/08/2026 (Lucas: "vai com as recomendações")

1. **Empresas pré-v9 (sem cláusula 8)** — DECIDIDO 16/08 (Lucas): as empresas com termo v6–v8 são todas de teste; não há caminho de "autorização escrita". A emissão exige `Company.termsVersion === "v9"` (ou posterior); para as demais o backoffice recusa com aviso. O campo `autorizacao` do schema fica fixo em "TERMO_V9".
2. **Quem vê a listagem/download no painel** — DECIDIDO: só papel ADMIN vê listagem e downloads; GESTOR vê apenas o parágrafo explicativo. Registrar em docs/triagem-conflito.md.: só papel ADMIN (recomendado) ou todos? Mesmo com protocolos anonimizados por HMAC, o total e as datas de abertura permitem a um avaliador bloqueado inferir a existência de um caso vedado — o relatório contradiz por natureza a promessa "não infere por números" da triagem (`docs/triagem-conflito.md` §6). Alternativa mais estrita: painel mostra a emissão sem o PDF (o documento vai à empresa por outro meio). Registrar a escolha em `docs/triagem-conflito.md`.
3. **Granularidade das datas por caso** — DECIDIDO: dia (sem hora); tempos em horas/dias.: dia (recomendado, reduz reidentificação por horário) vs. data/hora (o parecer fala em "data/hora"). Tempos de resposta em horas/dias, nunca minutos.
4. **CNPJ da empresa na `/verificar`** — DECIDIDO: exibir completo (dado público da PJ).: exibir completo (é dado público da PJ) ou só razão social.
5. **Retenção do registro de emissão** — DECIDIDO: 5 anos após a emissão, mesmo após encerramento do contrato; constar na Privacidade §6, no DPA e na Política de Retenção.: manter `RelatorioFiscalizacao` por 5 anos mesmo após encerramento do contrato (é a evidência do que a operadora entregou; contém só metadados e nome da empresa) — precisa constar na Política de Privacidade §6 / DPA e na futura "Política de Retenção e Descarte" (pendência do parecer). Não há hoje fluxo de exclusão de empresa; documentar a exceção.
6. **Revogação** — DECIDIDO: manter, com motivo obrigatório; /verificar mostra "Revogado em".: manter (recomendado — erro de emissão, período errado) com motivo, ou tornar as emissões imutáveis.
7. **Fonte no PDF** — DECIDIDO: Helvetica padrão (sem embutir TTF).: Helvetica padrão (zero risco, sem arquivos) vs. embutir Besley/Archivo (identidade; +TTF no repositório e `@pdf-lib/fontkit`).
8. **`pdf-lib` vs. `pdfkit`** — DECIDIDO: pdf-lib.: `pdf-lib` está estável mas sem release desde 2021; `pdfkit` é mais mantido, porém maior. Ambos locais e sem nativo. Recomendo `pdf-lib`; se preferir `pdfkit`, muda só `pdf.ts`.
9. **Riscos técnicos**: (a) o `detail` de `STATUS_CHANGED` é texto com rótulos — se um rótulo em `constants.ts` mudar, encerramentos antigos deixam de ser reconhecidos (o painel já tem essa fragilidade; alternativa futura: coluna `Report.closedAt`); (b) `RELATORIO_GERADO` do painel e o novo evento têm nomes parecidos — usar sempre `RELATORIO_FISCALIZACAO_*`; (c) o `db push` na subida cria a tabela — conferir o diff antes do deploy (regra do CLAUDE.md); (d) `/verificar` é rota pública nova no domínio — sem Turnstile (só leitura, código de 100 bits, rate limit por origem).
10. **Texto do Termo 8.1** ("quando essa funcionalidade estiver disponível") pode ficar como está; ajustar só numa próxima revisão jurídica (evita v10 agora).

---

## 7. Passos de implementação (um commit cada, em ordem)

| # | Passo | Estimativa |
|---|---|---|
| 1 | Schema: `RelatorioFiscalizacao` + relação em `Company`; comentário no schema; `prisma generate` local; nota no `docs/runbook`/checklist de deploy sobre o diff. | P (~30 min) |
| 2 | `src/lib/relatorio-fiscalizacao/selecao.ts` (whitelists + asserções de tipo) e `transicoes.ts` (parser de `STATUS_CHANGED`). | P–M (~1 h) |
| 3 | `anonimizacao.ts` (HKDF + HMAC truncado), `codigo.ts` (gerar/normalizar), `canonico.ts` (JSON canônico + sha256); exportar `randomChars`/`ALPHABET` de `protocol.ts` se optar por reuso. | P (~45 min) |
| 4 | `guarda.ts` (`assertSomenteMetadados`) + teste T3. | P (~45 min) |
| 5 | `snapshot.ts` (consultas + agregados) + primeira versão do teste T1 só sobre o snapshot (canários e caso em stand-by). | M (~2 h) |
| 6 | Teste estático T2 (isolamento de imports/tokens proibidos). | P (~30 min) |
| 7 | `documento.ts` (modelo neutro + textos fixos: base legal, "não contém", método, como verificar) e `csv.ts`; T1 estende para CSV/documento. | M (~1,5 h) |
| 8 | Dependência `pdf-lib` (`npm install`, lockfile) + `pdf.ts` (layout A4, paginação, rodapé com código/hash, QR via `qrcode`); T1 estende para PDF com inflate dos streams; `docker compose build` local para validar o standalone. | M–G (~3 h) |
| 9 | `emissao.ts` (`emitirRelatorio` em transação + auditoria, `revogar`, `buscarPorCodigoPublico`) + `index.ts`; T1 cobre emissão, hashes, auditoria e a regra pré-v9; T4. | M (~1,5 h) |
| 10 | Backoffice: `relatorios/actions.ts`, route de download `[rid]/[formato]`, cards na página da empresa (formulário, aviso pré-v9, histórico, revogar), `MSGS`. | M (~2 h) |
| 11 | Painel: card em `/admin/relatorio` (papel ADMIN), route de download com `requirePainelAccess` + `recordAuditDedup`, `ACTION_LABELS` novos. | M (~1,5 h) |
| 12 | Público: `/verificar` (formulário) e `/verificar/[codigo]` (rate limit por origem, resultado, integridade, `VerificadorArquivo.tsx` com Web Crypto), CSS no `globals.css` seguindo `docs/diretrizes-frontend.md` (navy + âmbar, reduced-motion, AA). | M–G (~3 h) |
| 13 | Documentação: `docs/relatorio-fiscalizacao.md` (garantias, "auditar em 2 minutos"), atualizar `docs/triagem-conflito.md` §8, `CLAUDE.md` (regra do módulo), Política de Privacidade §6 (retenção do registro de emissão) e `docs/auditoria-seguranca` se aplicável. | P (~1 h) |
| 14 | Revisão final: `npm test`, `npm run build`, diff do schema, emissão de ponta a ponta em dev (PDF aberto, `shasum` conferido na `/verificar`); deploy só com pedido explícito. | P (~45 min) |

Total aproximado: 2,5–3 dias de trabalho, com os passos 5, 8 e 12 como os maiores.
