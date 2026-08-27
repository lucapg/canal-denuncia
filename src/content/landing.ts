// Conteúdo declarativo da landing (/): as listas que as seções de
// src/app/_sections/ percorrem. Só dados — nenhum JSX —, para que o texto de
// venda possa ser revisado sem abrir componente. Preços e prazos continuam
// vindo das fontes únicas (src/lib/plans.ts, src/lib/billing.ts).

import { BRAND } from "@/lib/brand";
import {
  PRICE_TIERS,
  STARTING_MONTHLY_PRICE,
  ANNUAL_MONTHS_CHARGED,
} from "@/lib/billing/plans";

// Cadastro self-service com trial de 30 dias grátis — CTA primário do funil.
export const COMECAR = "/comecar";
// Jornada guiada, dos dois lados (denunciante x empresa).
export const DEMO = "/demo";
export const CONTACT = `mailto:${BRAND.contactEmail}?subject=${encodeURIComponent(
  `Quero conhecer o ${BRAND.name}`,
)}`;

export const DIFERENCIAIS = [
  {
    ico: "R$",
    title: "Você aprova internamente esta semana",
    body: "O preço está publicado aqui, por faixa de colaboradores. Dá para levar o número ao financeiro hoje, sem cotação e sem reunião comercial — enquanto no processo tradicional você ainda estaria marcando a primeira call.",
  },
  {
    ico: "◷",
    title: "Sem projeto de implantação",
    body: "Sem as semanas de projeto dos canais tradicionais: o canal é configurado em minutos e fica pronto assim que a contratação é concluída.",
  },
  {
    ico: "⊘",
    title: "Anonimato verificável",
    body: "Não registramos IP, navegador nem localização — e mostramos na própria tela do relato o que não é coletado.",
  },
  {
    ico: "#",
    title: "Protocolo em toda denúncia",
    // "Nada por e-mail" é o motivo de troca de fornecedor relatado por um
    // cliente de concorrente (docs/concorrencia-aliant-depoimentos.md, §2.4):
    // parte da tratativa fora da ferramenta. Aqui descreve o que o painel faz.
    body: "Todo relato gera um protocolo e um chat próprio, onde a sua empresa trata e responde — nada por e-mail: notas internas, respostas e mudanças de status ficam no caso, com trilha de auditoria. Nenhum relato se perde, e a falta de retorno é o principal motivo de descrédito dos canais entre os colaboradores.",
  },
  {
    ico: "⏱",
    title: "Relato em menos de 2 minutos",
    body: "Formulário curto e guiado, sem os 17 campos dos canais tradicionais. Mais colaboradores concluem o relato.",
  },
  {
    ico: "▤",
    // Cena, não feature: o que um cliente de canal lembra anos depois é "a
    // auditoria pediu uma informação que não tínhamos na mão, e o fornecedor
    // tinha" (docs/concorrencia-aliant-depoimentos.md, §2.8). Só o que existe:
    // o relatório do painel sai em PDF/CSV pelo próprio cliente; o de
    // verificação é EMITIDO PELA PLATAFORMA a pedido da empresa ou do órgão
    // (docs/relatorio-fiscalizacao.md) — por isso "a pedido", não "um clique".
    title: "Quando o auditor pedir, está pronto",
    body: "Os números do período, os tempos de resposta e quem fez o quê saem do painel na hora, em PDF e CSV — só metadados, sem planilha montada na véspera. E, se alguém quiser conferir a autenticidade, a plataforma emite a pedido um relatório de verificação com código público e QR.",
  },
  {
    ico: "⊗",
    // A copy nomeia o medo real de quem vai relatar, em vez de descrever a
    // permissão. Descreve só o que a triagem faz de fato (src/lib/screening.ts):
    // bloqueio por NOME e por SETOR citados. Não prometemos "nunca o gestor
    // direto" — o denunciante é anônimo, o sistema não sabe quem é o chefe dele.
    title: "E se a denúncia cair na mão de quem está sendo denunciado?",
    body: "Aqui ela não chega. Quando o relato menciona o nome ou o setor de alguém do comitê, o caso fica invisível para essa pessoa — antes de aparecer na tela dela. Se o relato é sobre o RH, quem é do RH fica de fora. Na dúvida, o sistema bloqueia.",
  },
];

