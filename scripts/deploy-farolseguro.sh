#!/bin/bash
# Deploy do FarolSeguro na VPS — o portão entre o `git push` e o container
# novo. Roda NA VPS, em /home/ubuntu/farolseguro-app, pelo operador (nunca
# por cron nem por agente): cada passo é visível e a decisão é humana.
#
# Por que existe (auditoria 16/08, M11): o container aplica
# `prisma db push --accept-data-loss` no start. Sem um backup imediatamente
# antes, um schema errado podia custar até 6 h de dados (janela do cron). Este
# script (1) exige árvore limpa, (2) mostra o que vai entrar — em especial o
# diff do prisma/schema.prisma — e pede confirmação, (3) roda o backup completo
# (banco + anexos + espelho B2), (4) só então puxa, reconstrói e sobe,
# (5) espera o healthcheck e mostra os logs.
#
# Uso (na VPS):
#   cd /home/ubuntu/farolseguro-app && bash scripts/deploy-farolseguro.sh
#
# Não faz push, não altera nada fora de git/docker; a única saída de rede é o
# `git fetch`/`pull` e o build/pull de imagens do próprio docker compose.
# A cópia canônica é versionada no repositório (scripts/deploy-farolseguro.sh);
# a VPS usa a do checkout, portanto ela mesma se atualiza no `git pull`.
set -euo pipefail

APP_DIR="/home/ubuntu/farolseguro-app"
BACKUP_SCRIPT="/home/ubuntu/scripts/backup-farolseguro.sh"
CONTAINER="farolseguro-app"
BRANCH="main"
# Tempo máximo esperando o healthcheck do container (segundos). O Dockerfile
# define start-period=30s + 3 tentativas de 30s: 3 min cobre a subida normal.
HEALTH_TIMEOUT=180

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }
falha() { log "ERRO: $*"; exit 1; }

cd "$APP_DIR" || falha "diretório ${APP_DIR} não encontrado."

# --- 1. Árvore limpa -------------------------------------------------------
# Um `git pull --ff-only` com alterações locais falha no meio ou, pior, mistura
# um ajuste feito à mão na VPS com o commit que chega. Aqui a regra é: o que
# roda em produção é exatamente um commit do repositório.
if [ -n "$(git status --porcelain)" ]; then
  git status --short
  falha "há alterações locais não versionadas na VPS.
  - Se foi um ajuste temporário: descarte com  git checkout -- . && git clean -fd
  - Se precisa ficar: commite no repositório (pelo Mac) e faça push antes.
  O deploy só segue com a árvore limpa."
fi

# --- 2. O que vai entrar ---------------------------------------------------
log "Buscando origin/${BRANCH}..."
git fetch --quiet origin "$BRANCH"

NOVOS="$(git log --oneline "HEAD..origin/${BRANCH}")"
if [ -z "$NOVOS" ]; then
  log "Nada novo em origin/${BRANCH} (HEAD já é $(git rev-parse --short HEAD))."
  read -r -p "Reconstruir e subir mesmo assim? [s/N] " RESP
  case "$RESP" in s|S|sim|SIM) ;; *) log "Abortado."; exit 0 ;; esac
else
  echo
  echo "Commits que vão entrar:"
  echo "$NOVOS" | sed 's/^/  /'
fi

# O diff do schema é a parte que merece leitura atenta: `db push
# --accept-data-loss` no start do container aplica silenciosamente qualquer
# remoção de coluna/tabela.
SCHEMA_DIFF="$(git diff "HEAD..origin/${BRANCH}" -- prisma/schema.prisma)"
echo
if [ -n "$SCHEMA_DIFF" ]; then
  echo "ATENÇÃO — prisma/schema.prisma MUDA neste deploy:"
  echo "$SCHEMA_DIFF"
  echo
  echo "Confira se há remoção/renomeação de coluna ou tabela: o container aplica"
  echo "'prisma db push --accept-data-loss' no start, sem perguntar."
else
  echo "prisma/schema.prisma: sem alteração."
fi
echo
read -r -p "Prosseguir com backup + deploy? [s/N] " RESP
case "$RESP" in s|S|sim|SIM) ;; *) log "Abortado pelo operador."; exit 0 ;; esac

# --- 3. Backup pré-deploy --------------------------------------------------
# O mesmo script do cron (banco via BACKUP API + tar dos anexos + espelho B2).
# Se ele falhar, o deploy não acontece: sem ponto de retorno não se mexe no
# schema de produção.
[ -x "$BACKUP_SCRIPT" ] || falha "backup ${BACKUP_SCRIPT} não encontrado ou sem permissão de execução."
log "Backup pré-deploy..."
if ! "$BACKUP_SCRIPT"; then
  falha "backup pré-deploy falhou — deploy cancelado. Veja o log do backup antes de tentar de novo."
fi

# --- 4. Atualizar o código -------------------------------------------------
log "git pull --ff-only origin ${BRANCH}..."
git pull --ff-only origin "$BRANCH"
log "Agora em $(git rev-parse --short HEAD): $(git log -1 --pretty=%s)"

# --- 5. Reconstruir e subir ------------------------------------------------
log "docker compose build app..."
docker compose build app
log "docker compose up -d app..."
docker compose up -d app

# --- 6. Esperar o healthcheck ---------------------------------------------
# O container só está "de pé" quando o healthcheck do Dockerfile (GET / < 500)
# passa. Enquanto isso o `db push` roda; se ele falhar o container reinicia em
# loop e o status nunca chega a healthy — o timeout pega esse caso.
log "Aguardando healthcheck de ${CONTAINER} (até ${HEALTH_TIMEOUT}s)..."
INICIO=$(date +%s)
STATUS="desconhecido"
while :; do
  STATUS="$(docker inspect --format '{{.State.Health.Status}}' "$CONTAINER" 2>/dev/null || echo "sem-container")"
  if [ "$STATUS" = "healthy" ]; then
    break
  fi
  if [ $(( $(date +%s) - INICIO )) -ge "$HEALTH_TIMEOUT" ]; then
    break
  fi
  sleep 5
done

echo
echo "Últimas linhas do log:"
docker logs --tail 30 "$CONTAINER" 2>&1 | sed 's/^/  /'
echo

if [ "$STATUS" = "healthy" ]; then
  log "Deploy concluído: ${CONTAINER} healthy em $(git rev-parse --short HEAD)."
else
  log "ATENÇÃO: ${CONTAINER} está '${STATUS}' após ${HEALTH_TIMEOUT}s."
  log "Investigue com  docker logs -f ${CONTAINER}  — para voltar ao commit anterior: git reset --hard <hash-anterior> && docker compose build app && docker compose up -d app;"
  log "e, se o schema mudou, restaure o backup pré-deploy (docs/runbook-restauracao.md)."
  exit 1
fi
