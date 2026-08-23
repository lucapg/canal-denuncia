// Posts do blog como dados estáticos (sem CMS): SEO com custo zero de
// infraestrutura. Para publicar um artigo novo, acrescente um objeto aqui —
// a listagem e a página do artigo são geradas a partir desta lista.

import { STARTING_MONTHLY_PRICE } from "@/lib/billing/plans";

export type PostBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] };

export type Post = {
  slug: string;
  title: string;
  description: string;
  date: string; // ISO (YYYY-MM-DD)
  tags: string[];
  blocks: PostBlock[];
};

export const POSTS: Post[] = [
  {
    slug: "canal-de-denuncias-obrigatorio-lei-14457-nr1",
    title:
      "Canal de denúncias é obrigatório? O que dizem a Lei 14.457/2022 e a NR-1",
    description:
      "O que a Lei 14.457/2022 e a NR-1 descrevem sobre canal, procedimentos e fontes — e por que o enquadramento depende do caso concreto.",
    date: "2026-07-27",
    tags: ["Lei 14.457", "NR-1", "Conformidade"],
    blocks: [
      {
        type: "p",
        text: "A Lei 14.457/2022 (art. 23) criou, para as empresas com CIPA, medidas contra o assédio — entre elas a fixação de procedimentos para recebimento e acompanhamento de denúncias, com anonimato garantido para quem denuncia; o canal de denúncias é o meio de operar esses procedimentos. A NR-1, no item 1.4.1.1, trata de procedimentos para recebimento, acompanhamento e apuração. O contexto de cada empresa — inclusive CIPA, estabelecimento e grau de risco — precisa ser confirmado com RH/SESMT, contador ou apoio jurídico.",
      },
      {
        type: "p",
        text: "O prazo de adequação previsto para as medidas da Lei 14.457/2022 venceu em março de 2023. A leitura do que isso representa para cada operação depende do enquadramento concreto e não é determinada por este artigo.",
      },
      { type: "h2", text: "O que a NR-1 acrescenta" },
      {
        type: "p",
        text: "O item 1.4.1.1 da NR-1 (incluído pela Portaria MTP 4.219/2022) detalha o que a empresa precisa adotar: regras de conduta amplamente divulgadas, procedimentos para recebimento, acompanhamento e apuração de denúncias — com anonimato — e ações de capacitação a cada 12 meses, em todos os níveis.",
      },
      {
        type: "p",
        text: "E desde 26/05/2026 a fiscalização cobre também os riscos psicossociais (item 1.5.3.1.4): o auditor-fiscal pode pedir evidência de como a empresa recebe e trata relatos. Um canal com trilha de auditoria e relatório exportável é a forma mais direta de apresentar essa evidência.",
      },
      { type: "h2", text: "Um detalhe que costuma confundir" },
      {
        type: "p",
        text: "A dispensa do PGR para MEI e pequenas empresas de baixo risco (NR-1, seção 1.8) não resolve, por si só, a pergunta sobre os procedimentos de denúncia do item 1.4.1.1. São temas distintos; confirme a aplicação ao seu estabelecimento com RH/SESMT, contador ou apoio jurídico.",
      },
      {
        type: "p",
        text: "Quer organizar as perguntas para o seu contexto? Nosso diagnóstico informativo de 1 minuto reúne as referências acima e indica um enquadramento provável, sem substituir a avaliação de RH/SESMT ou apoio jurídico: farolseguro.com.br/diagnostico.",
      },
    ],
  },
  {
    slug: "riscos-psicossociais-nr1-fiscalizacao-2026",
    title:
      "Riscos psicossociais na NR-1: o que mudou com a fiscalização de 2026",
    description:
      "Desde 26 de maio de 2026 o auditor-fiscal pode cobrar a gestão dos fatores psicossociais. Entenda o que isso significa na prática.",
    date: "2026-07-27",
    tags: ["NR-1", "Riscos psicossociais", "SST"],
    blocks: [
      {
        type: "p",
        text: "A atualização da NR-1 incluiu os fatores de risco psicossociais relacionados ao trabalho no gerenciamento de riscos ocupacionais (GRO). A Portaria MTE 765/2025 marcou o início da fiscalização desse item: 26 de maio de 2026. Desde então, assédio, sobrecarga, conflitos e clima organizacional deixaram de ser um tema apenas de RH — viraram item de auditoria.",
      },
      { type: "h2", text: "O que o auditor pode pedir" },
      {
        type: "ul",
        items: [
          "Evidência de que a empresa identifica e gerencia fatores psicossociais no PGR/GRO;",
          "Procedimentos de recebimento e acompanhamento de denúncias, com anonimato (item 1.4.1.1);",
          "Registro do tratamento dado a cada relato — quem fez o quê, e quando.",
        ],
      },
      {
        type: "p",
        text: "É comum encontrar canais informais (e-mail do RH, urna) sem uma forma clara de demonstrar anonimato ou registrar o tratamento. Sem trilha, fica mais difícil apresentar o que foi feito. A empresa precisa definir seus procedimentos e responsabilidades — o FarolSeguro organiza os registros, mas não substitui essa governança.",
      },
      { type: "h2", text: "Como organizar o registro do tratamento" },
      {
        type: "p",
        text: "Um canal com anonimato verificável, protocolo para cada relato, chat para acompanhamento e trilha de auditoria exportável oferece recursos para registrar o tratamento e apoiar o gerenciamento de riscos. A capacitação anual da equipe (também descrita no 1.4.1.1) e o PGR seguem sendo responsabilidade da empresa; confirme o desenho com RH/SESMT ou apoio jurídico.",
      },
      {
        type: "p",
        text: `O FarolSeguro oferece esses recursos, a partir de R$ ${STARTING_MONTHLY_PRICE}/mês conforme o número de colaboradores, com 30 dias grátis: farolseguro.com.br.`,
      },
    ],
  },
  {
    slug: "anonimato-real-canal-de-denuncias",
    title: "Anonimato de verdade em canal de denúncias: como verificar",
    description:
      "Quase metade das pessoas não denuncia por medo. 'Garantimos o anonimato' não basta — veja o que checar antes de confiar.",
    date: "2026-07-27",
    tags: ["Anonimato", "Privacidade", "LGPD"],
    blocks: [
      {
        type: "p",
        text: "Segundo levantamento publicado pela Exame, 48,5% de quem sofreu assédio moral não denuncia por medo de retaliação ou demissão — e a maioria prefere não se identificar. O anonimato é a condição para o canal funcionar. O problema: quase todo canal 'garante' anonimato em contrato, mas pouquíssimos permitem verificar essa garantia.",
      },
      {
        type: "h2",
        text: "O que perguntar a qualquer fornecedor (inclusive a nós)",
      },
      {
        type: "ul",
        items: [
          "O canal registra endereço IP, dispositivo ou localização de quem relata?",
          "Há cookies de rastreamento ou analytics de terceiros na página do relato?",
          "O relato é criptografado em repouso? Quem consegue lê-lo?",
          "O acompanhamento exige cadastro, e-mail ou telefone do denunciante?",
          "O conteúdo do relato passa por alguma IA externa?",
        ],
      },
      {
        type: "p",
        text: "No FarolSeguro, as respostas estão publicadas na política de privacidade e na própria tela do relato: não registramos IP, navegador nem localização; não há rastreadores; o relato é criptografado (AES-256-GCM); o acompanhamento usa apenas protocolo e senha; e nenhum conteúdo de relato passa por IA externa — por decisão de arquitetura, não de marketing.",
      },
      {
        type: "p",
        text: "Anonimato verificável pode aumentar a confiança de quem denuncia — e um relato que chega cedo permite que a empresa avalie o caso antes que o conflito se agrave.",
      },
    ],
  },
  {
    slug: "conflito-de-interesse-investigado-nao-ve-o-caso",
    title:
      "Conflito de interesse: por que o investigado não pode ver a própria denúncia",
    description:
      "Se o denunciado participa do comitê que apura, o canal falhou. Como a triagem automática resolve isso antes de o caso chegar à equipe.",
    date: "2026-07-27",
    tags: ["Conflito de interesse", "Comitê de ética", "Boas práticas"],
    blocks: [
      {
        type: "p",
        text: "Imagine: um colaborador denuncia o gestor de RH por assédio — e quem recebe a denúncia no painel é exatamente o gestor de RH. O caso morre ali, e junto com ele a confiança de toda a equipe no canal. Esse é o risco de conflito de interesse, e a maioria dos canais trata dele com permissões configuradas à mão, quando trata.",
      },
      { type: "h2", text: "Como funciona a triagem automática" },
      {
        type: "p",
        text: "No FarolSeguro, cada avaliador é cadastrado com nome e setor. Quando uma denúncia chega, antes de aparecer para qualquer pessoa, o sistema verifica se o relato cita o nome ou o setor de algum avaliador. Quem é citado simplesmente não vê o caso — nem na lista, nem no relatório de conformidade. A triagem fica registrada na trilha de auditoria, sem expor os impedidos.",
      },
      {
        type: "p",
        text: "E se todos os avaliadores forem citados? O caso fica protegido em stand-by, e o painel orienta a empresa a cadastrar um avaliador de outro setor — só então o conteúdo é liberado, e apenas para quem não tem conflito.",
      },
      { type: "h2", text: "Por que sem IA externa" },
      {
        type: "p",
        text: "A verificação é feita por correspondência local de nomes e setores, com critério conservador: na dúvida, bloqueia. Não enviamos o conteúdo de relatos a serviços de IA externos — o ganho de detecção não compensaria abrir mão da promessa de privacidade que sustenta o canal.",
      },
      {
        type: "p",
        text: "Governança que protege o denunciante e a própria empresa — automática, auditável e incluída na assinatura, em qualquer faixa de preço.",
      },
    ],
  },
  {
    slug: "provar-a-fiscalizacao-que-o-canal-funciona",
    title: "O auditor pediu evidência: como provar que o canal funciona",
    description:
      "Ter o canal e provar que ele funciona são coisas diferentes. O que separar antes da fiscalização chegar — e por que o relatório não deveria ser feito por quem está sendo auditado.",
    date: "2026-08-17",
    tags: ["Fiscalização", "NR-1", "Evidência"],
    blocks: [
      {
        type: "p",
        text: "Contratar um canal de denúncias resolve o primeiro problema: existir. O segundo aparece depois, quando o auditor-fiscal do trabalho pergunta o que a empresa fez com os relatos que recebeu. Aí não adianta mostrar o contrato do fornecedor — o que vale é registro: quando o relato chegou, quem tratou, em quanto tempo, e o que foi decidido.",
      },
      {
        type: "h2",
        text: "O que separar antes de precisar",
      },
      {
        type: "ul",
        items: [
          "Prova de divulgação do canal: onde o link está publicado, o cartaz afixado, o comunicado enviado aos colaboradores.",
          "O procedimento escrito de recebimento, apuração e desfecho — quem faz o quê, em que prazo.",
          "Registro das capacitações dos últimos 12 meses, exigidas pelo item 1.4.1.1 da NR-1.",
          "Números do período: quantos relatos entraram, por categoria, quantos foram concluídos e em quanto tempo.",
          "A trilha de auditoria: quem acessou cada caso e quando — é ela que mostra tratamento, não intenção.",
        ],
      },
      {
        type: "p",
        text: "Os três primeiros itens dependem da empresa. Os dois últimos deveriam sair do sistema em um clique, sem ninguém montar planilha na véspera — planilha montada na véspera é exatamente o que um auditor experiente identifica.",
      },
      {
        type: "h2",
        text: "O problema de o auditado emitir o próprio boletim",
      },
      {
        type: "p",
        text: "Relatório gerado pelo painel da empresa tem um limite óbvio: quem gera é quem está sendo avaliado. Some-se a isso um detalhe que quase ninguém percebe — se o canal tem triagem de conflito de interesse, o gestor bloqueado em um caso não vê aquele caso, e o relatório que ele exporta sai incompleto sem avisar que está incompleto.",
      },
      {
        type: "p",
        text: "Por isso o FarolSeguro passou a emitir, a pedido da fiscalização ou da própria empresa, um relatório de verificação emitido pela operadora — não pela contratante. Ele cobre 100% dos casos, inclusive os que a triagem esconde de algum avaliador, e traz apenas metadados: datas, protocolos anonimizados, status, categoria e tempo de resposta. Conteúdo de relato, depoimento, anexo ou identidade de denunciante não entram — e isso não é promessa de conduta, é bloqueio no código, verificado por teste automatizado a cada alteração.",
      },
      {
        type: "h2",
        text: "Verificável por quem recebe",
      },
      {
        type: "p",
        text: "Cada emissão recebe um código público. Quem recebe o documento confere a autenticidade em farolseguro.com.br/verificar, sem login: aparecem a empresa, o período coberto, a data da emissão, o total de casos e os resumos de integridade do arquivo. Se alguém editar o PDF pelo caminho, a conferência acusa. A emissão também fica registrada na trilha da empresa: ela sempre sabe o que foi emitido, quando e a pedido de quem — fiscalização ou ela própria.",
      },
      {
        type: "p",
        text: "Um lembrete honesto para fechar: a plataforma fornece a ferramenta e a evidência do funcionamento do canal. A apuração de cada denúncia, o plano de ação e o gerenciamento de riscos continuam sendo da empresa — nenhum software assume isso por você.",
      },
    ],
  },
  {
    slug: "denuncia-anonima-apuracao-e-punicao",
    title: "Chegou uma denúncia anônima. Dá para apurar e punir com base nela?",
    description:
      "A dúvida mais comum de quem opera um canal — e o roteiro dos primeiros dias, do recebimento ao desfecho, sem criar passivo no caminho.",
    date: "2026-08-17",
    tags: ["Anonimato", "Apuração", "Boas práticas"],
    blocks: [
      {
        type: "p",
        text: "É a pergunta que mais aparece depois que o canal entra no ar: chegou um relato sem assinatura, com acusação séria e nenhum documento. Ignorar parece arriscado; agir parece arriscado também.",
      },
      {
        type: "p",
        text: "A distinção que resolve a maior parte dos casos é entre apurar e punir. O relato anônimo é motivo suficiente para a empresa apurar — aliás, arquivar sem apurar é o que costuma pesar contra ela depois. Já a punição precisa se apoiar no que a apuração levantou: documentos, registros de acesso, mensagens, testemunhos colhidos com cuidado. A denúncia é o ponto de partida da investigação, não a prova do fato.",
      },
      {
        type: "h2",
        text: "Os primeiros dias, na ordem",
      },
      {
        type: "ul",
        items: [
          "Registre o recebimento e defina quem conduz — antes de discutir o mérito com qualquer pessoa.",
          "Cheque conflito de interesse: quem foi citado no relato não pode participar da apuração, nem ter acesso ao caso.",
          "Preserve o que pode sumir: acessos, câmeras, registros de sistema. Muita prova tem prazo de retenção curto.",
          "Responda ao denunciante pelo protocolo, mesmo sem novidade. Silêncio é o que faz a pessoa procurar o sindicato ou o Ministério Público do Trabalho.",
          "Documente cada passo com data. Seis meses depois, ninguém lembra a sequência — e é justamente a sequência que será questionada.",
        ],
      },
      {
        type: "h2",
        text: "O que não fazer",
      },
      {
        type: "p",
        text: "Não tente descobrir quem denunciou. Além de quebrar a promessa que sustenta o canal, a tentativa costuma vazar e produz um efeito devastador: o próximo relato não vem. Também não mude turno, função ou avaliação de quem foi identificado como possível denunciante enquanto o caso corre — mesmo com boa intenção, isso é lido como retaliação.",
      },
      {
        type: "p",
        text: "E não guarde tudo para sempre achando que é mais seguro. Guardar sem prazo definido é problema de proteção de dados; descartar cedo demais é perder prova. Uma política de retenção escrita, com prazo por tipo de dado, resolve os dois lados — a nossa está publicada em farolseguro.com.br/retencao, e serve de modelo mesmo para quem não é cliente.",
      },
      {
        type: "h2",
        text: "Quando o relato não dá em nada",
      },
      {
        type: "p",
        text: "Boa parte das denúncias termina sem punição — por falta de elementos ou porque o fato não se confirmou. Isso não é fracasso do canal: é resultado registrado. O que não pode acontecer é o caso morrer sem desfecho anotado, porque aí a empresa fica sem resposta para a única pergunta que a fiscalização faz depois: e o que vocês fizeram com isso?",
      },
      {
        type: "p",
        text: "Este texto é orientação prática, não consultoria jurídica: casos com indício de crime, assédio sexual ou conflito com acordo coletivo pedem apoio de advogado desde o início.",
      },
    ],
  },
];

export function getPost(slug: string): Post | undefined {
  return POSTS.find((p) => p.slug === slug);
}
