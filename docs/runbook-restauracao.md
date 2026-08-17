# Runbook — restauração do FarolSeguro a partir do backup

Procedimento passo a passo para levantar o FarolSeguro **do zero** a partir de
uma cópia de segurança, validar que os dados abrem (inclusive os campos
cifrados) e, se for o caso, promover a cópia a produção. Vale tanto para o
teste trimestral quanto para o incidente real (perda da VPS, banco corrompido,
schema aplicado errado num deploy).

Complementa `docs/plano-resposta-incidentes.md` (§7 e §11) e
`scripts/backup-farolseguro.sh` (como o backup é feito); o §5b trata do outro
uso da cópia — a entrega à contratante no encerramento, com o termo de
recebimento de `docs/termo-recebimento-backup.md` (DPA A8.4). Última revisão:
17/08/2026.

Regras que não se negociam:

- **Nunca testar em cima do `prod.db`.** Todo teste acontece num diretório
  separado e num container separado, com a app de produção intocada.
- **Sem a `APP_ENCRYPTION_KEY` os relatos são irrecuperáveis.** O backup
  restaura o banco; só a chave abre descrição, local, identidade e anexos.
  Backup sem chave é metadado.
- **Sem as senhas do rclone crypt a cópia do B2 é irrecuperável.** O bucket só
  guarda blobs opacos (conteúdo e nomes cifrados).

## 0. Pré-requisitos e onde estão as chaves

| Item | Onde vive | Onde está a cópia de segurança |
| --- | --- | --- |
| `APP_ENCRYPTION_KEY` (32 bytes hex) | `/home/ubuntu/farolseguro-app/.env` na VPS | **Cofre offline do responsável**, fora da VPS e fora do bucket de backup (ver plano §11). Se essa cópia não existir hoje, criar antes de qualquer outra coisa deste runbook. |
| Senhas do rclone crypt (`password` e `password2`) | `~/.config/rclone/rclone.conf` na VPS (remote `b2crypt`) | Bitwarden do Lucas: nota segura **"FarolSeguro — rclone crypt (backup B2)"**, campos ocultos `password` e `password2`. (Rotacionadas em 16/08/2026; os itens antigos do Keychain do Mac foram removidos.) |
| Credenciais do B2 (key id / application key) | `~/.config/rclone/rclone.conf` na VPS (remote `b2`) | Painel do Backblaze (gera-se outra); cópia do `rclone.conf` no cofre offline. |
| `rclone.conf` completo | `~/.config/rclone/rclone.conf` na VPS | Cópia no cofre offline — evita ter que remontar os remotes de memória. |
| Demais segredos do `.env` (`BACKOFFICE_PASSWORD`, `BREVO_API_KEY`, `TURNSTILE_*`, `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN`, `OLLAMA_*`) | `.env` na VPS | Cofre offline (lista em plano §11). Não são necessários para **ler** os dados; são necessários para o serviço voltar completo. |

Ferramentas na máquina onde a restauração acontece (VPS ou outra): `docker`
com compose v2, `sqlite3`, `gzip`, `tar`, `rclone` (só para baixar do B2), o
checkout do repositório (`git clone` — o `Dockerfile` e o `docker-compose.yml`
saem dele).

Onde os backups estão:

- **Local (VPS):** `/home/ubuntu/backups/farolseguro/` — caminho vigente desde
  16/08/2026 (antes ficava em `~/farolseguro-app/backups`; cópias antigas podem
  ainda estar lá). Rotação de 14 dias, a cada 6 h.
- **Remoto (B2, cifrado):** remote `b2crypt:` do rclone, espelho do diretório
  local (mesma rotação).
- Nomes: `farolseguro_YYYY-MM-DD_HHMMZ.db.gz` (banco, UTC) e
  `farolseguro-anexos_YYYY-MM-DD_HHMMZ.tar.gz` (anexos, já cifrados em disco;
  só existe quando há anexos).

## 1. Obter a cópia

Trabalhe sempre num diretório de restauração próprio:

```bash
mkdir -p /home/ubuntu/restore-teste && cd /home/ubuntu/restore-teste
```

**a) A partir do B2** (cenário de perda da VPS, ou teste trimestral — é o
caminho que precisa ser provado):

```bash
rclone ls b2crypt:                                # nomes já decifrados pelo crypt
rclone copy b2crypt:farolseguro_<ts>.db.gz .
rclone copy b2crypt:farolseguro-anexos_<ts>.tar.gz .   # se existir para esse <ts>
```

Se estiver numa máquina nova, monte o `rclone.conf` antes: remote `b2` (tipo
b2, key id + application key) e remote `b2crypt` (tipo crypt, `remote =
b2:<bucket>/backups-v2`, `password`/`password2` do Bitwarden, obscurecidos com `rclone
obscure`), ou copie o `rclone.conf` do cofre.

**b) A partir da cópia local** (banco corrompido, deploy errado, VPS íntegra):

```bash
ls -lt /home/ubuntu/backups/farolseguro/ | head
cp /home/ubuntu/backups/farolseguro/farolseguro_<ts>.db.gz .
cp /home/ubuntu/backups/farolseguro/farolseguro-anexos_<ts>.tar.gz .   # se existir
```

