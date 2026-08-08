# Checklist pré-campanha — o portão antes de qualquer anúncio sair da revisão

> Pedido pela Pérola no handoff de 04/08/2026 e aceito por mim. Regra: **nenhuma
> campanha sai da revisão da plataforma com um item P0 em aberto.** Não é
> burocracia — cada item aqui é dinheiro que se perde silenciosamente se estiver
> errado, e a maioria só é detectável depois que já se gastou.
>
> Estado conferido contra o código em 08/08/2026. Reconfira antes de usar: este
> documento envelhece rápido.

---

## Resumo do estado hoje

| Bloco | Situação |
|---|---|
| Identidade legal | **Pronto** — CNPJ, `/termos` e `/privacidade` em produção |
| Gateway e ativação | **Pronto** — checkout Asaas, webhook faz TRIAL→ACTIVE e PAYMENT_OVERDUE→PAST_DUE |
| Contas de anúncio | **Não abertas** — depende do Lucas |
| Tracking e atribuição | **Inexistente** — nenhuma tag, e a CSP bloqueia todas |
| SEO técnico e social | **Faltando** — sem `sitemap`, `robots` e imagem de Open Graph |

O bloco que faltava há semanas — cobrança e ativação automática — foi resolvido
nos commits `068ca46` e seguintes. **O único bloqueio real que sobrou para ligar
mídia paga é o tracking.**

---

## P0 — sem isto, não ligue

### 1. Conta e faturamento

- [ ] Conta do Google Ads criada **no CNPJ 68.375.028/0001-47**, não em conta
      pessoal. País Brasil e moeda BRL ficam travados na criação e não mudam
      depois.
- [ ] Portfólio empresarial do Meta no mesmo CNPJ, com a conta de anúncios
      criada **dentro** dele. O perfil pessoal do Lucas entra como
      administrador — isso o Meta exige e está certo.
- [ ] Meio de pagamento da PJ nas duas, não cartão pessoal. Fatura no CPF não é
      despesa da empresa e não entra na contabilidade.
- [ ] Verificação de anunciante submetida. **Comece por aqui**: leva de dias a
      semanas no Google e roda em paralelo ao resto.
- [ ] Limite de gasto da conta configurado, além do orçamento diário. É a rede
      de proteção contra erro de configuração.

### 2. Tracking — o bloqueio atual

- [ ] **CSP liberada por rota**, nunca global. Hoje `next.config.js` aplica
      `script-src 'self'` a tudo, o que bloqueia qualquer pixel. A liberação vai
      em `src/middleware.ts` e vale **apenas** para `/`, `/comecar`,
      `/diagnostico`, `/demo`, `/blog` e `/base-legal`.
- [ ] **Nenhuma tag em `/c/[slug]`, no acompanhamento por protocolo, no chat do
      caso, em `/admin` e em `/backoffice`.** Está na
      `docs/diretrizes-frontend.md` e não é negociável: é o fluxo do
      denunciante. Um pixel ali destrói o argumento de anonimato que é o
      produto inteiro.
- [ ] Tag do Google e do Meta instaladas e **verificadas na página servida**,
      não só no código.
- [ ] Consent/LGPD conferido com o texto de `/privacidade`, que hoje descreve o
      que coletamos. Se entrar pixel, a política precisa dizer isso.

### 3. Atribuição ponta a ponta

Este é o item que mais gente erra e que mais custa.

- [ ] `utm_*`, `gclid` e `fbclid` capturados na entrada e **persistidos até a
      conversão**, passando por `PendingSignup` e chegando em `Company`.
- [ ] **A conversão primária é o cadastro confirmado**, não o formulário
      enviado. Entre um e outro existem hoje três portões: o diálogo de
      declaração de representante legal, o envio, e o clique no e-mail de
      confirmação do double opt-in.
- [ ] **Conversão enviada server-side** — Enhanced Conversions no Google e CAPI
      no Meta. Isto não é refinamento: o double opt-in quebra a atribuição
      client-side, porque o clique no link do e-mail costuma acontecer em outro
      dispositivo ou em outro navegador. Sem server-side, a plataforma otimiza
      para curioso e você paga por ele.
- [ ] **Pagamento confirmado enviado como conversão secundária**, alimentado
      pelo webhook do Asaas que já existe. É o que permite algum dia calcular
      CPA de cliente pagante em vez de CPA de cadastro.
