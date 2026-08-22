# Análise de Concorrência — SaaS de Canal de Denúncias (Compliance/Integridade)

> Documento de pesquisa de mercado para orientar o MVP de um canal de denúncias brasileiro.
> Foco regulatório: Lei 14.457/2022 (nova CIPA / assédio), Lei Anticorrupção 12.846/2013, NR‑1 (riscos psicossociais, fiscalização a partir de 26/05/2026), Lei 14.611/2023 (igualdade salarial).
> Data da pesquisa: julho/2026. Método: WebSearch + WebFetch. Concorrente-referência: clickCompliance.

---

## 1. Resumo executivo

O mercado brasileiro de canais de denúncia é maduro e competitivo, dominado por alguns players estabelecidos (Contato Seguro, clickCompliance, SafeSpace, Aliant, Ouvidor Digital, Compliasset). Principais conclusões da pesquisa:

- **Convergência de features:** todos os concorrentes já oferecem multicanal (web, app, WhatsApp, telefone), anonimato com protocolo, dashboards e — cada vez mais — assistente de IA para triagem/acolhimento do relato. IA deixou de ser diferencial e virou tabela de entrada.
- **Preços 100% opacos:** nenhum concorrente publica valores. Todos operam no modelo "agende uma demonstração" com preço sob medida por porte e módulos. **Não encontrei nenhum preço público** em toda a pesquisa — isso é, em si, uma oportunidade de diferenciação.
- **Gatilho de mercado forte e datado:** a fiscalização da NR‑1 (riscos psicossociais) começa em **26/05/2026**, criando urgência de compra em massa, especialmente em PMEs que ainda não têm canal — exatamente o público-alvo do negócio.
- **Dores recorrentes dos usuários finais (denunciantes):** desconfiança sobre anonimato real, ausência de retorno/feedback ("a denúncia some"), medo de retaliação e formulários longos. Dados citados pelos próprios fornecedores: 48,5% não denunciam por medo de retaliação/demissão; 77,7% preferem não se identificar.
- **Dores dos clientes (empresas):** implementação complexa (integração com GRO/PGR), foco dos grandes players em médias/grandes empresas, e — no ReclameAqui — reclamações de **demora e ausência de resolução** (ver seção 3).

**Tese de posicionamento sugerida:** um canal de denúncias **simples, com preço transparente, onboarding em minutos e conformidade NR‑1/14.457 "out of the box"**, mirando o vazio de PMEs pressionadas pelo prazo de maio/2026 — onde os incumbentes são caros, opacos e voltados a enterprise.

---

## 2. Análise dos concorrentes

> Observação de preço: para **todos** os concorrentes abaixo, os valores **não são públicos**. Confirmei via WebSearch/WebFetch que operam por cotação sob demanda. Onde escrevo "não divulgado", significa que a pesquisa não retornou preço — não que ele inexista.

### 2.1 clickCompliance — concorrente-referência
- **Site:** https://clickcompliance.com/
- **Posicionamento:** "primeiro ERP de Compliance do Brasil"; plataforma modular; melhor custo-benefício; #1 LegalTech pela 100 Open Startups (2 anos); nota 4,6/5 no Capterra.
- **Modelo:** 7 módulos que funcionam juntos ou isolados — Canal de Denúncias, Treinamentos, Compliance Bot (IA), Canal de Privacidade (LGPD), Governança de Documentos, Processos de Compliance, Calendário Regulatório.
- **Funcionalidades do canal de denúncias:**
  - Acesso multicanal: **voz (telefone 24/7 com IA OpenAI), WhatsApp (texto e áudio), portal web customizável, e‑mail**.
  - **Anonimato "100%"** — declara não coletar IP, localização ou dados pessoais; protocolo único mesmo para relatos anônimos.
  - Gestão de casos: trilha de investigação independente, prazos, notificações, notas privadas/compartilhadas, **chat anônimo com o denunciante**, documentação final.
  - **IA:** classificação automática do relato (assédio, corrupção etc.), roteamento por risco, priorização de casos críticos, perguntas contextuais, 20+ idiomas.
  - Segurança: login Azure/Google, SSL, antivírus em anexos, pentests, trilha de auditoria, backups, LGPD.
  - Dashboards customizáveis (volume, status, classificação, tempo médio de resolução) e relatórios exportáveis.
