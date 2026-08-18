# Plano de Resposta a Incidentes — FarolSeguro

Documento operacional. Vale para a plataforma FarolSeguro (aplicação, banco,
anexos, backups e credenciais). É dimensionado para a operação real — uma
pessoa responde por todos os papéis técnicos — e por isso não inventa comitês:
o que existe aqui é o que será executado.

Última revisão: 16/08/2026. Revisão e teste: anuais (ver seção 10); teste de
restauração: trimestral (ver seção 11 e `docs/runbook-restauracao.md`).

## 1. Papéis

| Papel | Quem exerce | Responsabilidade |
| --- | --- | --- |
| **Encarregado de Dados — FarolSeguro** (lgpd@farolseguro.com.br) | Função exercida pelo responsável pela operação da plataforma | Conduz a resposta, decide classificação e comunicações, registra tudo |
| Controladora(s) | Cada empresa contratante, quanto aos dados do seu canal | Decide, com apoio do FarolSeguro, a comunicação à ANPD e aos titulares dos dados de denúncias |

Nos dados de denúncias o FarolSeguro é **operador**: o dever de comunicar a
ANPD e os titulares é da controladora (empresa contratante), com nosso apoio.
Nos dados de **gestores e contratantes** o FarolSeguro é **controlador** e
comunica diretamente.

## 2. Definições e classificação

- **Incidente de segurança:** qualquer evento adverso, confirmado ou sob
  suspeita, contra a confidencialidade, integridade ou disponibilidade do
  sistema (ex.: acesso não autorizado, vazamento de credencial, defacement,
  indisponibilidade maliciosa, perda de backup).
- **Incidente com dados pessoais (art. 48 LGPD):** o subconjunto que atinge
  dados pessoais e pode acarretar risco ou dano relevante aos titulares.

Toda ocorrência é classificada em até 24 horas da detecção:

1. **Evento** — sem comprometimento (ex.: pico de erros, tentativa bloqueada).
   Registrar e encerrar.
2. **Incidente de segurança sem dados pessoais** — conter, erradicar,
   registrar.
3. **Incidente com dados pessoais** — tudo do nível 2 **mais** avaliação de
   risco aos titulares (seção 5) e comunicações (seção 6).

Na dúvida entre 2 e 3, tratar como 3 até prova em contrário.

## 3. Detecção

Sinais que disparam este plano:

- **Alertas do backoffice** — e-mails automáticos de cadastro novo com sinais
  de atenção e a própria área /backoffice;
- **Logs do container** (`docker logs farolseguro-app`) — erros anômalos,
  volume atípico de requisições, falhas de autenticação em série;
- **Healthcheck / verificação de disponibilidade** — indisponibilidade da
  aplicação ou do canal público;
- **Log do backup** (`/home/ubuntu/backups/farolseguro/backup.log`) — falha
  ou ausência de backup;
- **Trilha de auditoria do painel** — ações administrativas inesperadas;
- **Avisos externos** — contratantes, denunciantes (via chat do caso),
  provedor de hospedagem, Cloudflare, pesquisadores de segurança.

Qualquer sinal recebido por terceiros deve ser respondido, nunca ignorado —
mesmo que a conclusão seja "evento sem impacto".

## 4. Contenção (primeiras horas)

Na ordem, conforme o caso:

1. **Isolar o container** afetado: `docker compose stop app` (ou desconectar
   da rede pública mantendo o container para perícia). O serviço fora do ar é
   preferível a exfiltração em andamento.
2. **Revogar sessões ativas** do painel: apagar os registros da tabela
   `Session` (as sessões são persistidas em banco; sem o registro, o cookie
   morre). Se a suspeita for sobre uma conta específica, revogar só as dela e
   suspendê-la.
3. **Trocar credenciais** potencialmente expostas: `BREVO_API_KEY`,
   `TURNSTILE_SECRET_KEY`, `BACKOFFICE_PASSWORD`, senha do VPS/SSH,
   credenciais do rclone (backup). A `APP_ENCRYPTION_KEY` só é rotacionada em
   procedimento planejado (exige recifrar os dados) — se houver suspeita de
   exposição dela, isso vira prioridade máxima do pós-incidente.
