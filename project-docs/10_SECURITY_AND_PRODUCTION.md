# Security and Production Review

Last updated: 23 July 2026

## Implemented Application Controls

### Authentication

- bcrypt password hashes with 12 salt rounds
- Cryptographically random opaque session tokens
- Only SHA-256 token hashes stored in PostgreSQL
- Seven-day expiry and database-backed logout revocation
- HttpOnly and SameSite=Lax cookies
- Secure cookies automatically enabled in production

### Authorization

- Authentication middleware for private routes
- Role authorization for Donor, NGO, and Admin operations
- Ownership checks for private resources
- Account-status checks for suspended users
- NGO approval required before publishing requirements
- Required Admin reasons plus audit logs for sensitive actions

### Request and browser security

- Helmet response headers
- Express `X-Powered-By` disabled
- Exact credentialed CORS allowlist
- Unsafe cross-origin request rejection
- 100 KB JSON request-body limit
- Zod validation and centralized safe errors
- General API, login, and upload-specific rate limits
- Trusted-proxy configuration fixed to the known reverse-proxy topology

### Private file security

- Private S3 bucket
- EC2 IAM role instead of long-lived AWS access keys
- PDF/JPEG/PNG MIME and magic-byte validation
- Five MB and one-file-per-request limits
- Random server-generated storage keys
- Authentication and authorization before private retrieval
- `Cache-Control: no-store` on sensitive responses

### Runtime security

- Multi-stage Docker image
- Non-root Node process
- `no-new-privileges` on Compose services
- Internal database and application ports are not publicly exposed
- Only Caddy publishes ports 80 and 443
- Automatic HTTPS through Caddy
- Container health checks and restart policies
- Rotating JSON logs
- Graceful HTTP and Prisma shutdown
- EC2 IAM instance role with scoped S3 access

## Verified Results

- 61 backend tests and 13 frontend tests pass
- Backend and frontend ESLint pass
- Vite production build passes
- Production application and database health endpoints pass
- Custom-domain HTTPS works
- Production Admin authentication works
- Current frontend and backend dependency audits reported zero vulnerabilities
  at the last application security review

Dependency status can change; rerun audits before important releases.

## Current Operational Risks

### Single-server database

PostgreSQL and the application share one EC2 instance. An instance or volume
failure can affect both. The prepared S3 backup process must be activated and
tested. A mature deployment should use managed PostgreSQL with automated
backups and high availability.

### Backup not yet verified

Backup scripts and systemd units are committed, but the production timer,
S3 retention rule, and restore rehearsal remain pending.

### One application replica

The in-memory rate limiter works correctly for one replica. Multiple replicas
would need a shared store such as Redis.

### Manual deployment

Manual deployment reduces automation risk while learning, but it can cause
inconsistent steps. The next improvement is immutable image deployment through
GitHub OIDC and AWS Systems Manager with health checks and rollback.

### Monitoring

Docker health checks are local. External uptime monitoring and alerts still
need to be configured.

### EC2 administrative permissions

The deployment IAM user has broad AdministratorAccess for learning/setup. For
long-term use, replace it with least-privilege roles. Keep MFA enabled and avoid
root-user daily activity.

## Secret-Handling Rules

- Never commit `.env`, `.env.production`, passwords, tokens, or access keys.
- Never paste a production secret into documentation, Git history, screenshots,
  issue trackers, or chat.
- Prefer IAM roles and temporary credentials.
- Keep `.env.production` permission at `600`.
- Remove temporary Admin bootstrap secrets after the account is created.
- Rotate a secret immediately if it is exposed.
- Do not log cookies, raw sessions, database URLs, or private document content.

## Production Security Checklist

- [x] HTTPS custom domain
- [x] Private database network exposure
- [x] Private S3 bucket
- [x] IAM role instead of server access keys
- [x] Secure production cookies
- [x] Health checks and restart policies
- [x] Log rotation
- [x] Automated application tests
- [ ] Daily off-instance database backups verified
- [ ] Backup lifecycle retention configured
- [ ] Restore rehearsal completed
- [ ] External uptime monitor and alert configured
- [ ] Least-privilege deployment role
- [ ] Automated release health check and rollback

## Incident Basics

If the application fails:

1. Check `docker compose ... ps`.
2. Inspect application, database, and Caddy logs without exposing secrets.
3. Test local `/health` and `/health/database`.
4. If a new release caused failure, deploy the previous SHA-tagged image.
5. If data is damaged, stop writes and restore only a verified backup.
6. Record the cause, actions, and prevention step.

Use the exact commands in `DEPLOYMENT.md`.
