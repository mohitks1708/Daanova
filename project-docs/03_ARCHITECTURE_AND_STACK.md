# Architecture and Technology Stack

Last updated: 23 July 2026

## Application Architecture

```text
Donor / NGO / Admin browser
          |
          | HTTPS + JSON/form-data requests
          v
React single-page application
          |
          | /api/*
          v
Node.js + Express API
     |              |
     | Prisma       | private file operations
     v              v
PostgreSQL       Amazon S3
```

The browser never connects directly to PostgreSQL or S3. Express applies
validation, authentication, role checks, ownership checks, and business rules
before accessing either service.

## Production Architecture

```text
Name.com DNS
    |
    v
AWS Elastic IP
    |
    v
EC2 t3.micro — Ubuntu 24.04
    |
    +-- Caddy container (ports 80/443, automatic TLS)
    |
    +-- Daanova container
    |     +-- React production files
    |     `-- Express API on internal port 5001
    |
    `-- PostgreSQL 17 container
          `-- named Docker volume

Private Amazon S3 bucket
    ^ accessed by the application through the EC2 IAM role
```

This single-server design minimizes cost for a college portfolio deployment.
Its tradeoff is that the application and primary database share one failure
domain. A larger production system should move PostgreSQL to Amazon RDS or
another managed service and add external monitoring.

## Frontend

- React 19 builds reusable, state-driven user interfaces.
- React Router 8 maps URLs to public and role-protected pages.
- Vite 8 provides the development server and optimized production build.
- HTML and CSS provide semantic structure, responsive layouts, and the design
  system.
- The Fetch API calls the backend and includes the session cookie.
- Vitest, Testing Library, and jsdom test components and user interactions.

The frontend protects routes for user experience, but it is not the security
boundary. Every permission is enforced again by the backend.

## Backend

- Node.js 24 runs server-side JavaScript.
- Express 5 defines middleware, API routes, error handling, and static serving.
- Zod validates and normalizes incoming data.
- bcrypt hashes passwords using an adaptive one-way algorithm.
- Node `crypto` generates random opaque session tokens and hashes stored tokens.
- cookie-parser reads the HttpOnly session cookie.
- CORS and origin validation restrict browser access.
- Helmet adds browser security headers.
- express-rate-limit reduces abusive request volume.
- Multer receives controlled multipart file uploads.
- AWS SDK for JavaScript stores private evidence and documents in S3.
- Supertest and Vitest exercise the API without a real browser.

## Database

- PostgreSQL 17 stores relational application data.
- Prisma 7 maps JavaScript operations to SQL and manages schema migrations.
- Foreign keys preserve relationships.
- Unique constraints prevent duplicate accounts and one-to-one profile errors.
- Enums restrict roles, account states, verification states, and workflow
  statuses.
- Transactions keep multi-record operations consistent.

The generated Prisma Client in `server/src/generated/prisma` is derived code
and must not be edited manually.

## Authentication and Authorization

1. A user submits email and password.
2. The backend finds the user and verifies the bcrypt password hash.
3. It generates a cryptographically random opaque token.
4. Only a SHA-256 hash of that token is stored in the `sessions` table.
5. The raw token is sent in an HttpOnly, SameSite=Lax cookie.
6. Protected requests read the cookie, hash it, find the session, and load the
   user.
7. Role middleware and ownership rules decide whether the operation is allowed.
8. Logout deletes the database session and clears the browser cookie.

This is a database-backed session system, not JWT authentication.

## Production and DevOps Tools

- Docker multi-stage build creates one reproducible application image.
- Docker Compose runs the application, database, and reverse proxy.
- Caddy obtains and renews TLS certificates automatically.
- GitHub Actions builds and publishes `linux/amd64` images to GHCR.
- Amazon EC2 hosts the containers.
- An EC2 IAM role gives the application temporary S3 permissions without
  long-lived AWS access keys.
- Name.com provides DNS records for the custom domain.
- systemd units are prepared for automated PostgreSQL backups to S3.
- Rotating Docker logs prevent unlimited local log growth.

## Local Development

- macOS
- Node.js 24 LTS
- npm
- PostgreSQL through Homebrew
- Vite at `http://localhost:5173`
- Express at `http://localhost:5001`

Local development uses separate frontend and backend processes. Production
serves the built React application and API from the same origin, which simplifies
cookies, CORS, and CSRF protection.
