#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/var/backups/all-in-one}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date -u +%Y%m%d_%H%M%S)"
FILE="$BACKUP_DIR/db_${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"

echo "Creating compressed PostgreSQL backup: $FILE"
docker compose exec -T postgres pg_dump -U "${POSTGRES_USER}" "${POSTGRES_DB}" | gzip > "$FILE"

echo "Pruning backups older than ${RETENTION_DAYS} days..."
find "$BACKUP_DIR" -type f -name "db_*.sql.gz" -mtime +"$RETENTION_DAYS" -delete

echo "Backup complete: $(du -h "$FILE" | cut -f1)"
