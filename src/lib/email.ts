import { BRAND } from "./brand";

// E-mail de boas-vindas do cadastro self-service. É best-effort: se a
// integração de e-mail não estiver configurada (sem BREVO_API_KEY) ou falhar,
// o cadastro NÃO pode quebrar — a senha também é exibida na tela de sucesso.
// Nunca logamos a senha.

type WelcomeInput = {
  to: string;
  companyName: string;
  channelUrl: string;
  adminUrl: string;
  adminEmail: string;
};

// Escapa o mínimo para inserir texto do usuário no corpo HTML do e-mail.
function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export async function sendWelcomeEmail(input: WelcomeInput): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    // Sem provedor configurado: seguimos sem enviar (a senha aparece na tela).
    console.info(
      "[email] BREVO_API_KEY ausente — e-mail de boas-vindas não enviado (cadastro segue normal).",
    );
    return;
  }

  const html = `
    <p>Olá, ${esc(input.companyName)}!</p>
    <p>Seu canal de denúncias ${BRAND.name} está no ar. Use os acessos abaixo:</p>
    <ul>
      <li><strong>Link público do canal:</strong> <a href="${input.channelUrl}">${input.channelUrl}</a></li>
      <li><strong>Painel do responsável:</strong> <a href="${input.adminUrl}">${input.adminUrl}</a></li>
      <li><strong>E-mail de acesso:</strong> ${esc(input.adminEmail)}</li>
    </ul>
    <p>O acesso ao painel usa a senha que você definiu na ativação. Se
    esquecer, use "Esqueci minha senha" na tela de login.</p>
    <p>Divulgue o link público para que colaboradores, fornecedores e terceiros
    possam registrar denúncias — de forma anônima, se preferirem.</p>
    <p>— Equipe ${BRAND.name}</p>
  `;

  // Timeout defensivo: o cadastro não pode ficar preso esperando o provedor.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: BRAND.name, email: BRAND.contactEmail },
        to: [{ email: input.to }],
        subject: "Seu canal FarolSeguro está no ar",
        htmlContent: html,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      // Não expõe corpo (pode conter dados); registra só o status.
      console.warn(`[email] Envio de boas-vindas falhou: HTTP ${res.status}.`);
    }
  } catch (err) {
    const reason = err instanceof Error ? err.message : "erro desconhecido";
    console.warn(`[email] Envio de boas-vindas falhou: ${reason}.`);
  } finally {
    clearTimeout(timer);
  }
}