// Resultados de negócio (além da conformidade). Cada card traz a âncora que
// sustenta a afirmação — sem estatística que não temos como comprovar.
export const BENEFICIOS = [
  {
    ico: "⚖",
    title: "Menos passivo trabalhista",
    body: "Cada relato tratado vira evidência datada de diligência. Na Justiça do Trabalho ou na fiscalização, a trilha de auditoria mostra quem fez o quê, e quando.",
    anchor: "Trilha de auditoria + relatório de conformidade exportável.",
  },
  {
    ico: "◎",
    title: "Fraudes descobertas mais cedo",
    body: "Denúncias internas são o principal meio de detecção de fraudes nas empresas — na frente de auditorias e controles. Quanto antes o relato chega, menor a perda.",
    anchor:
      "ACFE, Report to the Nations: ~43% das fraudes são descobertas por denúncias.",
  },
  {
    ico: "◈",
    title: "Pontos em licitações e grandes clientes",
    body: "Programa de integridade conta na nova Lei de Licitações e é exigido por leis estaduais e por grandes empresas na cadeia de fornecedores. Um canal ativo é a base dele.",
    anchor:
      "Lei 14.133/2021 (critério de desempate; obrigatório em contratos de grande vulto).",
  },
  {
    ico: "☀",
    title: "Clima melhor, gente que fica",
    body: "Quem tem onde relatar com segurança não precisa sair da empresa para se proteger. O canal previne conflitos e apoia a gestão dos riscos psicossociais.",
    anchor: "Suporte direto ao gerenciamento exigido pela NR-1.",
  },
];

export const PASSOS = [
  {
    title: "A pessoa relata",
    body: "Sem login, em menos de 2 minutos. Pode ficar anônima ou se identificar — a escolha é dela.",
  },
  {
    title: "Recebe protocolo e senha",
    body: "Exibidos uma única vez. Com eles, acompanha o caso e conversa com o comitê de forma anônima.",
  },
  {
    title: "Sua equipe responde",
    body: "O painel administrativo organiza status, mensagens, notas internas e a trilha de auditoria de cada caso.",
  },
];

// Do lado da EMPRESA: o que acontece entre o cadastro e o primeiro relato.
// Descreve o fluxo real de /comecar (src/lib/signup): formulário → e-mail de
// confirmação (double opt-in, 24h) → senha definida = canal criado. Não há
// etapa de aprovação comercial — é o contraste com "com a aprovação da
// proposta comercial, enviaremos os dados de acesso" dos canais tradicionais
// (docs/concorrencia-aliant-site.md, §4.2). Os tempos são do formulário (6
// campos) e do clique, não promessas de suporte.
export const PASSOS_EMPRESA = [
  {
    title: "Preencha o cadastro",
    body: "CNPJ — a razão social vem da Receita Federal —, faixa de colaboradores, quem vai responder pelo canal (nome, e-mail e telefone para faturamento) e o aceite do Termo. Uns dois minutos, sem formulário de qualificação.",
  },
  {
    title: "Confirme o e-mail e defina a senha",
    body: "O canal nasce nesse clique, com um endereço próprio, não óbvio, e a área do responsável. Nenhuma proposta comercial no caminho.",
  },
  {
    title: "Cadastre o comitê e divulgue",
    body: "Usuários do comitê na área de Usuários; link, QR code e cartaz A4 prontos na página de Divulgação. Dá para fazer hoje.",
  },
];