- **Planos (nomes, sem valores):** **Standard** (customização visual, classificações, times de tratamento, roteamento) e **Enterprise** (acesso via API, workflow completo, números dedicados de voz/WhatsApp).
- **Onboarding:** demonstração gratuita, treinamento online, suporte dedicado (chat/e‑mail/telefone), helpdesk.
- **Clientes citados:** Fórmula 1, Banco Inter, Odebrecht, BS2, Subway, Panasonic, Usiminas, Unimed, Médicos Sem Fronteiras.
- **Pontos negativos relatados (avaliações Capterra):** falta de exportação Excel para todos os relatórios administrativos; integração com outras ferramentas poderia ser melhor; usabilidade da área administrativa; módulo regulatório/de formulários limitado; **um cliente relatou que o disparo de links por WhatsApp para colaboradores externos, prometido na venda, não funcionou como prometido**.
- **Preço:** **não divulgado** (sob demonstração).

### 2.2 Contato Seguro
- **Sites:** https://www.contatoseguro.com.br/ e https://canaldaetica.com.br/
- **Posicionamento:** líder de volume/experiência — desde 2008, +3.000 organizações, presença em +50 países. Forte marca de conteúdo ("Anuário", blog canaldaetica). Diferencial humano marcante.
- **Funcionalidades:** canal 24/7 via site, app, WhatsApp (IA generativa "ARI" — Assistente de Relato Inteligente, contratação **opcional**), e **atendimento telefônico mediado por psicólogos-ouvidores** treinados. Site 100% customizável. Acompanhamento por protocolo com anonimato.
- **Diferencial:** ênfase no acolhimento humano (psicólogos) — relevante para pauta de saúde mental/NR‑1.
- **Preço:** **não divulgado**.

### 2.3 SafeSpace
- **Sites:** https://safe.space/ e https://safe.space/solucoes/canal-de-denuncias
- **Posicionamento:** "canal de denúncias inteligente para RH e Compliance" — foco explícito em cultura + conformidade legal (NR‑1, Lei 14.457/22, Lei 14.611/23), com IA e atendimento humanizado.
- **Funcionalidades:** assistente de IA **"Sonia"** que acolhe e contextualiza o relato com **apenas 4 perguntas** (vs. ~17 dos canais tradicionais — argumento direto contra formulários longos). Triagem, classificação e direcionamento de relatos fora de escopo. Módulos adicionais: treinamentos, canal de escuta, gestão de documentos, registro de conflito de interesses.
- **Diferencial:** UX do relato reduzida (4 perguntas) — melhor conversão de denunciantes.
- **Preço:** **não divulgado**.

### 2.4 Aliant
- **Site:** https://www.aliant.com.br/
- **Posicionamento:** empresa full-service de Ética, Compliance e ESG/GRC; +20 anos, +3.000 clientes.
- **Funcionalidades / portfólio:** Canal de Denúncias, Due Diligence, Monitoramento, Testes de Integridade e serviços gerenciados de compliance. Mais próxima de consultoria + tecnologia do que de SaaS puro.
- **Preço:** **não divulgado**.
- **Voz do cliente (22/08/2026):** três depoimentos em vídeo (Brasanitas, Casas Bahia, Amaggi) analisados em
  `concorrencia-aliant-depoimentos.md` — o que retém é atendimento no mesmo dia, SLA cumprido e tratativa do
  protocolo de ponta a ponta dentro da ferramenta (motivo de um deles ter trocado de fornecedor); a dor
  pós-implantação é adesão, resolvida com cronograma de divulgação entregue pelo fornecedor (G8).
- **Site, todas as páginas (22/08/2026):** `concorrencia-aliant-site.md` — venda assistida pura (um CTA ~70×,
  formulário de 9 campos obrigatórios, sem preço/teste/demo; "para quem está começando" depende de
  "aprovação da proposta comercial"); higiene fraca (`<title>` "Home" em todas, Lorem Ipsum em 5 páginas,
  políticas em HTTP 500, blog parado desde 08/2025, contraste 2,29:1 nos botões); copy legal que afirma
  conformidade. O que aproveitar: bifurcação começar × trocar, passos com ação e tempo, página de
  migração, lei por artigo em duas colunas.

