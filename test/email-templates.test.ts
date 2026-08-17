// HTML dos e-mails transacionais — trava de regressão. O corpo de cada e-mail
// é texto que chega ao cliente: a divisão de `src/lib/email.ts` em transporte
// (`email/brevo.ts`) + templates (`email/templates/*.ts`) tinha de sair byte a
// byte igual. O ESPERADO abaixo foi CAPTURADO do arquivo antigo (fetch
// stubado, corpo do POST da Brevo gravado) ANTES da refatoração; o teste monta
// os mesmos e-mails pela API pública de hoje e compara.
//
// Mudou o texto de um e-mail de propósito? Atualize o ESPERADO no mesmo
// commit — é a maneira de ver, no diff, exatamente o que o cliente vai ler.
//
// Rodar: node --import tsx --test test/email-templates.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import * as api from "../src/lib/email";

type ApiMod = typeof api;

export const CASOS: {
  nome: string;
  enviar: (e: ApiMod) => Promise<unknown>;
}[] = [
  {
    nome: "boas-vindas",
    enviar: (e) =>
      e.sendWelcomeEmail({
        to: "responsavel@empresa.com.br",
        companyName: "Alfa & Beta <Ltda>",
        channelUrl: "https://farolseguro.com.br/c/alfa-beta",
        adminUrl: "https://farolseguro.com.br/admin",
        adminEmail: "responsavel@empresa.com.br",
      }),
  },
  {
    nome: "verificacao",
    enviar: (e) =>
      e.sendVerificationEmail({
        to: "responsavel@empresa.com.br",
        companyName: "Alfa & Beta <Ltda>",
        confirmUrl: "https://farolseguro.com.br/comecar/confirmar?t=abc123",
      }),
  },
  {
    nome: "convite-usuario",
    enviar: (e) =>
      e.sendUserInviteEmail({
        to: "novo@empresa.com.br",
        userName: "Maria <Souza> & Silva",
        inviterName: "João & Cia",
        companyName: "Alfa & Beta <Ltda>",
        inviteUrl: "https://farolseguro.com.br/admin/senha/definir?t=tok",
      }),
  },
  {
    nome: "novo-vinculo",
    enviar: (e) =>
      e.sendUserAccessGrantedEmail({
        to: "novo@empresa.com.br",
        userName: "Maria <Souza> & Silva",
        inviterName: "João & Cia",
        companyName: "Alfa & Beta <Ltda>",
      }),
  },
  {
    nome: "alerta-cadastro-com-sinais",
    enviar: (e) =>
      e.sendSignupAlertEmail({
        companyName: "Alfa & Beta <Ltda>",
        cnpj: "12.345.678/0001-90",
        adminName: "João & Cia",
        adminEmail: "responsavel@empresa.com.br",
        headcountLabel: "51 a 100",
        cicloPretendido: "anual",
        origin: "self-service (e-mail verificado)",
        sinais: ["Domínio de e-mail gratuito", "CNPJ aberto há < 6 meses"],
        backofficeUrl: "https://farolseguro.com.br/backoffice/empresas/1",
      }),
  },
  {
    nome: "alerta-cadastro-sem-sinais",
    enviar: (e) =>
      e.sendSignupAlertEmail({
        companyName: "Alfa & Beta <Ltda>",
        cnpj: null,
        adminName: "João & Cia",
        adminEmail: "responsavel@empresa.com.br",
        headcountLabel: "1 a 10",
        cicloPretendido: null,
        origin: "backoffice",
        sinais: [],
        backofficeUrl: "https://farolseguro.com.br/backoffice/empresas/2",
      }),
  },
  {
    nome: "redefinicao-senha",
    enviar: (e) =>
      e.sendPasswordResetEmail({
        to: "responsavel@empresa.com.br",
        adminName: "João & Cia",
        resetUrl: "https://farolseguro.com.br/admin/redefinir?t=tok",
      }),
  },
  {
    nome: "confirmar-troca-senha",
    enviar: (e) =>
      e.sendPasswordChangeConfirmEmail({
        to: "responsavel@empresa.com.br",
        adminName: "João & Cia",
        confirmUrl: "https://farolseguro.com.br/admin/senha/confirmar?t=tok",
      }),
  },
  {
    nome: "senha-alterada",
    enviar: (e) =>
      e.sendPasswordChangedNoticeEmail({
        to: "responsavel@empresa.com.br",
        adminName: "João & Cia",
        loginUrl: "https://farolseguro.com.br/admin/login",
      }),
  },
  {
    nome: "termo-material",
    enviar: (e) =>
      e.sendTermsUpdateEmail({
        to: "responsavel@empresa.com.br",
        adminName: "João & Cia",
        companyName: "Alfa & Beta <Ltda>",
        version: "v11",
        effectiveFrom: "01/09/2026",
        summary: "Ajuste de prazos & responsabilidades <do operador>",
        material: true,
        termosUrl: "https://farolseguro.com.br/termos",
        historicoUrl: "https://farolseguro.com.br/termos#historico",
        aceiteUrl: "https://farolseguro.com.br/admin/termo",
      }),
  },
  {
    nome: "termo-nao-material",
    enviar: (e) =>
      e.sendTermsUpdateEmail({
        to: "responsavel@empresa.com.br",
        adminName: "João & Cia",
        companyName: "Alfa & Beta <Ltda>",
        version: "v11",
        effectiveFrom: "01/09/2026",
        summary: "Correções de redação",
        material: false,
        termosUrl: "https://farolseguro.com.br/termos",
        historicoUrl: "https://farolseguro.com.br/termos#historico",
        aceiteUrl: "https://farolseguro.com.br/admin/termo",
      }),
  },
];