- [ ] Teste ponta a ponta feito com origem artificial: clicar num link com UTM e
      `gclid` de teste, cadastrar, confirmar o e-mail, e **conferir no banco**
      que a `Company` guardou a origem.

### 4. Páginas de destino

- [ ] Cada anúncio aponta para a página que responde à busca dele — os destinos
      estão em `google-ads-search.md`, grupo a grupo.
- [ ] `/termos` e `/privacidade` sem placeholder. **Conferido: em produção
      desde `bf853f9`.**
- [ ] Nenhum claim proibido nas páginas de destino nem nos anúncios: valor de
      multa, caso de tribunal, promessa de conformidade, Lei 12.846 fora do
      contexto de administração pública, ou conclusão sobre a situação legal de
      quem lê. A régua é `copy-sem-parecer-juridico.md`.
- [ ] Teste de velocidade no celular nas páginas de destino. Anúncio paga por
      clique que a página lenta desperdiça.

### 5. Quem responde

- [ ] Definido **quem responde os leads e em quanto tempo**. Sem isso, tráfego
      pago vira lead que apodrece.
- [ ] O fluxo comercial é **separado da caixa da Pérola** — planilha ou CRM com
      responsável. Ela alerta e tria; não é o registro comercial. Cada lead com
      origem, empresa, pessoa, cargo, data da resposta, interesse, próxima ação
      e responsável.
- [ ] `contato@farolseguro.com.br` monitorado de verdade nos dias de campanha.

---

## P1 — resolva antes, mas não trava o botão

- [ ] `sitemap.ts` e `robots.ts` — não existem hoje.
- [ ] Imagem de Open Graph. Sem ela, todo link compartilhado sai sem preview, e
      isso vale para WhatsApp, LinkedIn e para o próprio preview do anúncio.
- [ ] Negativas de palavra-chave carregadas antes do primeiro real gasto:
      "grátis", "download", "modelo", "curso", "concurso", "CLT" e a lista da
      seção 3 de `google-ads-search.md`. Negativa esquecida é a forma mais
      rápida de queimar verba em busca irrelevante.
- [ ] Extensões de anúncio: sitelinks, frases de destaque e snippet
      estruturado. Aumentam CTR sem custo adicional.
- [ ] Públicos de exclusão: quem já é cliente, quem já se cadastrou.
- [ ] Plano de pausa escrito: quem pausa, com que critério e por qual caminho.

---

## Os números que entram na configuração

Vêm da `estrategia-aquisicao.md` e não devem ser improvisados no painel:

- **Verba:** R$1.500 a R$2.000 por mês, Google primeiro. Meta não é verba
  adicional automática — a divisão sugerida é 70/30 dentro da mesma faixa, e só
  depois de evidência no Google.
- **Não mexer em nada antes de 3 dias corridos ou ~R$300 por campanha.** Um dia
  ruim é ruído.
- **Pausar** só com desempenho ruim consistente por 3 dias.
- **Escalar** só com resultado estável por 5 dias, em incrementos de 20-30%, com
  48 a 72 horas entre aumentos.
- **CPA-alvo:** não definir em reais no primeiro mês. Não há taxa
  trial-para-pago nem churn observados; qualquer cifra hoje é chute, e chute
  vira meta, e meta errada mata campanha boa.

---

## O que este checklist não cobre, e você deve saber

**Não há cliente real ainda.** Nenhum item acima resolve isso, e é o furo maior
que qualquer configuração. O Programa Fundador existe para tapá-lo, e roda em
paralelo — não espere a campanha para começá-lo.

**A consulta ao advogado continua pendente.** Ela não bloqueia ligar campanha,
porque `copy-sem-parecer-juridico.md` existe justamente para permitir anunciar
antes dela. Mas enquanto não sair, a copy fica na versão conservadora, sem
valores de multa e sem casos citáveis — o que é mensuravelmente mais fraco.

**Três portões entre o clique e o cadastro.** Declaração de representante legal,
envio e confirmação por e-mail. Cada um derruba uma fração dos que chegaram. É
provável que valha medir os três separadamente e, se a perda no double opt-in
for grande, discutir se ele precisa mesmo estar ali — mas essa é uma decisão de
produto e de segurança, não minha.
