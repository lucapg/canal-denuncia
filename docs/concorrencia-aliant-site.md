# Aliant — o site canaldedenuncias.com.br: layout, copy e o que aproveitar

> Levantamento de 22/08/2026. Escopo: as **23 páginas** do `page-sitemap.xml`
> (texto, HTML e CSS do tema baixados), capturas de tela em desktop (1180×769)
> e mobile (390×844) pelo portal de navegador, e os **84 posts** do blog
> caracterizados por sitemap (não lidos). Duas análises independentes (copy e
> arquitetura; layout e sistema visual) foram cruzadas com as capturas; os
> achados marcados com **✓** foram conferidos diretamente na fonte (HTML, CSS,
> resposta HTTP ou renderização) nesta data. Complementa
> `analise-concorrencia.md` §2.4 e `concorrencia-aliant-depoimentos.md`.

> **Uso interno.** Inteligência competitiva para decisões de produto e
> copy. Nada daqui vai para anúncio, landing, deck ou conversa de venda:
> citar fragilidade de concorrente em material externo é denegrição
> (art. 195 da LPI), e as citações de depoimento vêm de transcrição
> automática, não conferida no áudio — fora daqui, só paráfrase.

## 1. Resumo em uma tela

- **É um site de venda assistida, não de produto.** Um único CTA — "Falar com
  um especialista" / "Solicitar contato" — aparece ~70 vezes em 23 páginas e
  todos os caminhos desembocam num formulário HubSpot de **9 campos
  obrigatórios** ✓ (nome, e-mail corporativo, telefone, nível hierárquico, área
  de atuação, empresa, nº de funcionários, "o que você deseja?", mensagem).
  Zero preço, zero teste, zero demo em todo o site. A menor faixa de
  funcionários é "Até 199" ✓: a PME não é segmentada.
- **"Para quem está começando" promete autonomia, mas não é self-service** ✓:
  o passo 1 dos "3 passos" diz "Com a aprovação da proposta comercial,
  enviaremos para você um e-mail com os dados de acesso". O botão preenchido
  (primário) da home é o "Quero avançar"; "Estou começando" é o botão vazado —
  o design empurra para o tíquete maior.