### 2.5 Ouvidor Digital
- **Site:** https://ouvidordigital.com.br/
- **Posicionamento:** GRC + canal de denúncias com ênfase em **operação independente** (neutralidade que dá confiança ao denunciante) e ouvidoria.
- **Funcionalidades:** canal de denúncias confidencial, sistema de ouvidoria, registro/acompanhamento via WhatsApp com gestão web, gestão de treinamentos e **"Compliance Assist"** (assistente de IA para dúvidas sobre políticas).
- **Preço:** **não divulgado**.

### 2.6 Compliasset (portfólio Evertec Brasil)
- **Site:** https://www.compliasset.com/
- **Posicionamento:** software GRC "all-in-one", forte em **mercado de capitais, instituições de pagamento, fundos de pensão** e PMEs reguladas.
- **Funcionalidades do canal:** relato anônimo ou identificado; campos de detalhamento, localidade e departamento do denunciado; anexos; gestão por protocolo, status e responsáveis; categorização por tipo de irregularidade; timeline de tratamento; customização com a marca da empresa. Também oferece **Canal de Privacidade (LGPD)** separado.
- **Argumento de venda:** "denúncias internas respondem por 57% da descoberta de fraudes".
- **Preço:** **não divulgado**.

### 2.7 e-Ética (eetica.br) — CONCORRENTE DIRETO ⚠️
> Adicionado em 27/07/2026 a partir de capturas do site (Lucas, em
> /Volumes/arquivos/farolseguro/analise-concorrencia/). É o player mais
> próximo do posicionamento do FarolSeguro encontrado até aqui.

- **Posicionamento:** "Ética que protege. Tecnologia que simplifica!" — tom
  humanizado ("Canal de Acolhimento", "pessoas não cabem em um protocolo"),
  moderno, mirando empresas de todos os portes. Âncoras legais iguais às
  nossas: Lei 14.457/2022, NR-1 e LGPD aparecem na home e no FAQ.
- **Produto (pelo site):** dashboard administrativo com indicadores e
  gráficos; três perfis — Administrador (gestão completa, usuários e
  permissões), **Comitê de Ética com visão restrita ao próprio departamento**
  e Usuário/Colaborador (registro anônimo, acompanhamento, chat). Menciona
  **"IA aplicada ao Compliance"** e aparenta ter app mobile (mockup no site).
- **Go-to-market:** "Agendar demonstração" em todos os CTAs — **sem preço
  público e sem trial self-serve**. Blog de conteúdo (NR-1, 14.457, LGPD,
  assédio) com todos os posts datados de 20/05/2026 (produção em lote,
  SEO recente); newsletter; pedido de avaliações no Google.
- **Fundadores:** "+35 anos de vivência corporativa" como credencial.
- **Preço:** não publicado no site, mas há uma COTAÇÃO REAL: em 27/07/2026 a
  e-Ética ligou para a Econew (23 colaboradores) oferecendo o serviço por
  **R$ 650/mês** — 11x o preço único do FarolSeguro à época (R$ 59; hoje
  R$ 147, ainda ~4,4x mais barato) na mesma faixa.
  Primeiro dado concreto de preço de concorrente em toda a pesquisa; confirma
  a ordem de grandeza estimada e a força do nosso posicionamento de preço.
  (Também mostra que eles prospectam PMEs pequenas por telefone.)

**Leitura estratégica para o FarolSeguro:**
1. A tese central segue de pé: nem o concorrente direto mais moderno publica
   preço nem oferece ativação imediata. Preço público + trial self-serve
   continuam sendo o nosso contraste mais defensável.
2. A visão por departamento do "Comitê de Ética" deles é estática
   (permissão); a nossa triagem de conflito de interesse é **automática e por
   conteúdo** (nome/setor citados no relato) — argumento de venda direto.
3. "IA aplicada ao Compliance" deles vs. nossa posição: não usamos IA externa
   sobre relatos **por privacidade** — transformar em argumento, não em
   lacuna.
4. Eles investem em SEO/conteúdo e prova social (Google Reviews). Nossos
   ativos equivalentes são /base-legal e /diagnostico; avaliações Google
   entram quando houver clientes.