4. **Preservar evidências antes de destruí-las**: copiar logs do container,
   snapshot do banco e anotações com horário (UTC) de cada ação.

## 5. Avaliação de risco aos titulares

Responder por escrito, com o que se sabe no momento:

- Quais dados foram (ou podem ter sido) atingidos? Distinguir: conteúdo de
  denúncias (cifrado em repouso), dados de gestores (nome/e-mail), metadados
  de casos, backups.
- Os campos sensíveis estavam cifrados e a chave está íntegra? Vazamento de
  ciframento **sem** a chave reduz muito o risco; vazamento **com** a chave é
  o pior cenário.
- Quantos titulares e de quais controladoras?
- Há risco relevante (discriminação, retaliação a denunciante, fraude)? No
  contexto de canal de denúncias, qualquer possibilidade de reidentificação
  de denunciante é tratada como **risco relevante**.

## 6. Comunicação

- **À(s) controladora(s) afetada(s):** sem demora injustificada e, sempre que
  possível, em até 48 horas úteis da ciência (DPA, cláusula A6.1; Termo v9,
  cláusula 7.4), por e-mail ao
  responsável cadastrado, com: o que ocorreu, dados e titulares envolvidos,
  medidas tomadas e recomendadas, e apoio para a avaliação do art. 48.
- **À ANPD e aos titulares** (quando o FarolSeguro for o controlador — dados
  de gestores/contratantes — ou em apoio à controladora): nos termos do art.
  48 da LGPD e da regulamentação vigente da ANPD — hoje a Resolução CD/ANPD
  nº 15/2024, que fixa o prazo de **3 dias úteis** contados do conhecimento
  de que o incidente afetou dados pessoais (ou norma que a substitua).
  Comunicação pelo sistema oficial da ANPD. **[REVISÃO JURÍDICA]** — conferir
  a norma vigente no momento do incidente antes de contar o prazo.
- **Registro interno:** mesmo incidentes não comunicáveis são registrados com
  a justificativa da decisão de não comunicar (prestação de contas, art. 48
  § 3º).

Regra de tom: dizer o que se sabe, o que não se sabe e quando haverá nova
atualização. Nunca minimizar por escrito o que ainda não foi apurado.

## 7. Erradicação e recuperação

1. Identificar e eliminar a causa raiz (patch, dependência, configuração,
   credencial).
2. Reconstruir a partir de imagem/fonte limpos (`docker compose build` novo,
   nunca "remendar" container comprometido).
3. Restaurar dados do backup mais recente íntegro, se houve perda, seguindo
   `docs/runbook-restauracao.md` (baixar do B2 ou da cópia local →
   `integrity_check` → container de teste com a `APP_ENCRYPTION_KEY` →
   decifrar um relato → só então promover). Nunca religar sobre um banco não
   validado.
4. Subir código novo (patch da causa raiz) apenas pelo
   `scripts/deploy-farolseguro.sh`: ele exige árvore limpa, mostra o diff do
   schema, faz backup pré-deploy e espera o healthcheck — em incidente é
   quando mais se erra por pressa.
5. Religar com monitoramento reforçado nas 72 horas seguintes (logs diários).

## 8. Lições aprendidas

Em até 14 dias após o encerramento: registro curto (1 página) com linha do
tempo, causa raiz, o que funcionou, o que falhou e ações concretas com prazo.
Atualizar este plano se o incidente revelou lacuna nele.

## 9. Registro de incidentes

Manter registro cronológico (data, classificação, resumo, comunicações
feitas, lições) em local separado do servidor de produção. O registro é a
evidência de diligência perante controladoras e ANPD.

### 9.1. Encerramento do caso e descarte das evidências

Fixado no parecer jurídico de 18/08/2026
(`docs/revisao-juridica/parecer-3-2026-08-18.md`).

**O marco é o relatório interno conclusivo.** O caso se encerra na data de
emissão do relatório conclusivo do Encarregado — é esse o marco também quando
não houve comunicação à ANPD (incidente sem risco relevante, tratado
internamente). Havendo registro perante a ANPD, vale a data do encerramento
daquele registro, o que for posterior.

