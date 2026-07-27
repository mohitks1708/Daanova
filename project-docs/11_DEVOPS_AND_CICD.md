# DevOps and CI/CD Guide

Last updated: 23 July 2026

## What DevOps Means in Daanova

DevOps is the set of practices connecting development and operations:
version-controlled code, repeatable builds, automated checks, deployment,
health monitoring, backups, recovery, and continuous improvement.

## Current Delivery Pipeline

```text
Developer changes code
→ local checks
→ Git commit and push to main
→ GitHub Actions checks out the repository
→ Docker Buildx builds linux/amd64
→ image receives latest and sha-* tags
→ image is pushed to GHCR
→ operator opens AWS Session Manager
→ EC2 pulls repository and image
→ Docker Compose recreates changed services
→ health endpoints are checked
```

## What Is CI?

Continuous Integration automatically evaluates integrated code. Daanova's
current workflow automatically builds and publishes the Docker image, proving
that the production image can be assembled.

Current CI limitation: lint and automated tests are not yet workflow gates.
They pass locally, but the workflow should run them before image publication.

Recommended CI job order:

```text
Backend npm ci
→ backend lint
→ backend tests with isolated PostgreSQL
→ frontend npm ci
→ frontend lint
→ frontend tests
→ frontend production build
→ Docker build
→ vulnerability scan
→ publish image
```

## What Is CD?

Continuous Delivery keeps a release deployable. Continuous Deployment also
deploys it automatically.

Daanova currently has manual CD:

1. Confirm GitHub Actions succeeded.
2. Connect to EC2 through Session Manager.
3. Run `git pull --ff-only`.
4. Pull the new application image.
5. Run Docker Compose.
6. Check container and public health.

This is controlled and understandable for a beginner, but not fully automated.

## Recommended Automated CD

```text
Successful CI on main
→ GitHub obtains temporary AWS credentials using OIDC
→ AWS Systems Manager sends a deployment command to EC2
→ EC2 pulls an immutable sha-* image
→ Compose updates the application
→ migration deploy runs
→ health checks run
→ success is recorded
→ failed health check restores previous image
```

Security rules:

- Do not store permanent AWS access keys in GitHub.
- Trust only the intended repository/branch in the AWS OIDC role.
- Give the deployment role only SSM and related minimum permissions.
- Deploy a SHA tag, not only mutable `latest`.
- Prevent two production deployments from running simultaneously.
- Protect the production environment with approval if desired.

## Docker Responsibilities

### Dockerfile

The multi-stage Dockerfile:

1. installs client dependencies reproducibly with `npm ci`;
2. builds the React application;
3. installs production server dependencies;
4. generates Prisma Client;
5. copies only runtime requirements;
6. runs the Node process as a non-root user;
7. exposes port 5001 and defines a health check.

### Docker Compose

Compose declares three services:

- `database`: PostgreSQL 17 and its persistent named volume
- `application`: Daanova image, production environment, migrations, and health
- `reverse-proxy`: Caddy on public ports 80/443

`depends_on` with health conditions prevents the application from starting
before PostgreSQL and prevents Caddy from starting before the application is
healthy.

### Caddy

Caddy:

- listens for `daanova.live` and `www.daanova.live`;
- obtains and renews TLS certificates;
- redirects/serves HTTPS;
- compresses responses;
- proxies traffic to the internal application service.

## AWS Responsibilities

- EC2 provides compute.
- EBS persists the Docker volume at the host level.
- Elastic IP provides a stable DNS target.
- S3 stores private documents/evidence and off-instance backups.
- IAM instance role supplies temporary S3 credentials.
- Systems Manager provides browser-terminal administration without public SSH.
- Budgets and Billing help control cost.

## Database Operations

- Development migration: `npx prisma migrate dev`
- Production migration: `npm run db:deploy`
- Generated client: `npm run db:generate`
- Health: `/health/database`
- Backup: `pg_dump` custom format uploaded to S3
- Restore: `pg_restore` only from a selected, verified backup

A backup is not trustworthy until a restore has been rehearsed.

## Release Checklist

Before:

- Tests, lint, and build pass.
- Migration SQL is reviewed.
- A recent backup exists.
- No secrets are staged.
- GitHub image build succeeds.

During:

- Deploy one known commit/image.
- Watch application and migration logs.
- Avoid unrelated server changes.

After:

- Containers are healthy.
- Public health endpoints return HTTP 200.
- Login and one page per role work.
- Upload/private retrieval works if storage changed.
- Logs contain no secrets or new repeated errors.

## Rollback Design

Code rollback should redeploy the prior immutable image tag. Database rollback
is harder because Prisma migrations are forward-moving. Prefer a corrective
forward migration. Restore a database backup only when the data/schema cannot
be repaired safely and accept the loss of changes after that backup.

## Monitoring to Add

- External check for `/health`
- External check for `/health/database` or an internal composite check
- Alert on repeated container restarts
- Disk-space alert for EBS
- CPU/memory monitoring
- Backup success/failure alert
- TLS/domain-expiration awareness
- Centralized error logging without secrets

## Useful Interview Answers

### Is the project using CI/CD?

It has CI for Docker build and registry publication and manual continuous
delivery to EC2. The next step is to make lint/tests required CI gates and
automate SHA-pinned deployment through GitHub OIDC and AWS Systems Manager.

### Why Docker?

Docker packages the exact Node runtime, dependencies, generated Prisma Client,
and built React application. That reduces differences between machines and
makes releases reproducible.

### Why one EC2 server?

It is a cost-conscious college deployment. It demonstrates containerization,
DNS, HTTPS, IAM, storage, and operations while accepting a documented
single-failure-domain tradeoff.

### How would you scale it?

Move PostgreSQL to RDS, use Redis for shared rate limits/cache, run multiple
stateless app replicas behind a load balancer, centralize logs/metrics, deploy
immutable images, and add automated rollback.
