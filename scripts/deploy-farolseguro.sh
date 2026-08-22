#!/bin/bash
# Deploy do FarolSeguro na VPS — o portão entre o `git push` e o container
# novo. Roda NA VPS, em /home/ubuntu/farolseguro-app, pelo operador (nunca
# por cron nem por agente): cada passo é visível e a decisão é humana.
#
# Por que existe (auditoria 16/08, M11): o container aplica
# `prisma db push --accept-data-loss` no start. Sem um backup imediatamente
# antes, um schema errado podia custar até 6 h de dados (janela do cron). Este
# script (1) exige árvore limpa, (2) mostra o que vai entrar — em especial o
# diff do prisma/schema.prisma —, (2.5) consulta o CI do commit que vai entrar
# e pede confirmação, (3) roda o backup completo
# (banco + anexos + espelho B2), (3.5) guarda a imagem que está no ar sob a tag
# :rollback, (4) só então puxa, reconstrói e sobe, (5) espera o healthcheck e
# mostra os logs. O backup protege os dados; o resguardo protege a volta.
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
# --- 2.5 O CI do commit que vai entrar -------------------------------------
# O script nunca olhou isto: era possível deployar um commit com CI VERMELHO
# sem nada avisar. A consulta é ao GitHub (gh, já autenticado nesta VPS), pelos
# dois jobs do ci.yml no SHA de origin/BRANCH — o commit que VAI entrar, não o
# que está no ar. De cada job vale a execução mais recente, e a recência é pelo
# `id`, NÃO por `started_at`: esse campo é nullable, e em jq null perde de
# qualquer string — um re-run ENFILEIRADO seria descartado do máximo e o script
# anunciaria o verde antigo, escondendo a execução cujo resultado ninguém
# conhece (medido no check de 22/08/2026; era o único falso verde do passo).
#
# Não bloqueia sozinho: quando o CI não está verde — ou não pôde ser
# consultado, que é estado diferente de "está ruim" e não pode virar silêncio —
# a confirmação passa a exigir uma palavra inteira em vez de "s". A fricção é
# proporcional, e a decisão continua humana.
#
# LIMITE HONESTO: verde aqui não diz que a IMAGEM funciona. Nenhum job constrói
# o Dockerfile (ver o cabeçalho de .github/dependabot.yml): o CI valida o
# código sobre o Node do runner. Um deploy que só troca a base passa verde sem
# nada ter sido construído.
# Três estados, não dois: "está ruim" e "não sei" são coisas diferentes, e
# chamar o segundo de primeiro seria mentir na tela do operador.
CI_ESTADO="desconhecido"
CI_RESUMO="não consultado"
ALVO_SHA="$(git rev-parse "origin/${BRANCH}")"
if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
  REPO_GH="$(gh repo view --json nameWithOwner -q .nameWithOwner 2>/dev/null || true)"
  if [ -n "$REPO_GH" ]; then
    # per_page=100 (o default é 30) para um commit com muitos re-runs não perder
    # a execução que importa. Sem `--paginate`: com --jq o gh aplicaria o filtro
    # por página, e o group_by veria só um pedaço.
    CI_RESUMO="$(gh api "repos/${REPO_GH}/commits/${ALVO_SHA}/check-runs?per_page=100" \
      --jq '[.check_runs[] | select(.name == "verificar" or .name == "segredos")]
            | group_by(.name) | map(max_by(.id))
            | map(.name + ":" + .status + ":" + (.conclusion // "pendente")) | join("  ")' \
      2>/dev/null || true)"
    if [ -z "$CI_RESUMO" ]; then
      CI_ESTADO="desconhecido"
      CI_RESUMO="nenhum job do CI encontrado para este commit (ainda não rodou?)"
    else
      CI_ESTADO="nao-verde"
      case "$CI_RESUMO" in
        *"verificar:completed:success"*)
          case "$CI_RESUMO" in *"segredos:completed:success"*) CI_ESTADO="verde" ;; esac
          ;;
      esac
    fi
  else
    CI_RESUMO="gh não resolveu o repositório (remote com alias?)"
  fi
else
  CI_RESUMO="gh ausente ou sem autenticação nesta máquina"
fi

echo
if [ "$CI_ESTADO" = "verde" ]; then
  log "CI do commit $(git rev-parse --short "origin/${BRANCH}"): VERDE — ${CI_RESUMO}"
  read -r -p "Prosseguir com backup + deploy? [s/N] " RESP
  case "$RESP" in s|S|sim|SIM) ;; *) log "Abortado pelo operador."; exit 0 ;; esac
else
  if [ "$CI_ESTADO" = "nao-verde" ]; then
    echo "ATENÇÃO — o CI deste commit NÃO está verde:"
  else
    echo "ATENÇÃO — não foi possível SABER o estado do CI deste commit:"
  fi
  echo "  ${CI_RESUMO}"
  echo "Deployar assim é decisão sua; confira antes no GitHub."
  read -r -p "Para prosseguir MESMO ASSIM, digite  deploy-sem-ci  (qualquer outra coisa aborta): " RESP
  case "$RESP" in
    deploy-sem-ci) log "Operador confirmou deploy com CI ${CI_ESTADO}: ${CI_RESUMO}" ;;
    *) log "Abortado pelo operador."; exit 0 ;;
  esac
fi

