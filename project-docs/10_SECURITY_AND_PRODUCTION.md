# Security and Production Review

Last updated: 23 July 2026

## Implemented Application Controls

- Helmet security headers
- Express `X-Powered-By` fingerprint disabled
- Validated startup environment configuration
- Environment-controlled CORS origin allowlist
- Origin rejection for unsafe cross-origin requests
- HttpOnly, SameSite=Lax session cookie with Secure enabled in production
- Random opaque session tokens with only SHA-256 hashes stored in PostgreSQL
- Seven-day session expiration and database-backed logout revocation
- bcrypt password hashing with 12 salt rounds
- Login, general API, and upload-specific rate limits
- Explicit 100 KB JSON request-body limit
- Zod validation and centralized safe JSON errors
- Authentication, role, and ownership authorization
- PDF, JPEG, and PNG MIME allowlists plus magic-byte signature validation
- Five MB file limits and one-file-per-request limits
- Random server-generated storage names outside the public web root
- Durable S3-compatible private storage required automatically in production
- No-store headers on private API responses
- Configurable trusted reverse-proxy hop count
- Graceful SIGINT/SIGTERM shutdown with Prisma disconnection
- Single-origin React and Express production serving
- Non-root Docker runtime with migrations and container health checks
- Automated security, authorization, upload, and workflow tests

## Required Production Environment

```text
NODE_ENV=production
PORT=<platform-provided-port>
DATABASE_URL=<production-postgresql-url>
CLIENT_ORIGINS=https://<frontend-domain>
TRUST_PROXY_HOPS=<proxy-hop-count>
PRIVATE_STORAGE_DRIVER=s3
S3_BUCKET=<private-bucket-name>
S3_REGION=<bucket-region>
S3_ENDPOINT=<optional-s3-compatible-endpoint>
S3_FORCE_PATH_STYLE=false
```

`CLIENT_ORIGINS` accepts a comma-separated list of exact HTTP or HTTPS origins.
Do not use wildcard origins with credentialed requests.

## Deployment Requirements

- Terminate TLS/HTTPS at the hosting platform or trusted reverse proxy.
- Serve the bundled frontend and API from the same origin using the production
  container.
- If truly cross-site hosting is unavoidable, redesign cookies and CSRF defence
  together; do not simply change SameSite to None.
- Set `TRUST_PROXY_HOPS` only to the verified number of proxy hops.
- Use a managed PostgreSQL database with encrypted connections, backups, and
  restricted credentials.
- Configure the implemented private object-storage adapter with a durable
  S3-compatible bucket.
- Serve private files only through authenticated application handlers or
  short-lived signed URLs.
- Configure log collection without recording passwords, raw session tokens,
  cookies, database URLs, or uploaded document contents.
- Configure process restart and health monitoring.
- Run migrations using `prisma migrate deploy`, never `migrate dev`, in
  production.
- Create the Admin account through protected deployment secrets and remove the
  secrets after creation if the platform permits it.

## Dependency Audit Status

Prisma, Prisma Client, and the PostgreSQL adapter were upgraded together to
7.9.0. Current frontend and backend audits both report zero vulnerabilities.

## Verification Results

- Backend: 61 tests passing across 8 files
- Frontend: 13 tests passing across 5 files
- Backend ESLint: passing
- Frontend ESLint: passing
- Vite production build: passing
- Test fixture and uploaded-file cleanup: passing

## External Launch Configuration Still Required

- Provision managed PostgreSQL and a private S3-compatible bucket.
- Connect the Docker image to an HTTPS domain.
- Set production secrets and the verified reverse-proxy hop count.
- Enable database backups, centralized logs, uptime monitoring, and alerts.
- Rehearse a restore and run the production checklist in `DEPLOYMENT.md`.