- **Força real:** assinatura cromática forte (roxo `#420080` + verde neon
  `#00F71D`), segmentação por maturidade em dois cliques, prova de enterprise
  (logos Magalu/LATAM/Embraer/BNDES…, "+3.000 empresas", "25 anos", "Pró-Ética
  6 vezes"), 11 edições de pesquisa própria — toda gateada por formulário — e
  depoimentos em vídeo com nome e cargo.
- **Fraquezas objetivas:** duas tags `<title>` em cada página, a primeira
  "Home" ✓ (é o que o navegador mostra em todas as abas); **Lorem Ipsum** no
  FAQ e nos cards de blog das 5 páginas de módulo ✓; Política de Privacidade e
  Uso de Cookies em **HTTP 500** ✓ — em quem vende "Canal LGPD"; 9 páginas
  órfãs/rascunho indexáveis; blog parado desde **07/08/2025** ✓; depoimento
  das Casas Bahia duplicado e atribuído à Amaggi ✓; **12 `<h1>`** na home ✓;
  botões verdes com texto branco a **2,29:1** ✓ (falha AA); Bootstrap
  carregado duas vezes ✓ (~690 KB de CSS) e hero em PNG de **1,29 MB** ✓, sem
  `lazy`/`srcset`/WebP ✓; GTM + Dreamdata + Clearbit na home ✓ (Clearbit
  identifica a empresa pelo IP) atrás de um banner de cookies que não
  condiciona script nenhum.
- **Copy legal no lado errado da nossa régua:** "Com a Aliant, você fica em
  conformidade em poucos minutos", "Evite sanções", NR-01 e Lei 12.846 como
  itens que o canal "cumpre". É o que o mercado faz — e o que decidimos não
  fazer (`docs/trafego/copy-sem-parecer-juridico.md`).
- **O que aproveitar, em ordem de retorno/esforço:** (1) bifurcação
  "primeiro canal × já tenho e quero trocar" na 2ª dobra; (2) passos com nome
  de ação e tempo, do lado da empresa; (3) página para quem troca de
  fornecedor; (4) lei citada por artigo em duas colunas "a norma diz / o
  produto registra"; (5) faixa de números verificáveis; (6) card de saída
  pós-FAQ com contato real; (7) checklist de normas com hedge; (8) um acento
  por título, sempre a mesma cor. Detalhes na §5.

## 2. Mapa do site

**Navegação (header):** Logo · Soluções ▾ (*Para quem está começando*, *Para
quem precisa avançar*) · Canais ▾ (*Canal de Denúncias* → a própria home — o
produto-núcleo não tem página; *Acolhimento*, *Emergências*, *Ouvidoria*,
*LGPD*, *CIPA – Lei 14457/22*) · Estatísticas · Clientes · Conteúdos (→ `/blog/`)
· botão "Solicitar contato". Há **dois headers e dois rodapés** em produção
(©2026 BeAliant × ©2025 Aliant/ICTS), resto da migração de tema.

| Página | Papel no funil | H1 | CTA | Palavras |
|---|---|---|---|---|
| `/` | consciência → consideração | "Canal de Denúncias completo do essencial ao avançado" | Falar com um especialista (+ Estou começando / Quero avançar) | 575 |
| `para-quem-esta-comecando` | consideração → conversão | "…para quem está começando, sem complicações" | Falar com um especialista + form | 680 |
| `para-quem-precisa-avancar` | consideração → conversão | "…para quem quer avançar, na gestão de relatos" | idem + "Quero mais informações" | 875 |
| `canal-cipa` | SEO legal → conversão | "Canal de Denúncias para empresas com CIPA" | Falar com um especialista (4×) | 841 |
| `canal-de-acolhimento`, `-emergencia`, `-lgpd`, `-ouvidoria` | consideração (módulos) | um por canal | Falar com um especialista (4–5×) | 824–952 |
| `estatisticas` | prova / isca | "Pesquisas sobre Canais de Denúncias" | Baixar ebook (4×, LPs externas) | 525 |
| `clientes` (≡ `nossos-clientes`, esta vazia) | prova | "Confira depoimentos…" | Ver todos (YouTube) | 444 |
| `contato` ≡ `fale-conosco` | conversão | "Confie em quem mais entende de Canal de Denúncias no Brasil" | form "Receber contato comercial" | 377 |
| `sucesso-contato` | pós-conversão | "Mensagem enviada com sucesso!" | — | 272 |
| 9 órfãs/rascunho (`home-nova`, `home-site`, `assediosexual`, `conteudos`, `lei-14-457-22…`, `canal-lgpd`, `canal-ouvidoria`, `canal-emergencias-incidentes`, `canal-diversidade-inclusao`) | nenhum | só o título | — | ~200 |

Higiene técnica: canonical de cada página para si mesma (nada consolida as
duplicatas); URLs antigas dos módulos sem 301; "Ver todos" do blog → 404 ✓;
sitemap índice em `http://`; meta description vazia na maioria das páginas.

## 3. Layout e sistema visual

### 3.1 O que se vê

- **Home (4.554 px de altura):** header roxo fixo → hero roxo de uma coluna
  (pill "Contrate a plataforma ideal…", H1 bicolor, sub, CTA vazado, mockup
  de dashboard + celular invadindo a dobra) → faixa de logos em marquee com
  "+3.000 empresas" → "PLATAFORMA CONFIÁVEL" (3 benefícios + selo "pioneiros")
  → **split card** roxo/branco "quem quer começar × quem quer avançar" →
  "Com a confiança das grandes, ao alcance das pequenas" (foto + 3 números:
  +250 mil relatos/ano, +70 países, +4 milhões de pessoas acolhidas) → "Como
  a Aliant simplifica a apuração" (3 cards de **serviço humano**) → rodapé
  com H1 "Única consultoria Pró-Ética por 6 vezes consecutivas", botão verde
  com foto de atendente, selos (Pró-Ética 2022-2023, GPTW) e QR. Mascote-coruja
  fixo no canto inferior esquerdo. Banner de cookies **em inglês** ("Control
  your privacy").
- **O que não há na home:** preço, FAQ, lei, tela do denunciante, formulário,
  depoimento com citação, caminho para quem quer relatar.
- **Páginas de módulo** seguem um template: hero roxo 6/5 com foto de pessoa
  → "o que determina a lei" → tabs de 3 passos → banner CTA com foto →
  newsletter (formulário **sem `action`**, não envia) → 3 cards de blog
  (placeholder) → logos → FAQ (as mesmas 3 perguntas em todas, uma com Lorem
  Ipsum) → card "Ainda tem dúvidas?" com `href="#"`.
- **Contato:** hero roxo com 5 argumentos à esquerda e o card do formulário à
  direita; o formulário é um embed HubSpot que demora alguns segundos para
  aparecer ✓ — sem o script de terceiro, a página de conversão fica vazia.
- **Mobile:** hambúrguer numa linha própria abaixo do logo; hero empilha bem;
  o mockup de 2.302 px é **cortado** (janela de 270 px); o mascote fixo
  **sobrepõe** o texto "Somos aliados de +3.000 empresas" ✓ (captura).

### 3.2 Tokens

Não há `:root`: o CSS é export literal do Figma (`var(--Purple-100, #420080)`
com variável nunca declarada; comentários `/* Heading-Semibold/Heading-40 */`).

| Token | Valor |
|---|---|
| Primária | roxo `#420080` (variantes `#45008C`, `#5C1BB4`, `#611EA1`, `#862BE2`) |
| Acentos | verde neon `#00F71D` (títulos, bordas, hover); verde `#00C716` (botões preenchidos) |
| Neutros | texto `#434855` (home) / `#667085` (internas); superfícies `#F5F6F9`, `#F9FAFB`; bordas `#EBEEF4`, `#ECE6F2`; lilás `#A080C0` sobre roxo |
| Fonte | **Ubuntu** via Google Fonts (pede pesos 100/600 que a família não tem → sintetizados); body 16 px / 300 / line-height 187 % |
| Escala | h1 hero 40 px (24–28 mobile) · seção 32 px · card 18–20 px · número 24 px/600 · micro 12 px (pill cai a 10 px); letter-spacing −2 % |
| Espaço de seção | 48 / 50 / 60 / 64 / 80 / 90 / 96 / 100 / 124 / 140 px — sem escala; hero com `height: 930px` fixo |
| Raio | 4 · 6 (botão) · 8 · 12 · 16 (card) · 24 (banner) · 32 (split card) · pill |
| Sombra | tingida de roxo (`#9a46e53d`), o detalhe mais autoral |
| Container | Bootstrap sobrescrito para 1240 px entre 1200–1370 (não monotônico); duas colunas como `col-sm-5 / col-sm-1 vazia / col-sm-6` |

### 3.3 Stack e peso ✓

WordPress + tema próprio `s2026` (derivado do *them.es Bootstrap Starter*; o
`style.css` ainda diz `Theme Name: teste`), Yoast, Contact Form 7 carregado e
não usado, Cloudflare. Na home: `build/main.css` (284 KB, Bootstrap compilado,
**sem seletor do design**) **e** `bootstrap@5.3.2` do CDN (233 KB) **e**
`block-library` do Gutenberg (119 KB, sem bloco na página) + `home.css`
(40 KB, 62 `!important`). JS: Bootstrap 5.3.3 do CDN + `main.js` (Popper de
novo). Imagens: 33 `<img>`, 27 PNG, 0 WebP, 0 `loading="lazy"`, 0 `srcset`,
10 sem `alt`; `image-hero.png` 1.286.371 bytes (LCP), `secao-suporte.png`
1,1 MB — ~3,3 MB só de imagem. Terceiros: GTM, Dreamdata (atribuição B2B),
Clearbit (empresa por IP), Clarity em 12 páginas, HubSpot Forms, RD Station
nas páginas antigas. O banner de cookies referencia botões que não existem
(`#cc-save`, `#cc-analytics`) e o GTM já carregou no `<head>`.

### 3.4 Responsivo e acessibilidade

- 20+ breakpoints `max-width` corrigindo o desktop para baixo; ~250
  `!important` no total; `float:left` como grid interno.
- Alvos de toque: CTA do hero ≈63 px ✔; botão do header ≈43 px (35 px abaixo
  de 1370) ✘; links de nav ≈38 px ✘; links do rodapé ≈20 px ✘.
- Contraste ✓: branco sobre `#00C716` (todos os botões preenchidos, "Aceitar
  todos") **2,29:1**; `#00C716` sobre branco (título "PLATAFORMA CONFIÁVEL",
  eyebrows) 2,29:1; neon sobre roxo 9,28:1 e branco sobre roxo 13,6:1 (ok).
- 12 `<h1>` na home (números "+250 mil", títulos de card, rodapé); sem
  `<main>`, sem skip link; `<a><button>` aninhados em todos os CTAs; 41 SVGs
  inline sem `aria-hidden`; `target="_blank"` sem `rel`; nenhuma guarda de
  `prefers-reduced-motion` nas animações do tema (diamante flutuante 2,5 s e
  marquee 40 s infinitos).

### 3.5 Bugs vistos nas capturas ✓

No viewport de 1180 px, o rótulo "Canal de Denúncias" do header **sobrepõe**
o item "Soluções" nas páginas internas e o botão "Solicitar contato" fica
**cortado** na borda direita da home; o mockup do hero tem o botão
"Acompanhar **tareta**"; a página de clientes abre aspas duplas (““…””) e
repete a citação das Casas Bahia no card da Amaggi; o CTA da página LGPD
pede para "implementar uma **ouvidoria**".

## 4. Copy e mensagem

### 4.1 A home, seção a seção — e o que a ordem revela

1. Hero: "Canal de Denúncias completo **do essencial ao avançado** — Acessível
   e seguro, para empresas de qualquer tamanho." Prova: mockup com dados
   fictícios (103 incidentes no dia, 2 dias de resposta).
2. Logos: "Somos aliados de +3.000 empresas no Brasil e no mundo".
3. "PLATAFORMA CONFIÁVEL que acompanha a evolução da sua empresa": *Relatos
   seguros* (protocolo e senha), *Ferramenta abrangente* (maturidade), *Fluxo
   inteligente* ("restringe o acesso de envolvidos no caso") + "pioneiros".
4. Split card: "Plataforma autogerenciável… Fácil de contratar, fácil de
   operar" × "Solução completa… apoio de especialistas".
5. "Com a confiança das grandes, ao alcance das pequenas": 25 anos + 3 números
   sem fonte.
6. "Como a Aliant simplifica a apuração na sua empresa?": *Suporte operacional
   rápido*, *Canal completo com apoio especializado*, *Serviço sob demanda,
   sem surpresas*.
7. Rodapé: Pró-Ética 6× + "Falar com um especialista".

A sequência *logos das grandes → "ao alcance das pequenas" → "quem apura
depois?"* diz qual objeção eles acham que vem primeiro: **"vocês são grandes
e caros demais para mim?"**, respondida com credibilidade enterprise antes de
tranquilizar o pequeno. A segunda é **"e quando a denúncia chegar, quem faz a
apuração?"** — a seção inteira é serviço humano. A obrigação legal é tida como
sabida (fica em `/canal-cipa`); o preço é deferido para a ligação.

### 4.2 Oferta, módulos e formulário

- **Segmentação por maturidade, não por porte.** "Começando": *Pronto para
  usar hoje* ("sem depender de equipe técnica"), *Atenda às exigências
  legais*, *Orçamento preservado* ("Esteja em conformidade sem pesar o
  orçamento. Solução com opções disponíveis para empresas de qualquer porte"
  — sem número), 3 passos *Receba o acesso → Faça suas configurações → Pronto
  para usar!*, e a seção "Sua empresa preparada para receber a primeira
  denúncia": *Anonimato garantido* (e-mail opcional sigiloso, senha e
  protocolo), ***Acesso restrito automático*** ("Quem é citado não vê a
  denúncia. O sistema identifica usuários com acesso à plataforma que tenham
  sido mencionados no relato" — a nossa triagem de conflito, vendida como
  diferencial), *Muito além da plataforma* (treinamentos e e-books "para
  garantir a conformidade"), *Pronto para começar* (upsell de apuração).
- "Avançar": IA na triagem ("Hub de IA, Hub de Insights, Hub de
  Investigação"), "rede com 106 escritórios", serviços gerenciados, e um bloco
  **para quem troca de fornecedor**: "Para empresas que sofrem com restrições
  técnicas, falhas de atendimento, baixa adesão ou relatórios pouco confiáveis
  → Migração segura, com suporte operacional".
- Módulos: Acolhimento (humanos 24 h, "+15 idiomas", "1º Canal Mulher do
  Brasil"), Emergências (site, 0800, WhatsApp), Ouvidoria (SLAs), LGPD
  (titulares, art. 18/19/6º), CIPA (landing legal). Canais de entrada: web,
  mobile, 0800, WhatsApp, 24/7.
- **Preço:** nenhum sinal — só "orçamento preservado", "sem surpresas",
  "previsibilidade e transparência".
- **Formulário** ✓: além dos 9 campos obrigatórios, o seletor "O que você
  deseja?" oferece **"Fazer uma denúncia"** num formulário comercial que exige
  nome, telefone e empresa — o anti-padrão de anonimato. `sucesso-contato`
  diz só "Mensagem enviada com sucesso!": sem prazo, sem quem liga, sem
  próximo passo.

### 4.3 Prova e autoridade

| Prova | Verificável? |
|---|---|
| "+3.000 empresas", "+250 mil relatos/ano", "+70 países", "+4 milhões de pessoas acolhidas", "25 anos" | Não: sem fonte, sem data |
| 9 logos (Magalu, LATAM, Embraer, Randon, Raízen, BNDES, Estapar, Equatorial, Expro) | Parcial: só imagem, `alt="Logo 1…"`, sem case |
| "Pioneiros", "primeiros a estruturar canal de acolhimento", "1º Canal Mulher" | Não |
| "Única consultoria Pró-Ética por 6 vezes consecutivas" | Em tese (lista pública CGU), mas o selo exibido é 2022-2023 |
| Pesquisa Nacional (10ª e 11ª edições), Panorama Setorial ("235.677 denúncias de 2024", "+165 %"), Dados por Gênero ("81,3 % das denúncias de assédio sexual feitas por mulheres") | Autorreferente; tudo gateado em `conteudos.aliant.com.br` |
| Depoimentos com nome, cargo e vídeo (Luiza Trajano: "Vale a pena investir nisso, **é muito barato**"; Casas Bahia; Amaggi) | Sim — com erro de atribuição ✓ |

### 4.4 Enquadramento legal

Frases que quebrariam a nossa régua (citadas para registrar o que o mercado
faz, não para imitar): "A Lei 14.457/22 determina que todas as empresas com
20+ funcionários precisam oferecer um Canal de Denúncias independente. Com a
Aliant, você fica em conformidade em poucos minutos" (`canal-cipa`); "Desde
março de 2023, empresas com CIPA são obrigadas…"; "Evite sanções e esteja em
conformidade com a nova regra da CIPA"; "o seu Canal de Denúncias já está
ativo e em conformidade com a legislação" (`para-quem-esta-comecando`);
"Atenda às exigências legais – Em conformidade com leis como Anticorrupção,
CIPA, Igualdade Salarial, NR-01" (`contato`); lista "Esteja alinhado com:
Lei da CIPA, LGPD, Lei Anticorrupção, ISO 37001, A nova NR-01, Nova Lei de
Licitações, Decreto 11.129/2022, ISO 37301" — NR-01 e 12.846 como itens que
um canal "cumpre" (regras 3 e 4). Não há cifra de multa nem caso de tribunal
(regras 1 e 2 respeitadas). Nunca há link para o texto oficial.

Frases bem feitas, adaptáveis: o modelo artigo-a-artigo da LGPD ("conforme o
Art. 18… artigo 19, que determina o prazo de até 15 dias… princípio da
responsabilização… artigo 6º, com **registro formal de todas as
tratativas**"); "A medida reforça a prevenção de assédio e acidentes" (fala
da finalidade da lei, não do leitor); "Implemente o Canal → Comunique e
engaje → Apure com segurança" (adequação como processo, e **comunicação como
passo formal** — bate com o insight da Brasanitas em
`concorrencia-aliant-depoimentos.md` §2.6).

### 4.5 Tom e vocabulário

Segunda pessoa ("sua empresa", 22×) com imperativos de venda (*Cumpra, Atenda,
Esteja, Evite, Tenha, Solicite*); empresa em "nós" institucional (*Somos
aliados, Somos pioneiros, Criamos*). Registro de compliance enterprise
("programa de integridade", "maturidade", "governança", "stakeholders",
"SLAs", "2ª linha") e anglicismos ("Hub de IA", "insights"). Termos mais
frequentes: canal/canais (85), denúncia(s) (59), empresa(s) (44), relato(s)
(29), dados (27), plataforma (24), apoio (20), gestão (18), lei (18), suporte
(16), acolhimento (14), apuração (13), CIPA (13), conformidade (11), risco(s)
(11). **Quase ausentes:** "anonimato" 1, "sigilo" 4, "protocolo" 3,
"retaliação" 1, "conflito de interesses" 1, "denunciante" 5, "preço"/"multa"
0; "canal confidencial", "canal de ética" e "linha ética": 0. O vocabulário é
do gestor que compra, não de quem relata. Erros de revisão: "facilizdade",
"preciser", "companhar", "O relato pode ser feita".

### 4.6 Blog

84 posts, 7 categorias, 54 tags; 70 com `lastmod` em 04/01/2024 (migração), 9
em 2025, **último em 07/08/2025** ✓. Temas: operação e apuração (~18, série
"apuração de denúncias" e "operar um canal não é para principiantes" 1–4),
assédio/violência/D&I (~12), dados próprios (~12), fundamentos (~12), leis
(~8), setores (~5). É thought leadership + dados proprietários + how-to para
quem já opera canal; **não é SEO de cauda longa** — não há "canal de
denúncias para pequenas empresas", "quanto custa", "NR-1", "em 30 dias". Hub
`/blog/` com "materiais", "vídeos" e "podcast"; "Ver todos" → 404.

## 5. O que aproveitar

### 5.1 Copiar a ideia

| # | O que é (origem) | Por que funciona | Como adaptar ao FarolSeguro | Esforço |
|---|---|---|---|---|
| 1 | **Bifurcação na 2ª dobra** — split card "quem quer começar × quem quer avançar" (home, `.cards-tipos`) | O visitante escolhe o caminho cedo e mata "isso é para mim?" | Um produto só, duas portas: **"Nunca tivemos canal"** (→ `/comecar`, 30 dias) × **"Já temos canal e queremos trocar"** (→ página de migração). Navy × papel, âmbar só no CTA, o feixe do farol como divisor. Seção nova entre `Beneficios` e `Diferenciais` | copy + seção |
| 2 | **Passos com nome de ação** — "Receba o acesso → Faça suas configurações → Pronto para usar!"; "Implemente → Comunique e engaje → Apure" (`para-quem-esta-comecando`, `canal-cipa`) | Encolhe a implantação na cabeça do comprador; "comunique" como passo formal | Do lado da empresa (hoje `PASSOS` é o lado do denunciante): "Cadastre o CNPJ (2 min) → Configure o comitê (5 min) → Divulgue com o cartaz e o QR (hoje)" — com minutos, porque o nosso é self-service de verdade. Lista aberta, não tabs | copy |
| 3 | **Bloco para quem troca de fornecedor** — "restrições técnicas, falhas de atendimento, baixa adesão, relatórios pouco confiáveis → migração segura" (`para-quem-precisa-avancar`) | Nomeia as dores dos clientes dos incumbentes; bate com o churn por "tratativa por e-mail" dos depoimentos | Página `/migrar`: o que é trocar para nós (novo link + QR, 30 dias em paralelo sem custo, "nada por e-mail", relatório do período anterior fica com você) | página nova |
| 4 | **Lei por artigo, em duas colunas** — "o Art. 19 determina até 15 dias… registro formal das tratativas" (`canal-de-lgpd`) | Soa expertise sem concluir pelo leitor: é exatamente a nossa régua | `/base-legal` em "o que a norma diz (link oficial) / o que o FarolSeguro registra", para o art. 23 da 14.457 e o item 1.4.1.1 da NR-1; adotar "registro das tratativas" | copy |
| 5 | **Faixa de números** — 3 números grandes + legenda (`.card-c`) | Prova escaneável | Só números verificáveis nossos (tempo mediano da 1ª resposta, "0 IPs registrados", % de relatos anônimos, uptime), em Besley com `tabular-nums` e âmbar. Nada inventado, nada de cliente | baixo |
| 6 | **Card de saída pós-FAQ** — "Ainda tem dúvidas?" + botão (`.faq-cta`) | Fecha a página para quem leu tudo | Depois de `Faq`, com e-mail real e `href` de verdade (o deles é `#`); sem avatar de banco de imagem | baixo |
| 7 | **Checklist de normas em duas colunas** (`section-exigencias`) | Responde "isso me deixa em dia com o quê?" | Em `Conformidade`: mesma forma, mas cada item descreve o que a norma diz e o que o produto faz, com o hedge do rodapé; sem NR-1 como "exige canal", sem 12.846 para PME | baixo-médio |
| 8 | **Um acento por título, sempre a mesma cor** (`h1 > b` em toda seção) | Disciplina visual que dá unidade | Já temos `h1 .hl`; estender a regra a todas as seções: um acento, âmbar, em Besley itálico — nunca dois | zero |
| 9 | **Depoimento com nome, cargo e vídeo** (`clientes`) | Verificável; o que convence é relação e rapidez | Clientes fundadores, ≤2 min, sem o erro de atribuição cruzada | quando houver cliente |
| 10 | **Dados próprios como autoridade** (11 edições de pesquisa) | A única prova deles que é deles | Hoje, citar com atribuição (como a ACFE); depois, painel público agregado só com metadados da plataforma — coerente com a regra de privacidade | médio (depende do dado) |

### 5.2 Fazer o oposto de propósito

- **Preço.** Eles: nenhum; "Com a aprovação da proposta comercial" até para
  quem "está começando". A linha "Sob cotação, após contato comercial" do
  nosso `COMPARATIVO` é literalmente verdadeira para o líder. Reforçar na home
  e no FAQ: "sem proposta comercial, sem cotação, sem dizer seu cargo".
- **Formulário.** Eles: 9 campos obrigatórios com cargo e área. Nós: `/comecar`
  sem cartão e sem qualificação — e dizer isso.
- **CTA.** Eles: um só, 70 vezes, para um formulário de terceiro. Nós: dois
  CTAs estáveis (Começar grátis / Ver a demo) + micro-CTA por seção.
- **Anonimato.** Eles: "Anonimato garantido" sem mecanismo e um formulário
  comercial com a opção "Fazer uma denúncia". Nós: "garantido" não se verifica;
  "não coletado" se verifica na tela — e o canal do denunciante (`src/app/c/**`)
  nunca se mistura com contato comercial.
- **Caminho do denunciante.** Eles: nenhum. Nós: atalho discreto no rodapé
  ("Quer relatar algo? Use o link que a sua empresa divulgou"), sem tracking.
- **Rodapé.** Eles: ©, reCAPTCHA e dois `.php` em 500. Nós: CNPJ, endereço,
  versão vigente dos termos, login, link do canal, "não registramos IP".
- **Hero.** Eles: 930 px fixos e PNG de 1,3 MB como LCP. Nós: texto como LCP,
  mockup em CSS, `clamp()`.
- **Prova social.** Eles: marquee + diamante flutuante sem guarda de
  movimento. Nós: grade estática ou números + citação; qualquer animação com
  `prefers-reduced-motion`.
- **Copy legal.** Eles afirmam conformidade e listam normas como selos. Nós
  descrevemos, linkamos e perguntamos. Vale uma frase de contraste sem citar
  nome: "Nenhuma ferramenta coloca uma empresa 'em conformidade em minutos'; o
  que ela faz é registrar o tratamento de cada relato."

### 5.3 Não copiar

- Roxo — é o clichê que `docs/diretrizes-frontend.md` manda evitar e, aqui, é
  a identidade deles: qualquer roxo no nosso site vira "parece a Aliant".
- Módulos humanos (acolhimento 24 h em 15 idiomas, 0800, WhatsApp, serviços
  gerenciados, Canal Mulher atendido por mulheres): é o que permite esconder
  preço; nosso equivalente é o caminho acolhedor no formulário + "quero que
  uma avaliadora acompanhe" (`concorrencia-aliant-depoimentos.md` §5, item 6).
- "Hub de IA" triando relatos: IA externa sobre conteúdo de relato contraria a
  nossa regra (Ollama local na VPS) — é argumento nosso, não lacuna.
- Tracking em cascata (GTM + Dreamdata + Clearbit + Clarity + HubSpot), banner
  de cookies cosmético, Google Fonts, Bootstrap 2×, `!important` ×250,
  `<a><button>`, 12 `<h1>`, Lorem Ipsum em produção, FAQ idêntico em todas as
  páginas, newsletter sem backend, `target="_blank"` sem `rel`, verde com
  texto branco a 2,29:1.
- Prova decorativa: logos sem nome no HTML, números sem fonte, selo de
  2022-2023 sob "6 vezes consecutivas", e-book gateado como isca principal.

## 6. Sequência sugerida

- **P0 (copy, sessão curta) — aplicados em 22/08/2026:** itens 2, 6 e 8 da
  §5.1 (segunda grade de passos em `ComoFunciona`, saída pós-FAQ em
  `CtaFinal`, acento único `h2 .hl` em sete seções) e as linhas "preço",
  "formulário" e "caminho do denunciante" da §5.2 (`Precos`, FAQ "Quanto
  tempo leva", `SiteFooter`). O rodapé ganhou razão social, CNPJ e a versão
  vigente do Termo; o **endereço** ficou de fora até o Lucas decidir se o
  publica (não está em `brand.ts`). O cadastro pede telefone — por isso a
  copy promete "sem cargo nem área", não "sem telefone".
- **P1 (seção/página) — aplicados em 23/08/2026:** item 1 (seção `Bifurcacao`
  entre Benefícios e Diferenciais, dois cards de peso igual — de propósito,
  contra o empurrão visual do concorrente para o tíquete maior), item 3
  (página `/migrar`, com a seção "O que NÃO prometemos: importar o seu
  histórico"), item 4 (links "Ler na fonte oficial" nos cards de
  `/base-legal`, URLs verificadas, + "registro das tratativas" no checklist
  — o bloco de duas colunas já existia) e item 7 (`Conformidade` com
  "A norma diz / O canal registra" por card, texto vetado repartido).
- **P2 (quando houver dado ou cliente) — alicerce pronto em 23/08/2026,
  gatilhos definidos:** item 9 → `docs/trafego/depoimentos-fundadores.md`
  (o escrito aos 60 dias já é contrapartida contratada do programa
  fundador; o vídeo é upgrade a propor; dispara com o 1º fundador). Itens
  5 e 10 → `docs/metricas-agregadas.md` (definições, fontes no schema e
  piso de publicação ≥ 10 empresas ativas e ≥ 100 relatos reais — em
  23/08/2026 a base era 3 empresas e 36 relatos, todos da demo; nada a
  coletar: o schema já grava tudo, a série é retroativa).
- **Nunca:** nomear a Aliant na copy pública. O contraste se faz pelo que o
  FarolSeguro é, não pelo que o outro deixa de ser.

## Fontes

- `https://canaldedenuncias.com.br/page-sitemap.xml` (23 URLs, `lastmod`
  23/12/2025) e `post-sitemap.xml` (84 URLs); HTML, texto extraído e CSS do
  tema (`style.css`, `build/main.css`, `css/home.css`, CSS por página)
  baixados em 22/08/2026; definições dos formulários HubSpot (portal 46128334)
  e o formulário de contato renderizado.
- 33 capturas de tela: home (desktop e 390×844), `para-quem-esta-comecando`,
  `canal-cipa`, `clientes`, `estatisticas`, `contato`.
- Verificações diretas (✓): tags `<title>`, HTTP das políticas e do "Ver
  todos", Lorem Ipsum por página, campos do formulário, `lastmod` do blog,
  contagem de `<h1>`, folhas de estilo carregadas, tamanho de `image-hero.png`,
  atributos das imagens, razões de contraste (fórmula WCAG 2.x), citação
  duplicada.