// Capturado do src/lib/email.ts anterior à divisão (11 casos, cobrindo os
// dois ramos do alerta de cadastro e os dois do aviso de Termo).
const ESPERADO: Record<string, { to: string; subject: string; html: string }> =
  {
    "boas-vindas": {
      to: "responsavel@empresa.com.br",
      subject: "Seu canal FarolSeguro está no ar",
      html: '\n    <p>Olá, Alfa &amp; Beta &lt;Ltda&gt;!</p>\n    <p>Seu canal de denúncias FarolSeguro está no ar. Use os acessos abaixo:</p>\n    <ul>\n      <li><strong>Link público do canal:</strong> <a href="https://farolseguro.com.br/c/alfa-beta">https://farolseguro.com.br/c/alfa-beta</a></li>\n      <li><strong>Painel do responsável:</strong> <a href="https://farolseguro.com.br/admin">https://farolseguro.com.br/admin</a></li>\n      <li><strong>E-mail de acesso:</strong> responsavel@empresa.com.br</li>\n    </ul>\n    <p>O acesso ao painel usa a senha que você definiu na ativação. Se\n    esquecer, use "Esqueci minha senha" na tela de login.</p>\n    <p>Divulgue o link público para que colaboradores, fornecedores e terceiros\n    possam registrar denúncias — de forma anônima, se preferirem.</p>\n    <p>— Equipe FarolSeguro</p>\n  ',
    },
    verificacao: {
      to: "responsavel@empresa.com.br",
      subject: "Confirme seu cadastro no FarolSeguro",
      html: '\n    <p>Olá, Alfa &amp; Beta &lt;Ltda&gt;!</p>\n    <p>Recebemos um pedido para ativar o seu canal de denúncias FarolSeguro.\n    Para confirmar o cadastro e provisionar o canal, clique no link abaixo:</p>\n    <p><a href="https://farolseguro.com.br/comecar/confirmar?t=abc123">Confirmar e ativar meu canal</a></p>\n    <p>Este link vale por 24 horas. Se você não solicitou este cadastro, pode\n    ignorar esta mensagem — nada será criado.</p>\n    <p>— Equipe FarolSeguro</p>\n  ',
    },
    "convite-usuario": {
      to: "novo@empresa.com.br",
      subject: "Você foi convidado para o painel FarolSeguro",
      html: '\n    <p>Olá, Maria &lt;Souza&gt; &amp; Silva!</p>\n    <p>João &amp; Cia cadastrou você na equipe de\n    <strong>Alfa &amp; Beta &lt;Ltda&gt;</strong> no painel FarolSeguro\n    (canal de denúncias). Para ativar seu acesso, defina a sua senha pelo\n    link abaixo:</p>\n    <p><a href="https://farolseguro.com.br/admin/senha/definir?t=tok">Definir minha senha</a></p>\n    <p>Este link vale por 48 horas e só pode ser usado uma vez. Se ele expirar,\n    use a opção "Esqueci minha senha" na tela de login para receber um novo.</p>\n    <p>— Equipe FarolSeguro</p>\n  ',
    },
    "novo-vinculo": {
      to: "novo@empresa.com.br",
      subject: "Novo acesso no painel FarolSeguro — Alfa & Beta <Ltda>",
      html: '\n    <p>Olá, Maria &lt;Souza&gt; &amp; Silva!</p>\n    <p>João &amp; Cia cadastrou você na equipe de\n    <strong>Alfa &amp; Beta &lt;Ltda&gt;</strong> no painel FarolSeguro\n    (canal de denúncias).</p>\n    <p>Como você já usa a plataforma, não precisa criar outra conta: entre com\n    o seu e-mail e a senha de sempre e escolha a empresa na tela de seleção\n    (ou no seletor no topo do painel).</p>\n    <p>Se tiver esquecido a senha, use a opção "Esqueci minha senha" na tela\n    de login.</p>\n    <p>— Equipe FarolSeguro</p>\n  ',
    },
    "alerta-cadastro-com-sinais": {
      to: "contato@farolseguro.com.br",
      subject: "⚠ Cadastro novo: Alfa & Beta <Ltda>",
      html: '\n    <p>Cadastro novo no FarolSeguro (self-service (e-mail verificado)):</p>\n    <ul>\n      <li><strong>Empresa:</strong> Alfa &amp; Beta &lt;Ltda&gt;</li>\n      <li><strong>CNPJ:</strong> 12.345.678/0001-90</li>\n      <li><strong>Responsável:</strong> João &amp; Cia &lt;responsavel@empresa.com.br&gt;</li>\n      <li><strong>Colaboradores:</strong> 51 a 100</li>\n      <li><strong>Ciclo pretendido:</strong> anual</li>\n    </ul>\n    <p><strong>⚠ Sinais de atenção:</strong></p><ul><li>Domínio de e-mail gratuito</li><li>CNPJ aberto há &lt; 6 meses</li></ul>\n    <p>Detalhes e ações (suspender, corrigir): <a href="https://farolseguro.com.br/backoffice/empresas/1">https://farolseguro.com.br/backoffice/empresas/1</a></p>\n  ',
    },
    "alerta-cadastro-sem-sinais": {
      to: "contato@farolseguro.com.br",
      subject: "Cadastro novo: Alfa & Beta <Ltda>",
      html: '\n    <p>Cadastro novo no FarolSeguro (backoffice):</p>\n    <ul>\n      <li><strong>Empresa:</strong> Alfa &amp; Beta &lt;Ltda&gt;</li>\n      <li><strong>CNPJ:</strong> —</li>\n      <li><strong>Responsável:</strong> João &amp; Cia &lt;responsavel@empresa.com.br&gt;</li>\n      <li><strong>Colaboradores:</strong> 1 a 10</li>\n      \n    </ul>\n    <p>Nenhum sinal de atenção automático.</p>\n    <p>Detalhes e ações (suspender, corrigir): <a href="https://farolseguro.com.br/backoffice/empresas/2">https://farolseguro.com.br/backoffice/empresas/2</a></p>\n  ',
    },
    "redefinicao-senha": {
      to: "responsavel@empresa.com.br",
      subject: "Redefinição de senha — FarolSeguro",
      html: '\n    <p>Olá, João &amp; Cia!</p>\n    <p>Recebemos um pedido para redefinir a senha do seu acesso ao painel\n    FarolSeguro. Para escolher uma nova senha, clique no link abaixo:</p>\n    <p><a href="https://farolseguro.com.br/admin/redefinir?t=tok">Redefinir minha senha</a></p>\n    <p>Este link vale por 1 hora e só pode ser usado uma vez. Se você não pediu a\n    redefinição, ignore esta mensagem — sua senha atual continua valendo.</p>\n    <p>— Equipe FarolSeguro</p>\n  ',
    },
    "confirmar-troca-senha": {
      to: "responsavel@empresa.com.br",
      subject: "FarolSeguro — confirme a troca de senha",
      html: '\n    <p>Olá, João &amp; Cia!</p>\n    <p>Recebemos um pedido para trocar a senha do seu acesso ao painel\n    FarolSeguro. Se foi você, confirme pelo link abaixo em até 1 hora.</p>\n    <p><a href="https://farolseguro.com.br/admin/senha/confirmar?t=tok">Confirmar a troca de senha</a></p>\n    <p>Se não foi você, ignore este e-mail: a senha NÃO será alterada e\n    recomendamos trocar sua senha atual.</p>\n    <p>— Equipe FarolSeguro</p>\n  ',
    },
    "senha-alterada": {
      to: "responsavel@empresa.com.br",
      subject: "FarolSeguro — sua senha foi alterada",
      html: '\n    <p>Olá, João &amp; Cia!</p>\n    <p>A senha do seu acesso ao painel FarolSeguro foi alterada agora, depois\n    da confirmação pelo link enviado a este e-mail. Por segurança, todas as\n    sessões abertas foram encerradas — entre de novo com a nova senha:</p>\n    <p><a href="https://farolseguro.com.br/admin/login">Entrar no painel</a></p>\n    <p>Não foi você? Use "Esqueci minha senha" na tela de login para definir\n    outra senha imediatamente e avise o responsável pelo canal na sua empresa.</p>\n    <p>— Equipe FarolSeguro</p>\n  ',
    },
    "termo-material": {
      to: "responsavel@empresa.com.br",
      subject: "FarolSeguro — nova versão do Termo de Adesão (v11)",
      html: '\n    <p>Olá, João &amp; Cia!</p>\n    <p>Publicamos a versão <strong>v11</strong> do Termo de\n    Adesão do FarolSeguro, que rege o uso do canal de denúncias de\n    <strong>Alfa &amp; Beta &lt;Ltda&gt;</strong>. Ela passa a valer em\n    <strong>01/09/2026</strong>.</p>\n    <p><strong>O que mudou:</strong> Ajuste de prazos &amp; responsabilidades &lt;do operador&gt;</p>\n    <p><strong>O que você precisa fazer:</strong> esta versão traz mudança\n    material (cláusula 12.4) e depende do aceite expresso do administrador da\n    conta no painel. A partir de 01/09/2026, o painel do\n    administrador pedirá o aceite ao entrar; até lá — e até o aceite — continua\n    valendo a versão que a sua empresa aceitou. Para aceitar agora:\n    <a href="https://farolseguro.com.br/admin/termo">https://farolseguro.com.br/admin/termo</a></p>\n    <p>Texto integral: <a href="https://farolseguro.com.br/termos">https://farolseguro.com.br/termos</a><br>\n    Histórico de versões, com o resumo do que mudou em cada uma:\n    <a href="https://farolseguro.com.br/termos#historico">https://farolseguro.com.br/termos#historico</a></p>\n    <p>Se não concordar com a nova versão, sua empresa pode rescindir o\n    contrato sem qualquer ônus até 01/09/2026, com efeito ao\n    final do ciclo pago vigente (cláusula 12.5) — basta responder este e-mail.</p>\n    <p>— Equipe FarolSeguro</p>\n  ',
    },
    "termo-nao-material": {
      to: "responsavel@empresa.com.br",
      subject: "FarolSeguro — nova versão do Termo de Adesão (v11)",
      html: '\n    <p>Olá, João &amp; Cia!</p>\n    <p>Publicamos a versão <strong>v11</strong> do Termo de\n    Adesão do FarolSeguro, que rege o uso do canal de denúncias de\n    <strong>Alfa &amp; Beta &lt;Ltda&gt;</strong>. Ela passa a valer em\n    <strong>01/09/2026</strong>.</p>\n    <p><strong>O que mudou:</strong> Correções de redação</p>\n    <p><strong>O que você precisa fazer:</strong> nada. Esta versão não\n    agrava obrigações da sua empresa (cláusula 12.3) e passa a valer pelo uso\n    continuado do serviço a partir de 01/09/2026. Se preferir,\n    registre o aceite expresso no painel:\n    <a href="https://farolseguro.com.br/admin/termo">https://farolseguro.com.br/admin/termo</a></p>\n    <p>Texto integral: <a href="https://farolseguro.com.br/termos">https://farolseguro.com.br/termos</a><br>\n    Histórico de versões, com o resumo do que mudou em cada uma:\n    <a href="https://farolseguro.com.br/termos#historico">https://farolseguro.com.br/termos#historico</a></p>\n    <p>Se não concordar com a nova versão, sua empresa pode rescindir o\n    contrato sem qualquer ônus até 01/09/2026, com efeito ao\n    final do ciclo pago vigente (cláusula 12.5) — basta responder este e-mail.</p>\n    <p>— Equipe FarolSeguro</p>\n  ',
    },
  };

