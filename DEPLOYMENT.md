# Daanova Deployment Guide

Daanova is prepared as one production web service:

```text
Browser -> HTTPS domain -> Express
                           |- /api/*  API
                           |- /health health checks
                           `- React single-page application

Express -> managed PostgreSQL
Express -> private S3-compatible object storage
```

Keeping the frontend and API on one origin makes the HttpOnly session cookie,
CSRF origin checks, and private Admin document previews work consistently.

## Required services

1. A Docker-compatible web host with HTTPS and persistent environment secrets.
2. Managed PostgreSQL with SSL, automated backups, and restricted credentials.
3. A private S3-compatible bucket for NGO documents and impact evidence.

The bucket must not allow public access. Files remain accessible only through
Daanova's authenticated API handlers.

## Required production environment

```text
NODE_ENV=production
PORT=5001
DATABASE_URL=postgresql://...
CLIENT_ORIGINS=https://your-daanova-domain.example
TRUST_PROXY_HOPS=1

PRIVATE_STORAGE_DRIVER=s3
S3_BUCKET=your-private-bucket
S3_REGION=your-region
S3_ENDPOINT=https://optional-s3-compatible-endpoint.example
S3_FORCE_PATH_STYLE=false

AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_SESSION_TOKEN=
```

Important:

- Set `CLIENT_ORIGINS` to the exact public origin without a trailing slash.
- Confirm the correct proxy-hop count with the selected hosting provider.
- Leave `S3_ENDPOINT` unset for AWS S3.
- Credentials can be omitted when the host supplies an attached IAM role.
- Never put production values in committed `.env` files.
- Build the frontend with an empty `VITE_API_URL`; it will use the same origin.

## Container build and local production check

```bash
docker build -t daanova .
```

Run it with production environment variables supplied by a secret file or the
hosting platform. The image:

1. installs reproducible dependencies using `npm ci`;
2. builds the React application;
3. generates Prisma Client;
4. runs `prisma migrate deploy`;
5. starts Express as a non-root user;
6. exposes `/health` for container health checks.

## Database release process

Migration history is stored in `server/prisma/migrations`.

Production uses:

```bash
cd server
npm run db:deploy
```

Never use `prisma migrate dev` against production.

Before a database release:

1. confirm an automated backup exists;
2. review the pending migration SQL;
3. run `npm run db:deploy`;
4. check `/health/database`;
5. test login and one read-only page for every role.

## College-demo database backups

The low-cost EC2 deployment runs PostgreSQL in the production Compose stack.
The `ops/backup-database.sh` script creates a PostgreSQL custom-format backup,
uploads it to the private S3 bucket under `database-backups/`, and deletes the
temporary local copy even if the upload fails.

The script uses the EC2 instance role. Do not create AWS access keys.

Install the backup service and timer on the EC2 instance:

```bash
sudo apt-get update
sudo apt-get install -y awscli
sudo install -m 0644 ops/daanova-backup.service /etc/systemd/system/daanova-backup.service
sudo install -m 0644 ops/daanova-backup.timer /etc/systemd/system/daanova-backup.timer
sudo systemctl daemon-reload
sudo systemctl enable --now daanova-backup.timer
```

Run and inspect a backup manually:

```bash
sudo systemctl start daanova-backup.service
sudo systemctl status daanova-backup.service --no-pager
sudo journalctl -u daanova-backup.service --no-pager -n 50
```

Configure an S3 lifecycle rule for the `database-backups/` prefix that expires
objects after 14 days. This bounds storage usage while retaining daily recovery
points.

To restore a selected backup, first take the application offline and download
the chosen object without printing credentials:

```bash
cd /opt/daanova
set -a
source .env.production
set +a
aws s3 cp \
  "s3://${S3_BUCKET}/database-backups/SELECTED_BACKUP.dump" \
  /tmp/daanova-restore.dump \
  --region "${S3_REGION}" \
  --only-show-errors
docker compose --env-file .env.production -f docker-compose.production.yml stop application
docker compose --env-file .env.production -f docker-compose.production.yml exec -T database \
  pg_restore \
  --username "${POSTGRES_USER}" \
  --dbname "${POSTGRES_DB}" \
  --clean \
  --if-exists \
  --no-owner \
  --no-privileges \
  < /tmp/daanova-restore.dump
rm -f /tmp/daanova-restore.dump
unset POSTGRES_DB POSTGRES_USER POSTGRES_PASSWORD CLIENT_ORIGINS S3_BUCKET S3_REGION
docker compose --env-file .env.production -f docker-compose.production.yml up -d application
```

Only perform a restore after selecting and verifying the intended backup.

## First Admin account

Supply `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PHONE`, and `ADMIN_PASSWORD` through
the hosting provider's secret manager, then run:

```bash
cd server
npm run admin:create
```

The command is idempotent: it does not create a duplicate Admin. Remove the
temporary Admin bootstrap secrets afterward if the provider permits it.

## Required launch checks

- `/health` returns HTTP 200.
- `/health/database` returns HTTP 200.
- Direct navigation to `/donor/dashboard`, `/ngo/dashboard`, and
  `/admin/dashboard` loads the React application.
- Login sets an HttpOnly, Secure, SameSite=Lax cookie.
- An unapproved origin cannot call unsafe API methods.
- NGO document upload survives a service restart.
- Private files cannot be opened by an unrelated user.
- A database backup can be restored into a temporary database.
- Platform logs and uptime alerts are enabled without logging secrets.

## Scaling note

The default rate limiter uses process memory. Run one application replica for
the first public release. Before horizontal scaling, configure a shared
rate-limit store such as managed Redis.