// Cada norma em duas linhas — "a norma diz" / "o canal registra" — no modelo
// artigo-a-artigo (docs/concorrencia-aliant-site.md §5.1, item 7): descreve o
// texto legal e o que o produto faz, sem concluir conformidade por ninguém.
// O texto é o mesmo já vetado; só foi repartido entre os dois campos.
export const LEIS = [
  {
    tag: "Lei 14.457/2022",
    title: "Assédio e nova CIPA",
    norma: "Exige a fixação de procedimentos para recebimento e acompanhamento de denúncias de assédio e violência, para apuração dos fatos — garantido o anonimato da pessoa denunciante (art. 23, II).",
    registra: "O fluxo já nasce com essas categorias; cada relato gera protocolo, acompanhamento e registro das tratativas.",
  },
  {
    tag: "NR-1",
    title: "Denúncias e riscos psicossociais",
    norma: "O item 1.4.1.1 trata de mecanismos de recebimento e tratamento de denúncias com anonimato garantido — inclusive sobre riscos psicossociais.",
    registra: "O FarolSeguro é uma forma de operar esse procedimento, com registro e evidência do tratamento de cada relato.",
  },
  // Regra 3 de docs/trafego/copy-sem-parecer-juridico.md: a 12.846 trata de
  // atos contra a administração pública. Citá-la solta, numa home que fala com
  // PME, é a confusão comum de blog — e num mercado onde autoridade é o
  // produto, repeti-la nos desqualifica. Só aparece no contexto correto: quem
  // contrata com o poder público.
  {
    tag: "Lei 12.846/2013",
    title: "Quem contrata com o poder público",
    norma: "A Lei Anticorrupção trata de atos contra a administração pública. Em contratações com órgãos públicos, um canal pode compor o programa de integridade; confirme os requisitos do edital e do seu caso.",
    registra: "Corrupção e fraude são categorias nativas do relato.",
  },
];

// Bifurcação da 2ª dobra: o visitante escolhe o caminho cedo — primeira vez ou
// troca de fornecedor (docs/concorrencia-aliant-site.md §5.1, item 1). Dois
// cards de peso IGUAL, de propósito: o concorrente enche o botão do tíquete
// maior; aqui os dois caminhos valem o mesmo clique.
export const BIFURCACAO = [
  {
    title: "Nunca tivemos canal",
    body: "Do cadastro com CNPJ ao link divulgado, em minutos — com 30 dias grátis para testar em produção, sem cartão.",
    cta: "Criar o primeiro canal",
    href: "/comecar",
    tom: "escuro" as const,
  },
  {
    title: "Já temos canal e queremos trocar",
    body: "Rode o FarolSeguro em paralelo com o atual durante os 30 dias grátis e decida com o canal novo já no ar.",
    cta: "Ver como é a troca",
    href: "/migrar",
    tom: "claro" as const,
  },
];