// Corpo do POST que a Brevo receberia, com o transporte real (email/brevo.ts).
async function montar(caso: (typeof CASOS)[number]) {
  const antes = { fetch: globalThis.fetch, key: process.env.BREVO_API_KEY };
  let enviado: { to: string; subject: string; html: string } | null = null;
  process.env.BREVO_API_KEY = "chave-de-teste";
  (globalThis as unknown as { fetch: unknown }).fetch = async (
    url: unknown,
    init: { body: string },
  ) => {
    assert.equal(url, "https://api.brevo.com/v3/smtp/email");
    const body = JSON.parse(init.body);
    enviado = {
      to: body.to[0].email,
      subject: body.subject,
      html: body.htmlContent,
    };
    return { ok: true, status: 201 };
  };
  try {
    await caso.enviar(api);
  } finally {
    globalThis.fetch = antes.fetch;
    if (antes.key === undefined) delete process.env.BREVO_API_KEY;
    else process.env.BREVO_API_KEY = antes.key;
  }
  assert.ok(enviado, `${caso.nome}: nenhum e-mail foi enviado`);
  return enviado as unknown as { to: string; subject: string; html: string };
}

for (const caso of CASOS) {
  test(`e-mail "${caso.nome}": assunto e HTML idênticos aos de antes`, async () => {
    const esperado = ESPERADO[caso.nome];
    assert.ok(esperado, `sem fixture para o caso ${caso.nome}`);
    const enviado = await montar(caso);
    assert.equal(enviado.subject, esperado.subject);
    assert.equal(enviado.html, esperado.html);
    assert.equal(enviado.to, esperado.to);
  });
}

test("todo caso capturado tem um caso montado (nada ficou órfão)", () => {
  assert.deepEqual(
    CASOS.map((c) => c.nome).sort(),
    Object.keys(ESPERADO).sort(),
  );
});
