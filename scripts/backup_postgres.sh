#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="/home/dio/backups/postgres"
DATE=$(date +%F_%H%M)
KEEP_DAYS=14

mkdir -p "$BACKUP_DIR"
HOST_FILE="$BACKUP_DIR/diocontickets_${DATE}.dump"

docker compose exec -T postgres pg_dump -U diocontickets -d diocontickets_db -Fc -f /tmp/backup.dump
docker compose cp postgres:/tmp/backup.dump "$HOST_FILE"
docker compose exec postgres rm /tmp/backup.dump

if ! head -c 5 "$HOST_FILE" | grep -q "PGDMP"; then
  echo "ERROR: backup is not PGDMP: $HOST_FILE" >&2
  exit 1
fi

find "$BACKUP_DIR" -name 'diocontickets_*.dump' -mtime +$KEEP_DAYS -delete

echo "Backup done: $HOST_FILE"
