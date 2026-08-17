# Senhas do painel — troca confirmada por e-mail e recuperação

Desde 16/08/2026 (pedido do Lucas), a **troca de senha pelo próprio usuário
logado** (`/admin/senha`) não muda nada na hora: o formulário continua exigindo
a senha atual, a nova e a confirmação (mín. 8 caracteres, rate limit por
origem), mas, com a senha atual correta, a action só grava um
`PasswordChangeRequest` — hash argon2 da senha pretendida + SHA-256 do token,
validade de 1 hora, uso único — invalida os pedidos pendentes anteriores do
mesmo vínculo, apaga os vencidos e envia ao e-mail da conta o link
`/admin/senha/confirmar?token=…`. A UI informa o e-mail mascarado
(`a•••@demo.com`) e a trilha registra `SENHA_TROCA_SOLICITADA`. Quem abre o
link vê só um botão (o GET não aplica nada — scanners de e-mail abrem links);
ao clicar, a action valida o token (inexistente, usado ou vencido recebem a
mesma mensagem), aplica o hash a **todos** os vínculos do e-mail (credencial
unificada do avaliador multi-empresas), marca `usedAt`, encerra **todas** as
sessões da pessoa (inclusive a que pediu — é preciso entrar de novo), registra
`SENHA_ALTERADA` e envia o aviso "sua senha foi alterada". Sem `BREVO_API_KEY`
(dev), o link vai ao console do servidor — nunca em produção; o token cru não
entra em log nem na trilha.

O fluxo **"Esqueci minha senha"** (`/admin/recuperar` → e-mail →
`/admin/redefinir?token=…`) não mudou: resposta sempre genérica, token de 1 h
com hash na coluna, nova senha definida na própria página, todas as sessões
encerradas, evento `SENHA_REDEFINIDA`. Retenção dos pedidos vencidos: ver o
anexo interno de `docs/politica-retencao.md`.

| Funcionalidade | Arquivo |
| --- | --- |
| Formulário de troca (logado) e action que cria o pedido | `src/app/admin/senha/{page.tsx,SenhaForm.tsx,actions.ts}` |
| Página pública de confirmação + action que aplica a troca | `src/app/admin/senha/confirmar/{page.tsx,ConfirmarForm.tsx,actions.ts}` |
| Modelo `PasswordChangeRequest` (e `PasswordResetToken`) | `prisma/schema.prisma` |
| E-mails: confirmação da troca, aviso de senha alterada, redefinição | `src/lib/email.ts` (`sendPasswordChangeConfirmEmail`, `sendPasswordChangedNoticeEmail`, `sendPasswordResetEmail`) |
| Token aleatório (256 bits) e hash da coluna | `src/lib/auth/token.ts` |
| E-mail mascarado na UI | `src/lib/mask-email.ts` |
| Sessões (encerrar todas / as demais) | `src/lib/auth/session.ts` |
| Rótulos da trilha (`SENHA_TROCA_SOLICITADA`, `SENHA_ALTERADA`, `SENHA_REDEFINIDA`) | `src/app/admin/relatorio/page.tsx` (`ACTION_LABELS`) |
| Esqueci minha senha (pedido) / nova senha pelo link | `src/app/admin/recuperar/actions.ts` / `src/app/admin/redefinir/{page.tsx,RedefinirForm.tsx,actions.ts}` |

## Ressalvas do check de segurança (16/08/2026) e tratamento

- Rate limit por CONTA (5 tentativas/10 min por e-mail) além do por origem, no
  pedido de troca — sessão roubada não vira oráculo da senha atual.
- Consumo do token de confirmação é atômico (`updateMany` com `usedAt: null`
  na condição); confirmações concorrentes: uma vence, a outra vê "inválido".
- Pedidos pendentes são invalidados por e-mail (todos os vínculos da pessoa).
- Limpeza de pedidos vencidos segue oportunista (backlog da retenção).
- `destroyOtherSessions` removido (sem uso após o novo fluxo).

