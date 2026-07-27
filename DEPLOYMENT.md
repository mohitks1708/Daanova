# Daanova Production Deployment Runbook

Last updated: 23 July 2026

This guide documents the actual budget-conscious AWS deployment used by
Daanova. Replace placeholders with your own values and never commit production
secrets.

## Current Architecture

```text
GitHub push
→ GitHub Actions builds linux/amd64 image
→ GitHub Container Registry
→ manual pull on AWS EC2

Browser
→ Name.com DNS
→ EC2 Elastic IP
→ Caddy HTTPS
→ Daanova React + Express container
→ PostgreSQL 17 container

Express
→ private Amazon S3 bucket through EC2 IAM role
```

## 1. Prepare GitHub

Create an empty GitHub repository, then from the project root:

```bash
git init
git branch -M main
git add .
git commit -m "feat: initial deployment-ready Daanova release"
git remote add origin https://github.com/YOUR_USERNAME/Daanova.git
git push -u origin main
```

The workflow in `.github/workflows/docker-image.yml` runs on pushes to `main`.
It builds `linux/amd64` image tags `latest` and `sha-<commit>` and publishes
them to GitHub Container Registry.

Check GitHub → Actions before deploying. A failed workflow means the new image
was not published.

## 2. Secure the AWS Account

1. Enable MFA for the AWS root user.
2. Create a separate IAM administrative user for setup.
3. Enable MFA for that IAM user.
4. Use the IAM user for daily work, not root.
5. Create an AWS Budget and cost alerts.

For a longer-lived deployment, replace AdministratorAccess with a
least-privilege deployment policy after setup.

## 3. Create Private S3 Storage

In the AWS region selected for EC2:

1. Open Amazon S3.
2. Create a bucket with a globally unique name.
3. Keep all four “Block Public Access” settings enabled.
4. Enable default encryption.
5. Do not add a public bucket policy.

Create an IAM policy that allows the application to manage only its private
objects. The exact application prefixes depend on the storage implementation.
Also include this statement for prepared database backups:

```json
{
  "Sid": "ManageDatabaseBackups",
  "Effect": "Allow",
  "Action": [
    "s3:GetObject",
    "s3:PutObject",
    "s3:DeleteObject"
  ],
  "Resource": "arn:aws:s3:::YOUR_BUCKET/database-backups/*"
}
```

Attach the complete S3 policy to an EC2 IAM role. Attach that role to the
instance. Do not create access keys for the EC2 server.

## 4. Launch EC2

Recommended college-demo settings:

- Region: Mumbai or the closest suitable AWS region
- AMI: Ubuntu Server 24.04 LTS, x86_64
- Instance: `t3.micro` when free-tier eligible for the account
- Storage: 12 GiB `gp3`, encrypted, delete on termination
- Public IPv4: enabled
- IAM instance profile: the S3 access role
- File systems: none
- Purchasing option: on-demand/default; do not select Spot
- Stop/hibernate behavior: stop; do not enable hibernation
- Instance bandwidth: default
- Metadata: enabled, IMDSv2 only

Security-group inbound rules:

| Type | Port | Source | Purpose |
|---|---:|---|---|
| HTTP | 80 | Anywhere IPv4/IPv6 | Caddy redirect and certificate challenge |
| HTTPS | 443 | Anywhere IPv4/IPv6 | Public application |

Use AWS Systems Manager Session Manager for administration. If Session Manager
works, do not open SSH port 22.

Wait until all EC2 status checks pass.

## 5. Allocate an Elastic IP

1. Open EC2 → Elastic IP addresses.
2. Allocate an Elastic IP in the same region.
3. Associate it with the Daanova EC2 instance.
4. Review the current Elastic IP pricing rules in AWS Billing; allocation and
   usage can create charges even for a small project.

## 6. Connect and Install Docker

Open EC2 → Instances → select the instance → Connect → Session Manager →
Connect.

In the browser terminal:

```bash
sudo apt-get update
sudo apt-get install -y docker.io docker-compose-v2 git
sudo systemctl enable --now docker
sudo usermod -aG docker ubuntu
```

Exit the session and open a new Session Manager terminal so group membership
takes effect. Verify:

```bash
docker --version
docker compose version
```

## 7. Clone the Repository

```bash
sudo mkdir -p /opt/daanova
sudo chown ubuntu:ubuntu /opt/daanova
cd /opt/daanova
git clone https://github.com/YOUR_USERNAME/Daanova.git .
ls
```

The folder should contain `Dockerfile`, `docker-compose.production.yml`,
`Caddyfile`, `client`, and `server`.

## 8. Add Swap for the Small Instance

```bash
sudo fallocate -l 1G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
free -h
```

Swap gives the 1 GiB instance temporary memory relief. It is slower than RAM
and does not increase CPU performance.

## 9. Create Production Secrets

Create the file without printing secrets:

```bash
cd /opt/daanova
touch .env.production
chmod 600 .env.production
nano .env.production
```

Add:

```text
POSTGRES_DB=daanova
POSTGRES_USER=daanova_app
POSTGRES_PASSWORD=GENERATE_A_LONG_RANDOM_PASSWORD
CLIENT_ORIGINS=https://daanova.live,https://www.daanova.live
S3_BUCKET=YOUR_PRIVATE_BUCKET
S3_REGION=YOUR_AWS_REGION
```

Save in nano with Control+O, Enter, then Control+X.

The file is ignored by Git. Verify only its permission:

```bash
ls -l .env.production
git status --short
```

Do not run `cat .env.production` in shared output.

