#!/usr/bin/env bash
# Daily automated PostgreSQL backup (NFR-06: RPO <= 24h)
set -euo pipefail

BACKUP_DIR="/var/backups/hms"
mkdir -p "$BACKUP_DIR"
TIMESTAMP=$(date +"%Y-%m-%d_%H-%M-%S")
FILE="$BACKUP_DIR/hms_db_${TIMESTAMP}.sql.gz"

docker exec hms_postgres pg_dump -U "${POSTGRES_USER:-hms_user}" "${POSTGRES_DB:-hms_db}" | gzip > "$FILE"

# Keep last 14 days of backups
find "$BACKUP_DIR" -type f -name "*.sql.gz" -mtime +14 -delete
echo "[$(date)] Backup completed: $FILE"
