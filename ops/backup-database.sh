#!/usr/bin/env bash

set -Eeuo pipefail
umask 077

PROJECT_DIRECTORY="${DAANOVA_PROJECT_DIRECTORY:-/opt/daanova}"
ENVIRONMENT_FILE="${PROJECT_DIRECTORY}/.env.production"
COMPOSE_FILE="${PROJECT_DIRECTORY}/docker-compose.production.yml"
BACKUP_DIRECTORY="${DAANOVA_BACKUP_DIRECTORY:-/tmp/daanova-backups}"

if [[ ! -f "${ENVIRONMENT_FILE}" ]]; then
  echo "Production environment file not found: ${ENVIRONMENT_FILE}" >&2
  exit 1
fi

if [[ ! -f "${COMPOSE_FILE}" ]]; then
  echo "Production Compose file not found: ${COMPOSE_FILE}" >&2
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "${ENVIRONMENT_FILE}"
set +a

for variable_name in POSTGRES_DB POSTGRES_USER POSTGRES_PASSWORD S3_BUCKET S3_REGION; do
  if [[ -z "${!variable_name:-}" ]]; then
    echo "Required variable is missing: ${variable_name}" >&2
    exit 1
  fi
done

mkdir -p -m 700 "${BACKUP_DIRECTORY}"
chmod 700 "${BACKUP_DIRECTORY}"

timestamp="$(date -u +%Y-%m-%dT%H-%M-%SZ)"
backup_name="daanova-${timestamp}.dump"
backup_path="${BACKUP_DIRECTORY}/${backup_name}"

cleanup() {
  rm -f "${backup_path}"
}

trap cleanup EXIT

docker compose \
  --env-file "${ENVIRONMENT_FILE}" \
  -f "${COMPOSE_FILE}" \
  exec -T database \
  pg_dump \
  --username "${POSTGRES_USER}" \
  --dbname "${POSTGRES_DB}" \
  --format custom \
  --no-owner \
  --no-privileges \
  > "${backup_path}"

test -s "${backup_path}"

aws s3 cp \
  "${backup_path}" \
  "s3://${S3_BUCKET}/database-backups/${backup_name}" \
  --region "${S3_REGION}" \
  --sse AES256 \
  --only-show-errors

echo "Database backup uploaded successfully: database-backups/${backup_name}"