5. A monitorar: se publicarem preço ou self-serve, o nosso diferencial de
   transparência precisa já estar consolidado (SEO + marca).

### 2.8 Outros players identificados (menor presença / a monitorar)
- **BCompliance&Law** (https://www.bcompliance.com.br/) — canal de denúncias + ouvidoria + canal LGPD num só ambiente; comunica explicitamente foco em **pequenas e médias empresas** e NR‑1.
- **Anonify** (blog.anonify.com.br) — plataforma de canal de denúncia com posicionamento de confiabilidade/anonimato.
- **MOBI Ouvidoria** (mobiouvidoriasst.com.br) — canal de denúncias + **gestão psicossocial voltada à NR‑1** (nicho SST).
- **"legalbone":** **não confirmado.** A busca não retornou nenhum fornecedor brasileiro de canal de denúncias com esse nome. Pode não existir, ter presença online mínima ou operar sob outro nome. Registro isso como não verificado.

---

## 3. Reclamações e críticas encontradas (com fontes)

> **Limitação de método (transparência):** as páginas do **ReclameAqui bloqueiam scraping** — a tentativa de `WebFetch` na URL de uma reclamação específica da Contato Seguro retornou **HTTP 403 Forbidden**. Portanto, os dados de ReclameAqui abaixo vêm **dos resumos/snippets dos resultados de busca (WebSearch)**, não do conteúdo integral das páginas. Trato os números como indicativos, não auditados.

### 3.1 Reclamações específicas por fornecedor (via ReclameAqui, dados de busca)
- **Contato Seguro:** perfil com **17 reclamações**, **100% respondidas**, mas **0% resolvidas**, tempo médio de resposta ~**8 dias e 12 horas**; sem reputação consolidada (menos de 10 avaliadas). Existe reclamação intitulada **"Há 7 meses esperando uma resposta"**. A empresa se defende argumentando que só é responsável por **receber e encaminhar** a denúncia ao comitê de ética do cliente — a **investigação e o retorno são responsabilidade da empresa denunciada**. Fontes: https://www.reclameaqui.com.br/empresa/contato-seguro/ ; https://www.reclameaqui.com.br/contato-seguro/ha-7-meses-esperando-uma-resposta_ar78GTtF7lLlAGFd/ (página não acessível diretamente — 403).
- **SafeSpace (SafeSpace Tecnologias):** perfil ainda **não verificado**, **2 reclamações**, **0% respondidas** (2 aguardando resposta), sem reputação. **Ressalva importante:** grande parte do ruído em torno do nome "SafeSpace" no ReclameAqui refere-se a **um golpe não relacionado** ("Facebook Safe Space"/PerfectPay), não ao SaaS de compliance. Fonte: https://www.reclameaqui.com.br/empresa/safespace-tecnologias/
- **clickCompliance:** **não encontrei página própria da clickCompliance no ReclameAqui.** Os resultados "Click" no ReclameAqui referem-se a **outras empresas homônimas** (varejo/cursos), sem relação com o SaaS de compliance. Não há, portanto, reclamações confirmadas de ReclameAqui atribuíveis à clickCompliance.
- Não encontrei páginas relevantes de ReclameAqui para **Aliant, Ouvidor Digital ou Compliasset** nas buscas realizadas.

### 3.2 Críticas de produto (avaliações Capterra — clickCompliance)
Fonte: https://www.capterra.com/p/189691/ClickCompliance/ e https://www.capterra.co.uk/reviews/189691/clickcompliance
- Falta exportação Excel para todos os relatórios administrativos (só o analítico).
- Integrações com outras ferramentas poderiam ser melhores.
- Usabilidade da **área administrativa** poderia ser maior (feature-heavy).
- Módulo regulatório/de formulários limitado.
- **Gap entre venda e entrega:** cliente relatou que disparo de links por WhatsApp para colaboradores externos, prometido na captação, não funcionou.

### 3.3 Críticas estruturais do mercado (por que canais de denúncia falham)
Fontes: https://canaldaetica.com.br/blog/3-coisas-colaboradores-perdem-confianca-canal-denuncias/ ; https://ouvidordigital.com.br/blog/medo-denunciar-cultura-integridade-empresas/ ; https://safe.space/conteudo/por-que-canais-de-denuncias-precisam-ser-atualizados ; https://exame.com/carreira/assedio-no-trabalho-quase-metade-dos-profissionais-nao-denunciam-por-medo-de-demissao/ ; https://ouvidordigital.com.br/blog/canal-de-denuncias-anonimo/
- **Anonimato "de fachada":** quando o canal é gerido internamente (RH/TI da própria empresa), o denunciante teme que administradores acessem metadados (IP, horário) e identifiquem a origem. Percepção de parcialidade derruba o uso.
- **Medo de retaliação:** **48,5%** dos que sofreram assédio moral não denunciam por medo de retaliação/demissão (Exame).
- **Ausência de feedback / "a denúncia some":** falta de retorno, investigação superficial ou demora reforçam a sensação de inutilidade e criam "cultura do silêncio". Canais externos chegam a receber até **6x mais** denúncias que soluções internas.
- **Formulários longos:** canais tradicionais fazem ~17 perguntas; isso reduz conclusão do relato (argumento da própria SafeSpace, que reduz para 4).
- **Baixa adesão sem divulgação:** sem campanhas e treinamento recorrente, o uso cai com o tempo.

### 3.4 Críticas comerciais / de mercado
Fontes: https://canaldaetica.com.br/blog/quanto-custa-canal-de-denuncias-empresarial-roi-compliance/ ; https://blog.bcompliance.com.br/2025/08/28/canal-denuncias-para-pequenas-e-medias-empresas/ ; https://canaldaetica.com.br/blog/nr-1-para-pequenas-empresas-guia-simplificado/
- **Preço opaco:** nenhum fornecedor publica valores — comprador precisa passar por demo/vendas para ter cotação. Fonte de atrito para PME.
- **Implementação complexa:** "não é só abrir um formulário" — exige integração com GRO/PGR, segurança jurídica; "não amadurece em poucas semanas". Barreira para pequenas empresas.
- **Foco enterprise:** grandes players priorizam médias/grandes empresas; PMEs (MEI/ME/EPP) ficam mal servidas justamente na largada da fiscalização NR‑1.

> **Nota sobre preços:** conforme instruído, **não inventei valores**. Em nenhuma fonte encontrei preço público de qualquer concorrente. A única referência quantitativa de custo/benefício foi uma **fórmula de ROI** (não um preço): `ROI = (economia com multas evitadas + redução de absenteísmo − custo do canal) ÷ custo do canal × 100`, com menção de que IA pode reduzir o tempo de apuração em ~70%.

---

## 4. Gaps identificados

| # | Gap | Evidência (seção 3) |
|---|-----|---------------------|
| G1 | **Preço não transparente** — atrito e desconfiança, especialmente para PME. | 3.4 |
| G2 | **Anonimato tecnicamente frágil / não comprovável** ao denunciante. | 3.3 |
| G3 | **Ausência de feedback ao denunciante** — casos "somem", sem SLA de retorno. | 3.1 (0% resolvidas; "7 meses"), 3.3 |
| G4 | **Onboarding/implementação complexo** — inviável para pequenas empresas em poucas semanas. | 3.4 |
| G5 | **Formulários longos** derrubam a conclusão do relato. | 3.3 |
| G6 | **Conformidade NR‑1/14.457 não é "plug-and-play"** — falta amarração com riscos psicossociais/PGR e trilha de evidência pronta para fiscalização (prazo 26/05/2026). | 3.4 |
| G7 | **PMEs mal servidas** — incumbentes miram enterprise. | 3.4 |
| G8 | **Baixa adesão pós-implantação** por falta de divulgação/engajamento. | 3.3 |
| G9 | **Relatórios/exportação e administração pesados** (crítica direta ao líder). | 3.2 |
| G10 | **Gap venda × entrega** (features prometidas que não funcionam). | 3.2 |
| G11 | **Falta de neutralidade percebida** quando gerido internamente. | 3.3 |

---

## 5. Soluções propostas para o MVP (priorizadas)

> Stack alvo: aplicação web MVP em **TypeScript/Node.js**. Priorização: **P0** = essencial para lançar e vender contra o gatilho NR‑1; **P1** = diferencial competitivo forte no curto prazo; **P2** = evolução.

### P0 — Essenciais para o lançamento

- **P0.1 — Anonimato verificável por design (resolve G2, G11)**
  Não coletar IP, user-agent nem geolocalização no fluxo de denúncia; separar fisicamente/logicamente o store de identidade (quando o denunciante opta por se identificar) do conteúdo do relato. Exibir ao denunciante, na própria tela, um selo/explicação de "o que NÃO coletamos" e um resumo técnico verificável. Implementável: rota de denúncia sem middlewares de tracking, hashing de protocolo, criptografia de anexos em repouso.

- **P0.2 — Protocolo + caixa de retorno com SLA (resolve G3)**
  Cada relato gera protocolo + senha; denunciante acompanha status e troca mensagens anônimas com o comitê (chat por protocolo). **SLA configurável com contador visível** ("prazo de primeira resposta: X dias") e lembretes automáticos ao gestor quando o prazo se aproxima. Ataca diretamente o "0% resolvidas / 7 meses" do líder de mercado. Node.js: cron/queue para lembretes, estados de caso, thread por protocolo.

- **P0.3 — Formulário curto e guiado (resolve G5)**
  Fluxo de 3–5 perguntas essenciais (o quê, onde, quem, quando, evidência), com categorização assistida em vez de campos longos. Bate de frente com o "17 perguntas". Implementável sem IA no MVP (árvore de decisão); IA opcional depois.

- **P0.4 — Onboarding self-service em minutos + preço transparente (resolve G1, G4, G7)**
  Cadastro self-service: empresa cria conta, personaliza logo/cores, gera um **link público + QR code** do canal em minutos, sem depender de vendas. **Tabela de preços pública por porte/nº de colaboradores** no site — o maior diferencial contra 100% dos concorrentes opacos. Node: multi-tenant simples, subdomínio/slug por empresa, tema white-label.

- **P0.5 — Kit de conformidade NR‑1 / Lei 14.457 embutido (resolve G6)**
  Categorias de relato pré-mapeadas para assédio moral/sexual e riscos psicossociais; **trilha de auditoria imutável** (log append-only) e **relatório de conformidade exportável (PDF/CSV)** pronto para apresentar em fiscalização. Amarração com o marco de 26/05/2026 como argumento de venda. Node: modelo de eventos append-only, geração de PDF (ex.: pdfkit).

- **P0.6 — Segurança de base (transversal)**
  Criptografia em trânsito e repouso, MFA para gestores, RBAC (comitê de ética vs. admin), antivírus/validação de anexos, backups. Requisito de credibilidade mínimo para competir.

### P1 — Diferenciais de curto prazo

- **P1.1 — Multicanal WhatsApp (resolve G7, paridade competitiva)**
  Recebimento de denúncia via WhatsApp (API oficial) com o mesmo motor de protocolo. Cobre trabalhadores sem e‑mail corporativo — dor citada até em falha do líder (G10). Node: webhook do WhatsApp Cloud API.

- **P1.2 — IA de triagem e classificação (resolve G5, G9)**
  Classificação automática do relato por tipo/risco, sugestão de prioridade e roteamento ao responsável. Manter **opcional e auditável** (revisão humana), evitando o "gap venda×entrega". Node + LLM via API.

- **P1.3 — Neutralidade como serviço / ouvidoria assistida (resolve G11, G2)**
  Opção de operação com camada externa/independente (mesmo que humano no loop via parceiro), comunicada ao denunciante — replica o argumento de que canal externo recebe até 6x mais relatos.

- **P1.4 — Painel de exportação leve (resolve G9)**
  Exportação Excel/CSV de TODOS os relatórios (não só analítico) — corrige crítica direta ao líder. Dashboards enxutos (volume, status, tempo médio, categorias).

- **P1.5 — Kit de divulgação/adesão (resolve G8)**
  Geração automática de cartazes/QR, e‑mail de lançamento e lembretes periódicos de campanha para o RH. Barato de fazer, aumenta uso (métrica que o cliente valoriza).

### P2 — Evolução

- **P2.1 — Acolhimento humano/psicossocial** (parceria com psicólogos-ouvidores) para competir com Contato Seguro na pauta saúde mental/NR‑1.
- **P2.2 — Módulos adjacentes:** Canal de Privacidade (LGPD), gestão de treinamentos, conflito de interesses, gestão de documentos — expandindo para o modelo "suíte" dos incumbentes.
- **P2.3 — API pública e integrações** (Office 365/Google Workspace/BI) — hoje é diferencial "Enterprise" dos concorrentes.
- **P2.4 — Multi-idioma** para clientes com operação internacional.

---

## 6. Sugestões de posicionamento / diferenciais para a landing page

1. **Preço transparente na home** — "Veja quanto custa, sem falar com vendedor." É o diferencial mais barato e mais alto-impacto: 100% dos concorrentes escondem preço.
2. **Urgência NR‑1 datada** — "Sua empresa está pronta para a fiscalização da NR‑1 em 26 de maio de 2026?" com contador regressivo e checklist de conformidade (assédio + riscos psicossociais). Converte medo regulatório em ação.
3. **Foco explícito em PME** — "Canal de denúncias para pequenas e médias empresas, no ar em minutos." Ocupa o espaço que os grandes ignoram.
4. **Anonimato que você pode verificar** — "Não registramos IP, localização nem identidade. Veja como." Transparência técnica vira confiança do denunciante.
5. **Promessa de retorno (anti-'a denúncia some')** — "Toda denúncia recebe protocolo e resposta com prazo." Ataca o ponto mais fraco do líder de mercado (0% resolvidas / "7 meses esperando").
6. **Relato em menos de 2 minutos** — contra os "17 campos" dos canais tradicionais.
7. **Prova social + segurança** — selos de LGPD, criptografia, MFA; depoimentos; e um comparativo honesto "nós vs. canais tradicionais" destacando preço público, onboarding self-service e SLA de retorno.
8. **Conformidade como entregável, não promessa** — "Relatório de conformidade pronto para o auditor" (Lei 14.457/2022, NR‑1, Lei 12.846/2013).

---

## Fontes consultadas

- https://clickcompliance.com/ · https://clickcompliance.com/en/modules/whistleblowing-channel/ · https://clickcompliance.com/agende-demonstracao/
- https://www.capterra.com/p/189691/ClickCompliance/ · https://www.capterra.co.uk/reviews/189691/clickcompliance
- https://www.contatoseguro.com.br/ · https://canaldaetica.com.br/ · https://canaldaetica.com.br/blog/quanto-custa-canal-de-denuncias-empresarial-roi-compliance/ · https://canaldaetica.com.br/blog/3-coisas-colaboradores-perdem-confianca-canal-denuncias/ · https://canaldaetica.com.br/blog/nr-1-para-pequenas-empresas-guia-simplificado/
- https://safe.space/ · https://safe.space/solucoes/canal-de-denuncias · https://safe.space/conteudo/por-que-canais-de-denuncias-precisam-ser-atualizados
- https://www.aliant.com.br/
- https://ouvidordigital.com.br/ · https://ouvidordigital.com.br/blog/canal-de-denuncias-anonimo/ · https://ouvidordigital.com.br/blog/medo-denunciar-cultura-integridade-empresas/
- https://www.compliasset.com/ · https://www.compliasset.com/funcionalidades/canal-de-denuncias-para-programas-de-compliance/
- https://www.bcompliance.com.br/ · https://blog.bcompliance.com.br/2025/08/28/canal-denuncias-para-pequenas-e-medias-empresas/ · https://mobiouvidoriasst.com.br/ · https://blog.anonify.com.br/
- https://www.reclameaqui.com.br/empresa/contato-seguro/ · https://www.reclameaqui.com.br/contato-seguro/ha-7-meses-esperando-uma-resposta_ar78GTtF7lLlAGFd/ (403 — não acessível diretamente) · https://www.reclameaqui.com.br/empresa/safespace-tecnologias/
- https://exame.com/carreira/assedio-no-trabalho-quase-metade-dos-profissionais-nao-denunciam-por-medo-de-demissao/

_Limitações: preços não são públicos para nenhum concorrente (nenhum valor foi inventado); páginas de reclamação do ReclameAqui bloqueiam acesso direto (HTTP 403), então os dados de reclamações vêm de resumos de busca, não do conteúdo integral. WebSearch é restrito a resultados dos EUA, o que pode ter limitado alguns achados locais. "legalbone" não foi confirmado como fornecedor existente._
