// Prazos de validade dos links transacionais (fonte única).

// Link de convite (definição da primeira senha) — usuários do painel e
// empresas criadas pelo backoffice: 48h.
export const INVITE_TTL_MS = 48 * 60 * 60 * 1000;

// Link de redefinição de senha ("Esqueci minha senha"): 1h.
export const RESET_TTL_MS = 60 * 60 * 1000;

// Link de confirmação da troca de senha (usuário logado): 1h, como o de
// redefinição.
export const CHANGE_TTL_MS = 60 * 60 * 1000;