| O que | Prazo | Por quê |
| --- | --- | --- |
| **Evidências técnicas brutas** — logs efêmeros, dumps de memória, capturas de pacotes, cópias de arquivos coletadas na contenção | Descarte em até **30 dias** do encerramento | São o material mais sensível do incidente e não têm função depois de escrito o relatório |
| **Relatório interno conclusivo** (o consolidado, sem as evidências brutas) | **5 anos** da conclusão do caso | Prescrição cível (art. 206, § 5º, I do Código Civil) e prova de diligência perante controladoras e ANPD |

Na prática: ao fechar o relatório, apagar as cópias de evidência coletadas na
contenção (seção 4, item 4) e anotar no registro a data em que isso foi feito.
O relatório consolidado fica; ele é o que se apresenta se alguém perguntar
depois.

## 10. Teste anual

Uma vez por ano, executar um exercício de mesa (tabletop) com um cenário
realista — ex.: "credencial do painel de um gestor vazou" ou "a VPS foi
comprometida" — percorrendo as seções 2 a 6 deste plano, cronometrando as
etapas e registrando o resultado como se fosse um incidente real. Revisar o
plano na sequência.

Além do exercício anual, **a cada trimestre** executa-se uma restauração real
a partir do B2 conforme `docs/runbook-restauracao.md` (§1a a §4), com o
resultado registrado na tabela "Testes de restauração" do próprio runbook
(§6). Último teste registrado: 26/07/2026 (B2, `integrity_check` ok).

## 11. Custódia das chaves e o que precisa de cópia fora da VPS

Um backup só vale junto com as chaves que o abrem. Os `.db.gz` no B2 e no
disco da VPS guardam os campos sensíveis cifrados (AES-256-GCM); **sem a
`APP_ENCRYPTION_KEY` eles são metadado** — protocolo, datas, categoria — e
os relatos são irrecuperáveis. Por isso:

- A `APP_ENCRYPTION_KEY` tem **cópia offline obrigatória**, guardada pelo
  responsável **fora da VPS e separada do backup** (nunca no mesmo bucket,
  nunca no mesmo diretório, nunca no repositório): cofre/gerenciador de
  senhas com cópia fora de linha (impressa ou mídia removível em local
  físico distinto). Quem consegue o backup não pode, só com ele, ler os
  relatos; quem consegue a chave não tem os dados.
- Toda rotação ou geração de segredo termina com a atualização da cópia
  offline no mesmo ato — segredo sem cópia é segredo perdido no próximo
  incidente.

Além da chave de cifra, precisam de cópia no mesmo cofre (todos vivem hoje só
no `.env` da VPS ou no `rclone.conf`):

| Segredo | Para quê | Se perder |
| --- | --- | --- |
| `APP_ENCRYPTION_KEY` | decifrar relatos e anexos | **relatos irrecuperáveis** — não há como regenerar |
| Senhas do rclone crypt (`password`/`password2`; Keychain do Mac: `farolseguro-backup-crypt` e `farolseguro-backup-crypt-salt`) | abrir a cópia remota no B2 | cópia externa inútil; sobra só a local |
| Credenciais do B2 / `rclone.conf` | baixar a cópia remota | regeráveis no painel do Backblaze, mas custam tempo no pior momento |
| `BACKOFFICE_PASSWORD` | área interna /backoffice | regerável — mas o processo de reset exige acesso à VPS |
| `ASAAS_WEBHOOK_TOKEN` (e `ASAAS_API_KEY`) | cobrança: webhook do Asaas para o app | precisa recadastrar o webhook no painel Asaas com o token novo; até lá, pagamentos não confirmam |
| `BREVO_API_KEY`, `TURNSTILE_SITE_KEY`/`TURNSTILE_SECRET_KEY` | e-mail transacional e anti-bot | regeráveis nos respectivos painéis |
| Senha/chave SSH da VPS | tudo acima | recuperação pelo painel do provedor |

Verificação: o teste trimestral de restauração (`docs/runbook-restauracao.md`
§6) parte da cópia offline da chave e das senhas do Keychain — se o teste
passa, a custódia está provada; se falha, é incidente de nível 2.