Escolha o `<ts>` **anterior** ao evento que se quer desfazer (o deploy, a
corrupção). No caso de deploy, o `scripts/deploy-farolseguro.sh` gera um
backup imediatamente antes do `git pull` — é esse.

## 2. Descompactar e verificar a integridade

```bash
gunzip -k farolseguro_<ts>.db.gz            # -k mantém o .gz
sqlite3 farolseguro_<ts>.db "PRAGMA integrity_check;"   # esperado: ok
sqlite3 farolseguro_<ts>.db "SELECT COUNT(*) FROM Company;"
sqlite3 farolseguro_<ts>.db "SELECT COUNT(*) FROM Report;"
sqlite3 farolseguro_<ts>.db "SELECT COUNT(*) FROM Attachment;"
sqlite3 farolseguro_<ts>.db "SELECT MAX(createdAt) FROM Report;"   # último relato na cópia
```

Anote os números: eles entram no registro (§6) e servem para comparar com o
que o painel mostrar. Se o `integrity_check` não devolver `ok`, descarte a
cópia e volte ao passo 1 com o `<ts>` anterior.

## 3. Restaurar os anexos

Os arquivos em `anexos/<reportId>/<attachmentId>.bin` já estão cifrados com a
mesma `APP_ENCRYPTION_KEY`; o tar preserva a estrutura que a app espera em
`/app/data/anexos`:

```bash
mkdir -p dados
cp farolseguro_<ts>.db dados/prod.db
tar -xzf farolseguro-anexos_<ts>.tar.gz -C dados/     # cria dados/anexos/...
ls dados/anexos | head
# o container roda como uid 1001 (nodejs) e precisa escrever no diretório
sudo chown -R 1001:1001 dados
```

Sem tar de anexos para o `<ts>` escolhido, o painel abre normalmente e o
download de anexos apenas responde "não encontrado" — o relato em si está no
banco.

## 4. Container de TESTE (sem tocar na produção)

Sobe a **mesma imagem** da produção, com o diretório de restauração montado em
`/app/data`, porta publicada só em `127.0.0.1` e nenhuma integração externa
(sem Brevo, Turnstile, Asaas, Ollama — assim o teste não manda e-mail nem
mexe em cobrança). O container roda o `prisma db push` no start, como em
produção; ele ajusta a cópia ao schema atual do código, o que é o
comportamento esperado numa restauração.

```bash
cd /home/ubuntu/farolseguro-app
IMG="$(docker compose images -q app)"     # imagem já construída da produção
# fora da VPS: git clone do repositório + docker compose build app, e use a imagem resultante

APP_KEY="<APP_ENCRYPTION_KEY do cofre / do .env>"
docker run -d --name farolseguro-restore-teste \
  --init --security-opt no-new-privileges:true \
  -p 127.0.0.1:3100:3000 \
  -v /home/ubuntu/restore-teste/dados:/app/data \
  -e NODE_ENV=production -e TZ=America/Sao_Paulo \
  -e DATABASE_URL=file:/app/data/prod.db \
  -e APP_ENCRYPTION_KEY="$APP_KEY" \
  "$IMG"

docker logs -f farolseguro-restore-teste     # até "Ready"; Ctrl-C
```

Validar que a cópia **abre e decifra**:

1. Do Mac, túnel: `ssh -L 3100:127.0.0.1:3100 vps` e abra
   `http://localhost:3100/admin` (o cookie de sessão é `Secure`; Chrome e
   Firefox aceitam em `localhost` — se o login "não pegar", troque de
   navegador).
2. Entre com um gestor real (as senhas são hash no banco — as credenciais de
   produção valem na cópia).
3. Abra um relato existente e confira que a **descrição aparece em texto
   claro** (não erro de descriptografia) e que um anexo baixa e abre. Isso
   prova a chave certa + backup íntegro. Descrição ilegível/erro = chave
   errada; pare e localize a chave correta antes de seguir.
4. Compare o número de relatos com a contagem do passo 2.

Sem acesso a nenhuma conta de gestor (ou para uma prova rápida sem painel),
decifre um campo direto da cópia com a chave — mesmo formato de
`src/lib/caso/crypto.ts` (base64 de iv[12] ‖ tag[16] ‖ ciphertext, AES-256-GCM):

```bash
ENC="$(sqlite3 dados/prod.db 'SELECT descriptionEnc FROM Report ORDER BY createdAt DESC LIMIT 1;')"
APP_ENCRYPTION_KEY="$APP_KEY" node -e '
  const c = require("crypto");
  const k = Buffer.from(process.env.APP_ENCRYPTION_KEY, "hex");
  const raw = Buffer.from(process.argv[1], "base64");
  const d = c.createDecipheriv("aes-256-gcm", k, raw.subarray(0, 12));
  d.setAuthTag(raw.subarray(12, 28));
  console.log(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8"));
' "$ENC"
```