export const FAQ = [
  {
    q: "O anonimato é mesmo garantido?",
    a: "Sim, e você pode verificar. Na tela de relato não coletamos IP, navegador nem localização. Quem denuncia recebe um protocolo e uma senha e nunca precisa se identificar para acompanhar o caso.",
  },
  {
    q: "Precisamos de canal de denúncias por lei?",
    // Reescrita nas versões seguras das frases 1 e 2 de
    // docs/trafego/copy-sem-parecer-juridico.md: cita o que cada norma diz e
    // devolve ao leitor a conclusão sobre o que se aplica a ele. Saíram três
    // coisas: "empresas com CIPA" (interpretação de escopo), a 12.846 fora do
    // contexto de administração pública (regra 3) e o fecho "um único canal
    // atende as três", que era conclusão de conformidade em nome do cliente.
    // A resposta descreve as normas e devolve ao leitor a avaliação do caso.
    a: "A Lei 14.457/2022 obriga as empresas com CIPA a fixar procedimentos para recebimento e acompanhamento de denúncias, com anonimato garantido, como parte das medidas contra o assédio — o canal de denúncias é a forma prática de operar esses procedimentos. O item 1.4.1.1 da NR-1 trata de procedimentos para recebimento e acompanhamento de denúncias, com anonimato garantido, no contexto do gerenciamento de riscos — inclusive os psicossociais. Se a sua empresa também contrata com o poder público, a Lei 12.846/2013 trata de programa de integridade e a Lei 14.133/2021 prevê programa como critério de desempate em licitações; um canal pode compor esse programa. Quais dessas referências alcançam o seu caso depende do porte, da atividade e do contrato: o FarolSeguro é uma forma de operar o procedimento, com registro e evidência do tratamento de cada relato.",
  },
  // "Canal confidencial" e "canal de ética" são os nomes que o comprador usa
  // (docs/concorrencia-aliant-depoimentos.md, §4) e não apareciam no site.
  // Regra 4 da régua: a NR-1 fala em procedimentos; quem diz "canal" é a
  // 14.457. A resposta descreve os termos e não conclui obrigação por ninguém.
  {
    q: "Canal de denúncias, canal confidencial, canal de ética, ouvidoria interna — é tudo a mesma coisa?",
    a: "Na prática, sim: são nomes diferentes para o mesmo mecanismo — um meio de relatar uma conduta com sigilo, que gera protocolo e é apurado pela empresa. 'Canal confidencial' e 'canal de ética' são como muitas empresas o chamam na comunicação interna; e nem a lei fixa um rótulo: a Lei 14.457/2022 e a NR-1 falam em procedimentos de recebimento e acompanhamento de denúncias — 'canal' é o nome que o mercado dá ao meio de operá-los. O FarolSeguro opera esse mecanismo — na divulgação, chame-o pelo nome que a sua equipe já conhece.",
  },
  // Modelo comercial desde 26/08/2026: contrato único pela matriz, filiais
  // como unidades do mesmo painel, preço pela soma de colaboradores. A
  // resposta descreve só a mecânica do produto — sem claim jurídico sobre
  // obrigações por estabelecimento (régua de copy).
  {
    q: "Temos matriz e filiais. Como funciona?",
    a: "Um contrato só, feito pelo CNPJ da matriz, cobre todas as unidades. As filiais são cadastradas no painel, cada uma ganha o seu próprio link de denúncias e quem relata pode indicar em qual unidade o fato aconteceu — tudo chega ao mesmo painel, separado por unidade. O preço é pela faixa que corresponde à soma de colaboradores de todas as unidades — matriz e filiais. No cadastro, informe o CNPJ da matriz; a razão social vem conferida na Receita Federal. Valem as unidades com a mesma raiz de CNPJ da matriz (os 8 primeiros dígitos); grupo com CNPJs de raiz distinta fala com o nosso contato comercial.",
  },
  {
    q: "Quanto tempo leva para colocar no ar?",
    a: "Muito pouco. Não há projeto de implantação: a configuração do canal leva minutos e o acesso é liberado assim que a contratação é formalizada — sem integração obrigatória com outros sistemas para começar. O cadastro pede o CNPJ (a razão social vem da Receita Federal), a faixa de colaboradores, que define o preço, e quem vai responder pelo canal; não há formulário de qualificação — ninguém pergunta o seu cargo ou a sua área para liberar o acesso. Você ainda pode testar tudo nos 30 dias grátis antes de pagar.",
  },
  {
    q: "E se quem denuncia quiser uma resposta?",
    a: "Toda denúncia gera protocolo e um chat próprio do caso. Quem trata e responde por ali é a equipe designada da empresa — o comitê responsável —, sempre pela plataforma e com rastreabilidade completa. Nós entregamos a ferramenta; a resposta é da empresa. É o oposto da falta de retorno que afasta as pessoas dos canais tradicionais.",
  },
  {
    q: "Os valores são finais?",
    a: `Sim. O preço da página é o preço da assinatura, definido pela faixa de colaboradores — somados os de matriz e filiais — e cobrado num contrato único pelo CNPJ da matriz: ${PRICE_TIERS.map((t) => `R$ ${t.monthly}/mês (${t.label})`).join(", ")}. Na oferta anual, em qualquer faixa, você paga ${ANNUAL_MONTHS_CHARGED} meses e usa 12 — o equivalente a 2 meses grátis. E toda assinatura começa com 30 dias grátis, sem pedir cartão — você testa com o canal em produção antes de qualquer pagamento. Empresas com 2000 ou mais colaboradores têm atendimento dedicado: fale conosco.`,
  },
  // Resposta completa desde 23/08/2026, com o OK do Lucas — o gatilho que o
  // comentário anterior previa aconteceu: gateway Asaas operacional e NFS-e
  // homologada (Curitiba, serviço 1.05) desde 06/08. Cada claim tem lastro:
  // Pix/boleto/cartão à escolha do cliente = billingType "UNDEFINED" em
  // src/lib/billing/asaas.ts; a cobrança só nasce quando a empresa inicia a
  // assinatura no painel; a NFS-e por cobrança é compromisso operacional
  // (ativada por assinatura no painel do Asaas). Não prometemos condição de
  // cancelamento nem prazo aqui — isso é do Termo.
  {
    q: "Como funciona o pagamento? Precisa de cartão de crédito?",
    a: "Não para testar — e depois você escolhe como pagar. Os 30 dias iniciais não pedem cartão nem qualquer dado de pagamento: você cria o canal, usa em produção e só decide no fim do teste. A assinatura, mensal ou anual, é paga por fatura do nosso parceiro de cobrança (Asaas), na qual a sua empresa escolhe Pix, boleto bancário ou cartão de crédito. Nada é debitado antes disso: a cobrança começa quando você inicia a assinatura no painel — e, a partir daí, é recorrente, mensal ou anual, conforme o Termo. E toda cobrança vem acompanhada da nota fiscal de serviço (NFS-e) — o que o seu financeiro precisa para lançar a despesa. Se a sua empresa tem processo de cadastro de fornecedor ou aprovação interna, escreva para a gente que acompanhamos por e-mail.",
  },
  // Decisão do Lucas (22/08/2026): atendimento é por e-mail, inclusive para
  // marcar videoconferência. É o contraste deliberado com o modelo de
  // serviço dos canais tradicionais (telefone, consultor) — e o que permite
  // o preço publicado. Sem prazo de resposta prometido: SLA ainda não foi
  // definido (docs/concorrencia-aliant-depoimentos.md, §5 item 5).
  {
    q: "Como é o atendimento? Tem telefone?",
    a: `Por e-mail, em ${BRAND.contactEmail} — quem responde é uma pessoa da equipe, não um formulário. Se você quiser conversar, marcamos uma videoconferência — a pedido seu, nunca como etapa para contratar. Não temos central telefônica, e é assim de propósito: o que foi combinado fica escrito, e o custo de uma central não entra no preço que você vê aqui.`,
  },
  {
    q: "A empresa consegue descobrir quem fez a denúncia?",
    a: "Não — e isso é proposital. Não existe registro de IP, dispositivo ou horário vinculável a uma pessoa, e o acesso ao caso é feito apenas por protocolo e senha, que só o denunciante possui. Nem a empresa nem o FarolSeguro têm como identificar quem relatou, a menos que a própria pessoa decida se identificar no relato.",
  },
  {
    q: "Onde ficam armazenados os dados? É compatível com a LGPD?",
    a: "Os relatos, mensagens e qualquer identificação opcional são criptografados em repouso (AES-256-GCM) e não são compartilhados com terceiros. O canal segue o princípio de minimização da LGPD: só coleta o que o denunciante decide escrever — nada de IP, navegador ou localização.",
  },
  {
    q: "Somos uma empresa pequena, sem equipe de compliance. Serve para nós?",
    a: "É exatamente para você. O painel foi desenhado para quem nunca operou um canal: um único responsável já consegue receber, responder e concluir casos. Se houver comitê, dá para cadastrar mais usuários — cada ação fica registrada em nome de quem a fez.",
  },
  {
    q: "Fornecedores, clientes e terceiros também podem denunciar?",
    a: "Sim. O canal é uma página pública: qualquer pessoa com o link — colaborador, terceirizado, fornecedor ou cliente — pode registrar um relato, do próprio celular e fora da rede da empresa, se preferir.",
  },
  {
    q: "Como provamos à fiscalização que o canal funciona?",
    a: "O painel gera um relatório de conformidade pronto para apresentação: números do período, tempos de resposta, quebra por status e categoria e a trilha de auditoria completa — só metadados, sem expor o relato nem a identidade de quem denunciou. A própria geração do relatório fica registrada. Se a fiscalização — ou a própria empresa — quiser uma confirmação independente, a plataforma emite um relatório de verificação que cobre todos os casos do período, também só com metadados, com código público e QR: qualquer pessoa confere a autenticidade numa página pública do site, sem login.",
  },
  {
    q: "Como divulgamos o canal para a equipe?",
    a: "O painel traz o link público pronto para copiar e um QR code para imprimir — refeitório, mural, holerite, intranet. Divulgação recorrente é o que faz canal ser usado, e a página de divulgação orienta onde e quando reforçar.",
  },
  {
    q: "E se alguém usar o canal de má-fé?",
    a: "O envio tem limite de frequência para conter abusos automatizados, e todo relato chega com categoria e protocolo para triagem do comitê. Casos improcedentes podem ser concluídos ou arquivados com justificativa — tudo rastreável na trilha de auditoria, o que também protege a empresa.",
  },
];

