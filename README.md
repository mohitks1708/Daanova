# Daanova

> Giving with trust. Creating impact.

## 🌐 Live Demo

### **[Open Daanova Live →](https://daanova.live)**

[Documentation](./project-docs/00_START_HERE.md) ·
[Deployment runbook](./DEPLOYMENT.md) ·
[Interview guide](./project-docs/12_INTERVIEW_GUIDE.md)

Daanova is a full-stack NGO–Donor Connect platform. Verified NGOs publish
specific item requirements, donors offer useful items, and both parties track
the donation through delivery, receipt confirmation, and a final impact report
showing where the donated items were used.

## Why Daanova?

Donors may not know which organizations are genuine, what they need now, or
whether a contribution created real impact. Smaller NGOs may lack visibility
and a reliable way to communicate current requirements.

Daanova addresses this through:

- Admin verification before an NGO can publish requirements
- Category-specific requests for clothes, medicine, food, books, stationery,
  and other useful items
- A controlled donation-offer lifecycle
- NGO receipt confirmation
- Impact reports with private evidence
- Donor notifications and donation history
- Admin audit logs for sensitive decisions

## Complete Workflow

```text
NGO registers
→ creates an organization profile
→ uploads private verification documents
→ Admin reviews and approves the NGO
→ NGO publishes an item requirement
→ Donor submits an offer
→ NGO accepts the offer
→ Donor dispatches the items
→ NGO confirms receipt
→ NGO publishes an impact report
→ Donor receives a notification and sees the result
```

Main status path:

```text
REQUESTED → ACCEPTED → IN_PROGRESS → RECEIVED → COMPLETED
```

Valid alternative states include `REJECTED` and `CANCELLED`.

## User Experiences

### Public

- Modern home page
- Browse and filter verified NGOs
- Browse, search, filter, sort, and paginate active requirements
- View requirement and NGO details

### Donor

- Registration, login, and protected dashboard
- Category-specific item offers
- Donation history and status tracking
- Dispatch information
- Notifications and final impact reports

### NGO

- Registration and onboarding
- Organization profile and document upload
- Verification status and Admin remarks
- Requirement management
- Offer acceptance/rejection and receipt confirmation
- Impact report and evidence publishing

### Admin

- Actionable platform dashboard
- NGO verification queue and private document review
- Approval, rejection, and suspension with required remarks
- User search, suspension, and reactivation
- Requirement moderation
- Notifications and audit history

## Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React 19, React Router 8, Vite 8 | Components, routing, and production UI |
| Backend | Node.js 24, Express 5 | REST API, middleware, and business rules |
| Validation | Zod | Safe request parsing and useful validation errors |
| Authentication | bcrypt, opaque cookie sessions | Password hashing and revocable login sessions |
| Database | PostgreSQL 17, Prisma 7 | Relational data, queries, constraints, and migrations |
| Files | Multer, AWS SDK, private S3 | Controlled private uploads and evidence storage |
| Security | Helmet, CORS/origin checks, rate limits | Browser and API hardening |
| Testing | Vitest, Supertest, Testing Library | API and UI regression coverage |
| Deployment | Docker, Compose, Caddy, EC2, GHCR | Reproducible production hosting and HTTPS |
| CI | GitHub Actions | Build and publish production images |

## Production Architecture

```text
Browser
  → Name.com DNS
  → Caddy on AWS EC2 (HTTPS)
  → Daanova Docker container
       ├─ React production application
       └─ Express API
  → PostgreSQL Docker container

Express → private Amazon S3 bucket through an EC2 IAM role
```

The current single-EC2 design is intentionally budget-conscious for a college
portfolio project. The documented scaling path moves PostgreSQL to a managed
service and adds shared rate limiting, multiple application replicas, and
centralized monitoring.

## Security Highlights

- bcrypt password hashing
- Random opaque session tokens; only token hashes are stored
- HttpOnly, Secure, SameSite=Lax production cookies
- Database-backed logout and expiration
- Authentication, role, ownership, and account-status authorization
- Zod validation and centralized safe errors
- CORS allowlist plus unsafe cross-origin request rejection
- General, authentication, and upload rate limits
- Private S3 storage through an IAM role—no AWS access keys on the server
- File type, size, and magic-byte validation
- Helmet headers, JSON size limit, and disabled Express fingerprint
- Admin reasons, notifications, and audit logs
- Non-root production container and health checks

See [Security and Production](./project-docs/10_SECURITY_AND_PRODUCTION.md) for
implemented controls and remaining operational risks.

## Automated Verification

- Backend: **61 tests across 8 files**
- Frontend: **13 tests across 5 files**
- Total: **74 tests**
- Frontend ESLint: passing
- Backend ESLint: passing
- Vite production build: passing

## Run Locally

Requirements:

- Node.js 24 LTS
- npm
- PostgreSQL 17

Backend:

```bash
cd server
cp .env.example .env
npm install
npm run db:generate
npx prisma migrate dev
npm run dev
```

Frontend in a second terminal:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`. The API runs at `http://localhost:5001`.

Useful checks:

```bash
(cd server && npm run lint && npm test)
(cd client && npm run lint && npm test && npm run build)
```

## Repository Structure

```text
Daanova/
├── client/                       React application
├── server/                       Express API and Prisma database layer
├── project-docs/                 Planning, handoff, and interview guides
├── ops/                          Database backup service and timer
├── .github/workflows/            GitHub Actions
├── Dockerfile                    Multi-stage application image
├── docker-compose.production.yml Production service definitions
├── Caddyfile                     Domain, HTTPS, and reverse proxy
└── DEPLOYMENT.md                 Step-by-step production runbook
```

## Current Delivery Status

The first-version product is built, tested, secured, and live. GitHub Actions
builds and publishes Docker images to GitHub Container Registry. Production
deployment is currently a controlled manual pull and restart on EC2.

Remaining operations work:

- Activate and verify the prepared daily database-backup timer
- Add 14-day backup retention in S3
- Rehearse one restore
- Add uptime monitoring
- Extend CI with lint/tests and add automated CD with rollback

## Documentation

- [Project handoff](./project-docs/00_START_HERE.md)
- [Architecture and stack](./project-docs/03_ARCHITECTURE_AND_STACK.md)
- [Database plan](./project-docs/04_DATABASE_PLAN.md)
- [API plan](./project-docs/05_API_PLAN.md)
- [Frontend plan](./project-docs/06_FRONTEND_PLAN.md)
- [Current progress](./project-docs/08_CURRENT_PROGRESS.md)
- [Security review](./project-docs/10_SECURITY_AND_PRODUCTION.md)
- [DevOps and CI/CD](./project-docs/11_DEVOPS_AND_CICD.md)
- [Interview guide](./project-docs/12_INTERVIEW_GUIDE.md)
