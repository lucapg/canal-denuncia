#!/bin/bash
# Backup do banco SQLite do FarolSeguro, a cada 6h via cron, em disco local,
# com rotação de 14 dias (retenção maior que a dos demais apps por se tratar
# de dados de compliance — a trilha de auditoria é a evidência de diligência).
# Instalado em /home/ubuntu/scripts/backup-farolseguro.sh no VPS; a cópia
# canônica é versionada no repositório (scripts/backup-farolseguro.sh).
# Nome: farolseguro_YYYY-MM-DD_HHMMZ.db.gz (UTC)
set -euo pipefail

DB_SRC="/home/ubuntu/farolseguro-app/data/prod.db"
DEST="/home/ubuntu/farolseguro-app/backups"
RETENTION_DAYS=14
LOG="${DEST}/backup.log"

TS="$(date -u +%Y-%m-%d_%H%MZ)"
OUT="${DEST}/farolseguro_${TS}.db"

mkdir -p "$DEST"
log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" | tee -a "$LOG"; }

log "Iniciando backup (${TS})..."

# Snapshot consistente (SQLite BACKUP API — seguro com o app escrevendo/WAL)
sqlite3 "$DB_SRC" ".backup $OUT"
gzip -f "$OUT"
log "Backup: ${OUT}.gz ($(du -h "${OUT}.gz" | cut -f1))"

# Rotação: remove backups com mais de RETENTION_DAYS dias
DELETED="$(find "$DEST" -maxdepth 1 -name 'farolseguro_*.db.gz' -type f -mtime +"$RETENTION_DAYS" -print -delete | wc -l)"
log "Rotação: ${DELETED} arquivo(s) antigos removidos."

log "Concluído ($(ls -1 "$DEST"/farolseguro_*.db.gz 2>/dev/null | wc -l) cópias mantidas)."