# --- 3. Backup pré-deploy --------------------------------------------------
# O mesmo script do cron (banco via BACKUP API + tar dos anexos + espelho B2).
# Se ele falhar, o deploy não acontece: sem ponto de retorno não se mexe no
# schema de produção.
[ -x "$BACKUP_SCRIPT" ] || falha "backup ${BACKUP_SCRIPT} não encontrado ou sem permissão de execução."
log "Backup pré-deploy..."
if ! "$BACKUP_SCRIPT"; then
  falha "backup pré-deploy falhou — deploy cancelado. Veja o log do backup antes de tentar de novo."
fi

# --- 3.5 Resguardo da imagem atual -----------------------------------------
# O backup protege os DADOS; isto protege a VOLTA. Sem ele, desfazer um deploy
# ruim é `git reset --hard` + build completo: vários minutos com o serviço
# fora, e — pior — reconstruindo sobre a referência do commit ANTIGO, que pode
# ter andado desde então (foi tag flutuante até 8b26d63). Com a imagem
# guardada, voltar é retaggear e subir: segundos, sem build e sem rede, para
# exatamente o que estava no ar.
#
# A tag é FIXA (:rollback), não uma por commit: sobrescrever a cada deploy
# retém UMA imagem extra em vez de acumular uma por deploy — e o disco da VPS
# é finito. O resguardo é sempre o deploy imediatamente anterior, que é o que
# um rollback quer; só há UM nível de volta.
#
# RESSALVA: a tag protege do `docker image prune` (que só leva dangling), mas
# NÃO de `docker image prune -a` nem de `docker system prune -a`, que removem
# toda imagem sem container em uso, taggeada inclusive. Não há prune agendado
# nesta VPS (crontab, cron.d e timers conferidos em 22/08/2026); se um dia
# houver, ou se alguém rodar `-a` à mão, o resguardo evapora em silêncio e a
# volta rápida deixa de existir sem o script saber.
#
# Limite conhecido do corte `%%:*`: acerta nome puro, com tag e com registry
# sem porta (ghcr.io/x/y:v1). Com registry COM porta (host:5000/repo) ele come
# o host. Este projeto constrói local, sem registry — se um dia publicar numa,
# revise esta linha.
RESGUARDO=""
IMG_ID="$(docker inspect --format '{{.Image}}' "$CONTAINER" 2>/dev/null || true)"
IMG_NOME="$(docker inspect --format '{{.Config.Image}}' "$CONTAINER" 2>/dev/null || true)"
# `.Config.Image` vem como `sha256:…` quando o container nasceu de um ID em vez
# de um nome. Aí o corte produziria `sha256:rollback` — nome válido, o `docker
# tag` teria SUCESSO, e o script prometeria uma volta que não devolve nada.
case "$IMG_NOME" in
  "" | sha256:*) NOME_UTIL="nao" ;;
  *) NOME_UTIL="sim" ;;
esac

if [ -z "$IMG_ID" ]; then
  # Primeiro deploy, ou container ausente: não há o que resguardar.
  log "Sem container em execução — nada a resguardar (não haverá volta rápida nesta rodada)."
elif [ "$NOME_UTIL" = "nao" ]; then
  log "AVISO: o container não expõe um NOME de imagem (roda a partir de um ID) — sem volta rápida nesta rodada."
else
  RESGUARDO="${IMG_NOME%%:*}:rollback"
  if docker tag "$IMG_ID" "$RESGUARDO"; then
    log "Resguardo: ${RESGUARDO} = imagem de $(git rev-parse --short HEAD) (a que está no ar agora)."
  else
    RESGUARDO=""
    log "AVISO: não consegui taggear a imagem atual; segue sem volta rápida."
  fi
fi

# --- 4. Atualizar o código -------------------------------------------------
# Merge do SHA JÁ FIXADO no passo 2.5, não um pull novo: entre a consulta e
# aqui alguém pode ter empurrado outro commit, e o script entregaria código
# cujo CI ninguém viu e cujo diff de schema ninguém aprovou. O objeto já está
# local desde o fetch do passo 2. `merge --ff-only` mantém a branch (um
# `checkout <sha>` deixaria detached HEAD e quebraria os deploys seguintes).
log "git merge --ff-only ${ALVO_SHA} (o commit consultado no passo 2.5)..."
git merge --ff-only "$ALVO_SHA"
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
  if [ -n "$RESGUARDO" ]; then
    log "Volta rápida disponível por ${RESGUARDO} (imagem anterior). Some sozinha no próximo deploy."
  fi
else
  log "ATENÇÃO: ${CONTAINER} está '${STATUS}' após ${HEALTH_TIMEOUT}s."
  if [ -n "$RESGUARDO" ]; then
    log "VOLTA RÁPIDA (segundos, sem build), NESTA ordem:"
    log "  1) git reset --hard <hash-anterior>   # primeiro o código: senão o log deste script passa a nomear um commit que não é o que roda"
    log "  2) docker tag ${RESGUARDO} ${IMG_NOME} && docker compose up -d --no-build --force-recreate app"
  fi
  log "Investigue com  docker logs -f ${CONTAINER}  — para voltar reconstruindo: git reset --hard <hash-anterior> && docker compose build app && docker compose up -d app;"
  log "e, se o schema mudou, restaure o backup pré-deploy (docs/runbook-restauracao.md)."
  exit 1
fi
