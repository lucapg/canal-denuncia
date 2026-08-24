# Onboarding de uma nova empresa (FarolSeguro)

Passo a passo operacional para colocar uma empresa contratante no ar. O processo
é feito por nós (equipe FarolSeguro) via script — a empresa não se cadastra sozinha.

## Passo a passo

1. **Contato.** A empresa interessada entra em contato pelo e-mail
   `contato@farolseguro.com.br` informando o nome da empresa e o responsável que será o
   primeiro administrador do canal (nome e e-mail).

2. **Criação da empresa + primeiro admin.** Rodamos o script de onboarding:

   ```bash
   npm run company:create -- \
     --name "Metalúrgica Aço Forte" \
     --admin "Maria Souza" \
     --email maria@acoforte.com.br
   ```

   - Se quiser definir a senha manualmente, acrescente `--password "SuaSenha"`.
     Omitindo, o script **gera uma senha forte e legível** automaticamente.
   - O script cria a `Company` com um **slug público não óbvio** (nome +
     sufixo aleatório), cria o primeiro `Admin` e registra um `AuditLog`
     (`actorType: SYSTEM`, `action: EMPRESA_CRIADA`).
   - Idempotência: se o e-mail informado já existir, o script **falha sem criar
     nada** e avisa. Basta usar outro e-mail ou reaproveitar o acesso existente.

   A saída no console traz tudo o que precisa ser repassado:

   ```
   Link do canal:      https://farolseguro.com.br/c/metalurgica-aco-forte-x7k2m9
   Link de acompanh.:  https://farolseguro.com.br/c/metalurgica-aco-forte-x7k2m9/acompanhar
   Área do admin:      https://farolseguro.com.br/admin/login
   E-mail:             maria@acoforte.com.br
   Senha:              (gerada ou informada)
   ```

   > Em produção, defina `APP_PUBLIC_URL` no ambiente para que os links usem o
   > domínio real. Sem ela, os links saem com `http://localhost:3000`.

3. **Envio dos acessos.** Enviamos ao contratante:
   - o **link do canal** (endereço público, não óbvio) — é o que os
     colaboradores usarão para registrar denúncias;
   - a **URL da área do administrador** (`/admin/login`) e as **credenciais do
     primeiro usuário** (e-mail + senha);
   - a orientação para **trocar a senha no primeiro acesso** e para **cadastrar
     os demais membros do comitê** na área de **Usuários** do painel.

4. **Divulgação interna.** A empresa divulga o canal internamente usando a página
   de **Divulgação** do painel administrativo, que exibe o link público e um
   **QR code** prontos para colar em intranet, e-mail, holerite ou cartaz.

## Quando uma assinatura é iniciada (cliente pago) — checklist OBRIGATÓRIO

A FAQ pública promete **NFS-e em toda cobrança**, e oferta pública vincula
(CDC art. 30 — check de segurança nº 7, 23/08/2026). A emissão automática é
ativada POR ASSINATURA, manualmente. Por isso, no dia em que uma empresa
iniciar a assinatura:

1. **Ativar a emissão automática de NFS-e na assinatura**, no painel do
   Asaas (2 cliques). No mesmo dia, sem exceção — quem percebe a falta é o
   financeiro do cliente, não nós.
2. Conferir **valor × ciclo** da assinatura no Asaas (condição de fundador
   registrada no app não muda o gateway sozinha — ver carta-fundador).
3. Se for cliente fundador: estado próprio para não cair em cobrança
   automática indevida (nota do programa fundador).

## Por que o link não é óbvio

O endereço do canal **não é** simplesmente `/c/nome-da-empresa`. Se fosse,
qualquer pessoa poderia adivinhar o link de qualquer empresa apenas escrevendo o
nome dela na URL — e chegar à página de registro de denúncias sem ter recebido o
link oficial.

Para evitar essa **descoberta por tentativa**, o slug carrega um **sufixo
aleatório** gerado com `crypto.randomBytes` (ex.:
`metalurgica-aco-forte-x7k2m9`). O sufixo usa um alfabeto sem caracteres
ambíguos (`a-z0-9` sem `0/o` e `1/l`), então continua fácil de ditar e digitar,
mas o espaço de combinações torna a adivinhação inviável na prática.

O canal continua **público** (quem tem o link entra sem senha, como deve ser um
canal de denúncias) — o sufixo apenas garante que só chega quem recebeu o
endereço oficial pelos canais da empresa.

Desde 23/08/2026 as páginas do canal também levam `noindex` (não aparecem em
buscador). Consequência a avisar ao gestor na divulgação: quem perder o link
recupera **pelos meios internos da empresa** (cartaz, intranet, holerite) —
nunca pela busca. E não bloquear `/c/` em um eventual `robots.txt`: o robô
precisa ler a página para ver o `noindex`.

## Recomendações jurídicas ao contratante (parecer de 25/07/2026)

Repassar à empresa no onboarding:

1. **Sigilo funcional da comissão** — quando o denunciante opta por se
   identificar, os dados tornam-se pessoais sensíveis (LGPD). A comissão de
   apuração deve ser formalmente treinada em sigilo funcional. O painel exibe
   um lembrete em todo relato identificado e registra cada acesso na trilha.
2. **Guarda das apurações concluídas** — orientar a empresa a conservar o
   relatório de conformidade em arquivo seguro pelo prazo prescricional
   trabalhista (5 anos na vigência do contrato / até 2 anos pós-desligamento,
   art. 7º, XXIX, CF/88).
3. **Trilha de auditoria** — é a evidência de diligência perante a Justiça do
   Trabalho e o MTE; nunca desabilitar ou editar manualmente o banco.