## 10. Start the Production Stack

```bash
cd /opt/daanova
docker compose \
  --env-file .env.production \
  -f docker-compose.production.yml \
  pull
docker compose \
  --env-file .env.production \
  -f docker-compose.production.yml \
  up -d
docker compose \
  --env-file .env.production \
  -f docker-compose.production.yml \
  ps
```

Expected services:

- `database` becomes healthy
- `application` becomes healthy
- `reverse-proxy` runs on ports 80 and 443

Test inside EC2:

```bash
curl -fsS http://127.0.0.1:5001/health
curl -fsS http://127.0.0.1:5001/health/database
```

## 11. Configure Name.com DNS

At Name.com, create:

| Type | Host | Answer |
|---|---|---|
| A | `@` | EC2 Elastic IP |
| CNAME | `www` | `daanova.live` |

Use a short TTL such as 300 during setup. Remove conflicting A, AAAA, or CNAME
records for the same hosts.

DNS may take time to propagate. Caddy obtains certificates only after both
domain names resolve to EC2 and ports 80/443 are reachable.

Inspect proxy logs if HTTPS is not ready:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.production.yml \
  logs --tail=100 reverse-proxy
```

## 12. Create the First Admin

Do not permanently store the Admin password in `.env.production`. Read it
silently into the current terminal:

```bash
read -r -s -p "Admin password: " ADMIN_PASSWORD
echo
```

Run the idempotent Admin command with temporary values:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.production.yml \
  exec \
  -e ADMIN_NAME="Daanova Administrator" \
  -e ADMIN_EMAIL="YOUR_ADMIN_EMAIL" \
  -e ADMIN_PHONE="YOUR_PHONE" \
  -e ADMIN_PASSWORD="$ADMIN_PASSWORD" \
  application npm run admin:create
unset ADMIN_PASSWORD
```

Then log in at the public domain and verify the Admin dashboard.

## 13. Activate Database Backups

Before activation, update the EC2 IAM role policy so it can manage
`database-backups/*`.

On EC2:

```bash
cd /opt/daanova
git pull --ff-only
sudo apt-get update
sudo apt-get install -y awscli
sudo install -m 0644 ops/daanova-backup.service /etc/systemd/system/daanova-backup.service
sudo install -m 0644 ops/daanova-backup.timer /etc/systemd/system/daanova-backup.timer
sudo systemctl daemon-reload
sudo systemctl enable --now daanova-backup.timer
systemctl list-timers daanova-backup.timer
```

Run one backup and inspect it:

```bash
sudo systemctl start daanova-backup.service
sudo systemctl status daanova-backup.service --no-pager
sudo journalctl -u daanova-backup.service --no-pager -n 50
```

In S3, verify a new object under `database-backups/`. Add a lifecycle rule for
that prefix that expires objects after 14 days.

## 14. Restore Rehearsal

Do not test a restore against the only production database. Restore a selected
backup into a temporary PostgreSQL database/container and verify expected
tables and representative rows. Record:

- backup object name and date
- restore command
- restore duration
- validation performed
- cleanup performed

Only perform an actual production restore during a data-loss incident after
stopping application writes and verifying the selected backup.

## 15. Deploy a New Release

First ensure the GitHub Actions image workflow passed.

On EC2:

```bash
cd /opt/daanova
git pull --ff-only
docker compose \
  --env-file .env.production \
  -f docker-compose.production.yml \
  pull application reverse-proxy
docker compose \
  --env-file .env.production \
  -f docker-compose.production.yml \
  up -d
docker compose \
  --env-file .env.production \
  -f docker-compose.production.yml \
  ps
curl -fsS https://daanova.live/health
curl -fsS https://daanova.live/health/database
```

`start:production` automatically runs `prisma migrate deploy` before starting
Express. Never use `prisma migrate dev` against production.

## 16. Logs and Troubleshooting

All services:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.production.yml \
  logs --tail=100
```

One service:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.production.yml \
  logs --tail=100 application
```

Common diagnoses:

- Cannot connect: verify instance, security group, DNS, and Caddy.
- App unhealthy: inspect application logs and `/health`.
- Database unhealthy: inspect database logs and volume capacity.
- Migration failure: do not delete migration history; inspect the exact SQL
  error and restore if required.
- Upload failure: verify EC2 role attachment, bucket/region, and S3 policy.
- Certificate failure: verify DNS resolves to the Elastic IP and ports 80/443.

## 17. Stop, Restart, and Remove

Restart without deleting data:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.production.yml \
  restart
```

Stop containers while retaining named volumes:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.production.yml \
  down
```

Never add `--volumes` unless you intentionally want to delete PostgreSQL and
Caddy data and already have a verified backup.

## 18. Launch Checklist

- [x] GitHub repository and image workflow
- [x] EC2 IAM role and private S3 bucket
- [x] Docker Compose stack
- [x] Name.com DNS
- [x] HTTPS for root and `www`
- [x] `/health` and `/health/database`
- [x] Production Admin account
- [x] Role dashboards and login
- [ ] Daily backup timer activated
- [ ] Backup object verified in S3
- [ ] 14-day backup lifecycle rule
- [ ] Restore rehearsal
- [ ] External uptime monitor and alert

## Cost Warning

AWS free-tier eligibility depends on account age, region, service, and current
AWS terms. A free-tier label is not a guarantee of zero cost. Review Billing,
Budgets, EC2, Elastic IP, EBS, S3, and data-transfer usage regularly. Stop and
delete unneeded resources after the college demonstration.