// Seção "Anonimato verificável": as duas colunas do quadro. A da esquerda é o
// que protege quem relata; a da direita é o que a empresa apresenta à
// fiscalização. Texto puro — o ✕/✓ é decorativo e mora na seção.
export const ANONIMATO_NAO_COLETADO = [
  "Endereço IP",
  "Navegador e dispositivo",
  "Localização",
  "Identidade — a menos que a própria pessoa escolha se identificar",
];

export const ANONIMATO_REGISTRADO = [
  "O protocolo do caso e a senha de acompanhamento, que só o denunciante possui",
  "Os fatos, datas e nomes que o denunciante decidiu escrever",
  "Os anexos que ele enviou, cifrados em repouso",
  "As mensagens trocadas no chat do caso",
  "A trilha de auditoria: quem fez o quê, e quando, do lado da empresa",
];

// Comparativo honesto — uma linha por critério. `nosso` é a coluna do
// FarolSeguro (mark-yes), `tradicional` a dos canais tradicionais (mark-no).
export const COMPARATIVO = [
  {
    criterio: "Preço",
    nosso: `Público: a partir de R$ ${STARTING_MONTHLY_PRICE}/mês, direto no site`,
    tradicional: "Sob cotação, após contato comercial",
  },
  {
    criterio: "Prazo de implantação",
    nosso: "Imediato — canal ativo em minutos",
    tradicional: "Semanas, com projeto de implantação",
  },
  {
    criterio: "Porte atendido",
    nosso: "De PMEs a redes de filiais, com o mesmo produto",
    tradicional: "Estruturados para grandes contas",
  },
  {
    criterio: "Anonimato do denunciante",
    nosso: "Verificável: IP e metadados não são coletados",
    tradicional: "Declarado em contrato, sem verificação pública",
  },
  {
    criterio: "Conflito de interesse",
    nosso: "Triagem automática: quem é citado no relato não acessa o caso",
    tradicional: "Permissões manuais por departamento, quando existem",
  },
  {
    criterio: "Retorno ao denunciante",
    nosso: "Chat por protocolo, com anonimato preservado",
    tradicional: "Relatos frequentes de demora e ausência de retorno",
  },
  {
    criterio: "Tratamento do caso",
    nosso: "Inteiro dentro do caso: notas, respostas e status, com trilha de auditoria",
    tradicional: "Parte por e-mail e planilha, fora do protocolo",
  },
];