Texto legível = chave certa. `Unsupported state or unable to authenticate
data` = chave errada. O texto é conteúdo de denúncia real: não copie para
lugar nenhum além do terminal.

Encerrar o teste:

```bash
docker rm -f farolseguro-restore-teste
```

No **teste trimestral**, pare aqui e registre em §6. O diretório
`/home/ubuntu/restore-teste` pode ser removido (`rm -rf`) — ele contém dados
reais decifráveis; não deixar cópias soltas.

## 5. Promover a cópia a produção (só no incidente real)

Somente depois do passo 4 ter provado a cópia. Mantém o `prod.db` atual
guardado — nunca sobrescreve sem cópia.

```bash
cd /home/ubuntu/farolseguro-app
docker compose stop app

TS="$(date -u +%Y-%m-%d_%H%MZ)"
mkdir -p /home/ubuntu/backups/farolseguro/pre-restauracao
cp data/prod.db     "/home/ubuntu/backups/farolseguro/pre-restauracao/prod_${TS}.db"
[ -f data/prod.db-wal ] && cp data/prod.db-wal "/home/ubuntu/backups/farolseguro/pre-restauracao/prod_${TS}.db-wal"
[ -d data/anexos ] && tar -czf "/home/ubuntu/backups/farolseguro/pre-restauracao/anexos_${TS}.tar.gz" -C data anexos

# troca o banco (e remove WAL/SHM antigos, que pertencem ao arquivo anterior)
rm -f data/prod.db-wal data/prod.db-shm
cp /home/ubuntu/restore-teste/dados/prod.db data/prod.db
# anexos: só se a restauração for do conjunto inteiro (perda de disco);
# num rollback de schema os anexos atuais continuam válidos e ficam como estão
# rsync -a /home/ubuntu/restore-teste/dados/anexos/ data/anexos/

docker compose up -d app
docker inspect --format '{{.State.Health.Status}}' farolseguro-app   # até healthy
docker logs --tail 30 farolseguro-app
```

Depois de religar: entrar no painel de produção, abrir um relato, conferir
que decifra; avisar as contratantes afetadas se houve perda de relatos entre
o `<ts>` da cópia e o incidente (plano §6); rodar
`/home/ubuntu/scripts/backup-farolseguro.sh` para ter uma cópia do estado
restaurado.

Se a VPS foi perdida por completo: `git clone` do repositório em
`/home/ubuntu/farolseguro-app`, recriar o `.env` a partir do cofre (§0),
recriar a rede `npm_default` do proxy e o `rclone.conf`, `docker compose build
app`, e então os passos 3–5 com `data/` no lugar de `restore-teste/dados`.

## 5b. Entrega da cópia no encerramento do contrato (DPA A8.4)

Não é restauração: é o outro uso da cópia de segurança — entregar à empresa
que encerrou o contrato, antes de eliminar os dados. O documento a usar é
`docs/termo-recebimento-backup.md` ("Termo de Entrega e Recebimento de Cópia
de Segurança (Backup de Encerramento)", modelo do parecer jurídico de
17/08/2026), exigido pela cláusula **A8.4** do DPA.

1. Gerar a cópia cifrada dos dados do canal (banco e anexos vigentes) da
   empresa e calcular `shasum -a 256` do arquivo.
2. Preencher o termo (`[RAZÃO SOCIAL]`, `[CNPJ]`, `[SLUG/IDENTIFICADOR]`,
   `[NOME_DO_ARQUIVO.enc]`, `[INSERIR_HASH_HEXADECIMAL]`, cidade e data) e
   enviá-lo junto da cópia; a chave de descriptografia vai por canal seguro
   separado, ao administrador da conta.
3. **Só depois** de formalizado o recebimento — ou transcorridos 30 dias da
   disponibilização sem impugnação — executar a eliminação definitiva (DPA
   A8.3), preservando o que a Política de Retenção manda guardar por 5 anos
   (registro do aceite e trilha contratual, faturamento/NFS-e e registro de
   emissão de relatórios à fiscalização).
4. Arquivar o termo assinado junto do registro do encerramento.

## 6. Testes de restauração (registro)

Periodicidade: **trimestral** (janeiro, abril, julho, outubro), sempre a
partir do B2 — é o caminho que só se descobre quebrado quando se precisa
dele. Cada teste percorre §1a → §4 e registra aqui:

| Data | Cópia usada | Origem | Resultado |
| --- | --- | --- | --- |
| 26/07/2026 | `farolseguro_<ts>.db.gz` | B2 (`b2crypt:`) | restauração a partir do B2 testada (`integrity_check` ok) |
| 16/08/2026 | `farolseguro_2026-08-16_1210Z.db.gz` | local (VPS) | só a etapa 2 (auditoria): `integrity_check` ok, 3 empresas / 36 relatos / 142 eventos de auditoria; cópia temporária apagada. Espelho B2 em dia (12:10Z). Não subiu container de teste. |
| __/10/2026 | | B2 | |

Se um teste falhar, isso é um incidente de nível 2 (plano §2): abrir registro,
corrigir a causa (chave, rclone, rotação, permissão), repetir o teste e só
então fechar.
