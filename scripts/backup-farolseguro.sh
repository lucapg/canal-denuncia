#!/bin/bash
# Backup do banco SQLite do FarolSeguro, a cada 6h via cron, em disco local,
# com rotação de 14 dias (retenção maior que a dos demais apps por se tratar
# de dados de compliance — a trilha de auditoria é a evidência de diligência).
# Instalado em /home/ubuntu/scripts/backup-farolseguro.sh no VPS; a cópia
# canônica é versionada no repositório (scripts/backup-farolseguro.sh).
# Nome: farolseguro_YYYY-MM-DD_HHMMZ.db.gz (UTC)
set -euo pipefail

DB_SRC="/home/ubuntu/farolseguro-app/data/prod.db"
# Fora do checkout do app (auditoria 16/08/2026, achado A3): dentro de
# farolseguro-app/ um `git add -A` commitaria o banco. Só o dono lê o
# diretório e os arquivos (umask 077 + chmod 700) — o backup local fica em
# claro no mesmo host da APP_ENCRYPTION_KEY, então a permissão é a barreira.
DEST="/home/ubuntu/backups/farolseguro"
# INSTALAÇÃO da mudança de DEST (uma vez, antes de trocar o script na VPS):
#   mkdir -p /home/ubuntu/backups && chmod 700 /home/ubuntu/backups
#   mv /home/ubuntu/farolseguro-app/backups /home/ubuntu/backups/farolseguro
#   chmod 700 /home/ubuntu/backups/farolseguro && chmod 600 /home/ubuntu/backups/farolseguro/*
# Sem o mv, o `rclone sync` abaixo veria o diretório novo quase vazio e
# APAGARIA as cópias remotas no B2 (sync espelha exclusões).
RETENTION_DAYS=14
LOG="${DEST}/backup.log"
# Fase 2 — cópia externa: bucket privado no Backblaze B2 (free tier 10 GB).
# Credenciais ficam só em ~/.config/rclone/rclone.conf (remote "b2").
# O espelhamento sai pelo remote "b2crypt" (rclone crypt sobre o bucket):
# conteúdo E nomes de arquivo são cifrados no servidor antes do upload — o B2
# só recebe blobs opacos. As senhas do crypt (password/password2) vivem no
# rclone.conf da VPS (ofuscadas) e, em claro, no Bitwarden do Lucas (item
# "FarolSeguro — rclone crypt (backup B2)"); sem elas o backup remoto é
# irrecuperável — não perder. Rotacionadas em 16/08/2026 (remote passou a
# apontar para backups-v2/ no bucket).
B2_REMOTE="b2crypt:"

TS="$(date -u +%Y-%m-%d_%H%MZ)"
OUT="${DEST}/farolseguro_${TS}.db"

umask 077
mkdir -p "$DEST"
chmod 700 "$DEST"
log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" | tee -a "$LOG"; }

log "Iniciando backup (${TS})..."

# Snapshot consistente (SQLite BACKUP API — seguro com o app escrevendo/WAL)
sqlite3 "$DB_SRC" ".backup $OUT"
gzip -f "$OUT"
log "Backup: ${OUT}.gz ($(du -h "${OUT}.gz" | cut -f1))"

# Rotação: remove backups com mais de RETENTION_DAYS dias
DELETED="$(find "$DEST" -maxdepth 1 -name 'farolseguro_*.db.gz' -type f -mtime +"$RETENTION_DAYS" -print -delete | wc -l)"
log "Rotação: ${DELETED} arquivo(s) antigos removidos."

# Anexos de denúncias (data/anexos, já criptografados em disco): tar junto
# com o banco, mesma rotação. Sem anexos, não gera arquivo.
ANEXOS_SRC="/home/ubuntu/farolseguro-app/data/anexos"
if [ -d "$ANEXOS_SRC" ] && [ -n "$(ls -A "$ANEXOS_SRC" 2>/dev/null)" ]; then
  TAR_OUT="${DEST}/farolseguro-anexos_${TS}.tar.gz"
  tar -czf "$TAR_OUT" -C "$(dirname "$ANEXOS_SRC")" anexos
  log "Anexos: ${TAR_OUT} ($(du -h "$TAR_OUT" | cut -f1))"
  find "$DEST" -maxdepth 1 -name 'farolseguro-anexos_*.tar.gz' -type f -mtime +"$RETENTION_DAYS" -delete
fi

# Espelha as cópias no B2 (sync = a rotação local vale lá também). Se o
# remote não estiver configurado ou o envio falhar, o backup local já está
# feito — registra e segue, sem derrubar o script.
if command -v rclone >/dev/null 2>&1 && rclone listremotes 2>/dev/null | grep -q '^b2crypt:'; then
  if rclone sync "$DEST" "$B2_REMOTE" --include 'farolseguro_*.db.gz' --include 'farolseguro-anexos_*.tar.gz' >>"$LOG" 2>&1; then
    log "B2: espelhado em ${B2_REMOTE} ($(rclone ls "$B2_REMOTE" 2>/dev/null | wc -l) cópias remotas)."
  else
    log "B2: FALHA no espelhamento — backup local segue íntegro."
  fi
else
  log "B2: remote não configurado — cópia externa pulada."
fi

log "Concluído ($(ls -1 "$DEST"/farolseguro_*.db.gz 2>/dev/null | wc -l) cópias mantidas)."