// Helper interno: dispara um e-mail transacional pela Brevo, sempre best-effort.
// Retorna true só quando a API respondeu 2xx. Nunca lança nem loga segredos.
async function sendBrevoEmail(input: {
  to: string;
  subject: string;
  html: string;
  label: string;
}): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    console.info(
      `[email] BREVO_API_KEY ausente — ${input.label} não enviado (fluxo segue normal).`,
    );
    return false;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: BRAND.name, email: BRAND.contactEmail },
        to: [{ email: input.to }],
        subject: input.subject,
        htmlContent: input.html,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      console.warn(`[email] Envio de ${input.label} falhou: HTTP ${res.status}.`);
      return false;
    }
    return true;
  } catch (err) {
    const reason = err instanceof Error ? err.message : "erro desconhecido";
    console.warn(`[email] Envio de ${input.label} falhou: ${reason}.`);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

// Verificação de e-mail (double opt-in) do cadastro self-service. O link só é
// válido por 24h. Best-effort: se não enviar, o chamador decide o fallback.
export async function sendVerificationEmail(input: {
  to: string;
  companyName: string;
  confirmUrl: string;
}): Promise<boolean> {
  const html = `
    <p>Olá, ${esc(input.companyName)}!</p>
    <p>Recebemos um pedido para ativar o seu canal de denúncias ${BRAND.name}.
    Para confirmar o cadastro e provisionar o canal, clique no link abaixo:</p>
    <p><a href="${input.confirmUrl}">Confirmar e ativar meu canal</a></p>
    <p>Este link vale por 24 horas. Se você não solicitou este cadastro, pode
    ignorar esta mensagem — nada será criado.</p>
    <p>— Equipe ${BRAND.name}</p>
  `;
  return sendBrevoEmail({
    to: input.to,
    subject: `Confirme seu cadastro no ${BRAND.name}`,
    html,
    label: "verificação de e-mail",
  });
}

// Convite para um novo usuário do painel: quem cadastrou não conhece a senha —
// a própria pessoa define a sua pelo link (uso único, 48h).
export async function sendUserInviteEmail(input: {
  to: string;
  userName: string;
  inviterName: string;
  companyName: string;
  inviteUrl: string;
}): Promise<boolean> {
  const html = `
    <p>Olá, ${esc(input.userName)}!</p>
    <p>${esc(input.inviterName)} cadastrou você na equipe de
    <strong>${esc(input.companyName)}</strong> no painel ${BRAND.name}
    (canal de denúncias). Para ativar seu acesso, defina a sua senha pelo
    link abaixo:</p>
    <p><a href="${input.inviteUrl}">Definir minha senha</a></p>
    <p>Este link vale por 48 horas e só pode ser usado uma vez. Se ele expirar,
    use a opção "Esqueci minha senha" na tela de login para receber um novo.</p>
    <p>— Equipe ${BRAND.name}</p>
  `;
  return sendBrevoEmail({
    to: input.to,
    subject: `Você foi convidado para o painel ${BRAND.name}`,
    html,
    label: "convite de usuário",
  });
}

// Aviso de NOVO VÍNCULO para quem já usa a plataforma (avaliador
// multi-empresas): a pessoa entra com a senha que já tem e escolhe a empresa
// no seletor — não há link de definição de senha aqui, de propósito.
export async function sendUserAccessGrantedEmail(input: {
  to: string;
  userName: string;
  inviterName: string;
  companyName: string;
}): Promise<boolean> {
  const html = `
    <p>Olá, ${esc(input.userName)}!</p>
    <p>${esc(input.inviterName)} cadastrou você na equipe de
    <strong>${esc(input.companyName)}</strong> no painel ${BRAND.name}
    (canal de denúncias).</p>
    <p>Como você já usa a plataforma, não precisa criar outra conta: entre com
    o seu e-mail e a senha de sempre e escolha a empresa na tela de seleção
    (ou no seletor no topo do painel).</p>
    <p>Se tiver esquecido a senha, use a opção "Esqueci minha senha" na tela
    de login.</p>
    <p>— Equipe ${BRAND.name}</p>
  `;
  return sendBrevoEmail({
    to: input.to,
    subject: `Novo acesso no painel ${BRAND.name} — ${input.companyName}`,
    html,
    label: "novo vínculo de usuário",
  });
}

// Alerta de CADASTRO NOVO no self-service para o contato da plataforma
// (degrau antifraude): avisa o dono na hora, com os sinais de atenção já
// calculados (src/lib/signup-signals.ts). Best-effort como todos os envios —
// jamais trava ou quebra o cadastro.
export async function sendSignupAlertEmail(input: {
  companyName: string;
  cnpj: string | null;
  adminName: string;
  adminEmail: string;
  headcountLabel: string;
  // Ciclo pretendido no cadastro ("mensal"/"anual"), quando conhecido.
  cicloPretendido?: string | null;
  origin: string; // ex.: "self-service (e-mail verificado)"
  sinais: string[];
  backofficeUrl: string;
}): Promise<boolean> {
  const sinaisHtml =
    input.sinais.length > 0
      ? `<p><strong>⚠ Sinais de atenção:</strong></p><ul>${input.sinais
          .map((s) => `<li>${esc(s)}</li>`)
          .join("")}</ul>`
      : "<p>Nenhum sinal de atenção automático.</p>";
  const html = `
    <p>Cadastro novo no ${BRAND.name} (${esc(input.origin)}):</p>
    <ul>
      <li><strong>Empresa:</strong> ${esc(input.companyName)}</li>
      <li><strong>CNPJ:</strong> ${esc(input.cnpj ?? "—")}</li>
      <li><strong>Responsável:</strong> ${esc(input.adminName)} &lt;${esc(input.adminEmail)}&gt;</li>
      <li><strong>Colaboradores:</strong> ${esc(input.headcountLabel)}</li>
      ${input.cicloPretendido ? `<li><strong>Ciclo pretendido:</strong> ${esc(input.cicloPretendido)}</li>` : ""}
    </ul>
    ${sinaisHtml}
    <p>Detalhes e ações (suspender, corrigir): <a href="${input.backofficeUrl}">${input.backofficeUrl}</a></p>
  `;
  return sendBrevoEmail({
    to: BRAND.contactEmail,
    subject: `${input.sinais.length > 0 ? "⚠ " : ""}Cadastro novo: ${input.companyName}`,
    html,
    label: "alerta de cadastro novo",
  });
}

// Redefinição de senha do painel admin. O link vale por 1h e é de uso único.
export async function sendPasswordResetEmail(input: {
  to: string;
  adminName: string;
  resetUrl: string;
}): Promise<boolean> {
  const html = `
    <p>Olá, ${esc(input.adminName)}!</p>
    <p>Recebemos um pedido para redefinir a senha do seu acesso ao painel
    ${BRAND.name}. Para escolher uma nova senha, clique no link abaixo:</p>
    <p><a href="${input.resetUrl}">Redefinir minha senha</a></p>
    <p>Este link vale por 1 hora e só pode ser usado uma vez. Se você não pediu a
    redefinição, ignore esta mensagem — sua senha atual continua valendo.</p>
    <p>— Equipe ${BRAND.name}</p>
  `;
  return sendBrevoEmail({
    to: input.to,
    subject: `Redefinição de senha — ${BRAND.name}`,
    html,
    label: "redefinição de senha",
  });
}

// Confirmação da TROCA de senha pedida pelo próprio usuário logado
// (/admin/senha): a senha nova só entra em vigor quando a pessoa abre o link
// (/admin/senha/confirmar) e clica em confirmar. Vale 1 hora, uso único.
export async function sendPasswordChangeConfirmEmail(input: {
  to: string;
  adminName: string;
  confirmUrl: string;
}): Promise<boolean> {
  const html = `
    <p>Olá, ${esc(input.adminName)}!</p>
    <p>Recebemos um pedido para trocar a senha do seu acesso ao painel
    ${BRAND.name}. Se foi você, confirme pelo link abaixo em até 1 hora.</p>
    <p><a href="${input.confirmUrl}">Confirmar a troca de senha</a></p>
    <p>Se não foi você, ignore este e-mail: a senha NÃO será alterada e
    recomendamos trocar sua senha atual.</p>
    <p>— Equipe ${BRAND.name}</p>
  `;
  return sendBrevoEmail({
    to: input.to,
    subject: `${BRAND.name} — confirme a troca de senha`,
    html,
    label: "confirmação de troca de senha",
  });
}

// Aviso enviado DEPOIS que a troca de senha foi confirmada pelo link: se a
// pessoa não reconhece a alteração, o caminho é "Esqueci minha senha" (o link
// de recuperação vai para o mesmo e-mail) e avisar o responsável da empresa.
export async function sendPasswordChangedNoticeEmail(input: {
  to: string;
  adminName: string;
  loginUrl: string;
}): Promise<boolean> {
  const html = `
    <p>Olá, ${esc(input.adminName)}!</p>
    <p>A senha do seu acesso ao painel ${BRAND.name} foi alterada agora, depois
    da confirmação pelo link enviado a este e-mail. Por segurança, todas as
    sessões abertas foram encerradas — entre de novo com a nova senha:</p>
    <p><a href="${input.loginUrl}">Entrar no painel</a></p>
    <p>Não foi você? Use "Esqueci minha senha" na tela de login para definir
    outra senha imediatamente e avise o responsável pelo canal na sua empresa.</p>
    <p>— Equipe ${BRAND.name}</p>
  `;
  return sendBrevoEmail({
    to: input.to,
    subject: `${BRAND.name} — sua senha foi alterada`,
    html,
    label: "aviso de senha alterada",
  });
}

// Aviso de NOVA VERSÃO do Termo de Adesão aos administradores das empresas
// (cláusula 12.2), disparado pelo backoffice. Diz o que mudou, quando passa a
// valer e o que fazer: mudança material → aceitar no painel; não material →
// nada a fazer, o uso continuado vale (cláusula 12.3). Sempre com o direito
// de rescindir sem ônus até a vigência (cláusula 12.5). Best-effort como os
// demais; o chamador registra TERMO_NOTIFICADO só quando algum envio deu certo.
export async function sendTermsUpdateEmail(input: {
  to: string;
  adminName: string;
  companyName: string;
  version: string; // "v10"
  effectiveFrom: string; // "DD/MM/AAAA"
  summary: string;
  material: boolean;
  termosUrl: string;
  historicoUrl: string;
  aceiteUrl: string; // /admin/termo
}): Promise<boolean> {
  const acao = input.material
    ? `<p><strong>O que você precisa fazer:</strong> esta versão traz mudança
    material (cláusula 12.4) e depende do aceite expresso do administrador da
    conta no painel. A partir de ${esc(input.effectiveFrom)}, o painel do
    administrador pedirá o aceite ao entrar; até lá — e até o aceite — continua
    valendo a versão que a sua empresa aceitou. Para aceitar agora:
    <a href="${input.aceiteUrl}">${input.aceiteUrl}</a></p>`
    : `<p><strong>O que você precisa fazer:</strong> nada. Esta versão não
    agrava obrigações da sua empresa (cláusula 12.3) e passa a valer pelo uso
    continuado do serviço a partir de ${esc(input.effectiveFrom)}. Se preferir,
    registre o aceite expresso no painel:
    <a href="${input.aceiteUrl}">${input.aceiteUrl}</a></p>`;
  const html = `
    <p>Olá, ${esc(input.adminName)}!</p>
    <p>Publicamos a versão <strong>${esc(input.version)}</strong> do Termo de
    Adesão do ${BRAND.name}, que rege o uso do canal de denúncias de
    <strong>${esc(input.companyName)}</strong>. Ela passa a valer em
    <strong>${esc(input.effectiveFrom)}</strong>.</p>
    <p><strong>O que mudou:</strong> ${esc(input.summary)}</p>
    ${acao}
    <p>Texto integral: <a href="${input.termosUrl}">${input.termosUrl}</a><br>
    Histórico de versões, com o resumo do que mudou em cada uma:
    <a href="${input.historicoUrl}">${input.historicoUrl}</a></p>
    <p>Se não concordar com a nova versão, sua empresa pode rescindir o
    contrato sem qualquer ônus até ${esc(input.effectiveFrom)}, com efeito ao
    final do ciclo pago vigente (cláusula 12.5) — basta responder este e-mail.</p>
    <p>— Equipe ${BRAND.name}</p>
  `;
  return sendBrevoEmail({
    to: input.to,
    subject: `${BRAND.name} — nova versão do Termo de Adesão (${input.version})`,
    html,
    label: "aviso de nova versão do Termo",
  });
}
