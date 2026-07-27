# Daanova Interview Guide

Last updated: 23 July 2026

Use these answers as concepts, not a memorized script. Be honest about what is
implemented, what is manual, and what you would improve.

## 30-Second Introduction

“Daanova is a full-stack NGO–Donor Connect platform focused on transparent item
donations. Admins verify NGOs, approved NGOs publish specific requirements,
donors offer items, and the platform tracks acceptance, dispatch, receipt, and
an impact report explaining where the items were used. I built it with React,
Express, PostgreSQL, Prisma, secure database-backed sessions, private S3
storage, automated tests, Docker, GitHub Actions, AWS EC2, Caddy, and a custom
domain.”

## Two-Minute Explanation

Start with the problem, then the workflow, architecture, security, testing, and
deployment:

1. Donors lack confidence in authenticity, current need, and final use.
2. NGOs need visibility and a structured donation workflow.
3. Admin verification creates the trust gate.
4. Donor offers and status transitions make the process traceable.
5. Receipt confirmation and impact evidence close the transparency loop.
6. React calls an Express API; Express alone accesses PostgreSQL and S3.
7. Opaque HttpOnly cookie sessions, RBAC, validation, rate limits, and private
   storage protect the system.
8. Seventy-four automated tests cover core API and UI behavior.
9. GitHub Actions publishes Docker images; EC2 runs Compose with Caddy HTTPS.

## Product Questions

### 1. What problem does Daanova solve?

It connects verified NGOs to donors around current item requirements and
provides transparency after donation through status tracking, receipt
confirmation, impact reports, evidence, and notifications.

### 2. What makes it different from a basic donation website?

It is not only a listing or payment page. It models the entire item-donation
lifecycle and requires the NGO to explain where completed donations were used.

### 3. Why did you start with item donations?

Item donations allowed the first release to focus on trust, workflow, roles,
and transparency without the compliance and payment-security complexity of
holding money.

### 4. Who are the users?

Public visitors, Donors, NGOs, and Admins. Each authenticated role has separate
permissions, navigation, dashboards, and workflows.

### 5. What is the hardest business rule?

Maintaining valid donation-state transitions and authorization. For example,
only the owning NGO can accept an offer or confirm receipt, and an impact
report belongs to the completed donation workflow.

## Architecture and Frontend

### 6. Explain the architecture.

React runs in the browser and calls REST APIs. Express validates requests and
enforces authentication, roles, ownership, and workflow rules. Prisma accesses
PostgreSQL. Private files are stored in S3 and retrieved only through authorized
backend handlers.

### 7. Why React?

The app has many stateful role-specific interfaces, reusable forms, filters,
status cards, dashboards, and conditional actions. React components make these
behaviors reusable and easier to test.

### 8. Why React Router?

It maps URLs to pages, supports nested/shared layouts, enables direct links,
and provides protected routing and role redirects. Backend checks remain the
actual security boundary.

### 9. Why Vite?

Vite provides a fast development server, module handling, testing integration,
and an optimized production build with simple configuration.

### 10. How do frontend and backend communicate?

The browser Fetch API sends JSON or multipart requests to `/api/*`. Session
cookies are included for authenticated calls. In production the frontend and
API share one HTTPS origin.

### 11. How do you handle UI states?

Pages represent loading, success, error, empty, permission, and status-specific
states. Dashboard content and actions depend on the current user's role and
the server response.

## Backend and API

### 12. Why Express?

Express provides a small middleware-based HTTP framework. It makes routing,
authentication middleware, validation, rate limiting, errors, uploads, and
static production serving explicit and understandable.

### 13. What is middleware?

Middleware runs during the request-response pipeline. Daanova uses it for
headers, CORS, parsing, rate limits, authentication, roles, validation, 404
handling, and centralized errors.

### 14. Why Zod?

Zod converts untrusted request input into validated data. It enforces types,
formats, lengths, enums, refinements, and useful field-level errors before
business logic or database writes.

### 15. How are errors handled?

Expected errors use controlled status codes and messages. A centralized error
middleware prevents stack traces and internal details from leaking to clients.
Unknown routes return consistent JSON 404 responses.

### 16. What HTTP status codes are important?

- `200` successful read/update/login
- `201` resource created
- `400` invalid input
- `401` authentication missing/invalid
- `403` authenticated but not permitted
- `404` resource/route absent
- `409` uniqueness or state conflict
- `429` rate limit reached
- `500` unexpected server failure

## Database and Prisma

### 17. Why PostgreSQL?

The domain is relational: users own profiles, NGOs own requirements, Donors
make offers, and offers lead to reports and notifications. PostgreSQL provides
transactions, foreign keys, unique constraints, indexes, and reliable SQL.

### 18. Why Prisma?

Prisma provides a declarative schema, generated client, migration history, and
structured queries while PostgreSQL still enforces relational constraints.

### 19. What is a migration?

A migration is a version-controlled database schema change. Development uses
`migrate dev`; production uses `migrate deploy` to apply committed migrations
without generating new ones.

### 20. Why use UUIDs?

UUIDs avoid predictable sequential public identifiers and can be generated
without coordinating a central numeric sequence. They cost more storage and
larger indexes than integers, which is acceptable at this scale.

### 21. What are important database constraints?

Unique email, unique NGO registration number, one-to-one profile user IDs,
foreign keys, non-null required fields, and enums for controlled workflow
values. Application validation improves messages; database constraints preserve
integrity during concurrency or programming mistakes.

### 22. When do you need a transaction?

When several writes must succeed or fail together—for example creating a user
and profile, changing a donation state plus notification, or recording an
Admin decision plus audit entry.

## Authentication and Security

### 23. Are you using JWT?

No. Daanova uses opaque database-backed sessions. The random raw token is in an
HttpOnly cookie; only its SHA-256 hash is stored in PostgreSQL.

### 24. Why opaque sessions instead of JWT?

They make immediate logout/revocation and account suspension straightforward.
The tradeoff is a database lookup for protected requests and session cleanup.

### 25. Why hash the session token in the database?

If the sessions table leaks, stored hashes cannot directly be used as browser
session credentials. This is similar to not storing raw passwords.

### 26. How are passwords protected?

bcrypt hashes them with a per-password salt and adaptive cost. Passwords are
never stored or returned in plaintext.

### 27. Explain the cookie flags.

- `HttpOnly`: browser JavaScript cannot read the cookie.
- `Secure`: it is sent only over HTTPS in production.
- `SameSite=Lax`: reduces cross-site request attachment while supporting normal
  navigation.
- Expiration limits session lifetime.

### 28. How do you prevent unauthorized access?

The backend authenticates the session, checks account status, role, ownership,
and resource state. Frontend protected routes improve UX but are never trusted
as authorization.

### 29. How do you address CSRF and CORS?

Production uses same-origin frontend/API, SameSite cookies, an exact
credentialed CORS allowlist, and rejection of unsafe requests from unapproved
origins. CORS alone is not authentication or complete CSRF protection.

### 30. How are uploads secured?

The API restricts size/count and allowed MIME types, validates file signatures,
uses random storage keys, stores files in a private bucket, and authorizes every
retrieval. User filenames are not trusted as storage paths.

### 31. Why use an EC2 IAM role?

The AWS SDK obtains temporary credentials automatically. No permanent S3 access
key is stored in `.env.production`, reducing secret exposure and simplifying
rotation.

### 32. Why rate limiting?

It reduces brute-force login attempts, upload abuse, and excessive API traffic.
The current in-memory limiter fits one application replica; scaling requires a
shared store such as Redis.

## Testing

### 33. What tests exist?

There are 61 backend tests using Vitest and Supertest and 13 frontend tests
using Vitest, Testing Library, and jsdom—74 total. They cover authentication,
roles, NGO verification, private files, requirements, donation lifecycle,
impact, notifications, Admin operations, protected routes, and key dashboards.

### 34. Unit vs integration vs end-to-end?

- Unit: one function/component in isolation.
- Integration: multiple layers such as Express, Prisma, and a test database.
- End-to-end: a real browser exercises the deployed user journey.

Daanova has strong API integration and component coverage; full Playwright
browser E2E is a documented next step.

### 35. Why use a separate test database?

Tests create and delete data. An isolated database prevents accidental
destruction or pollution of development/production data. The suite also guards
the expected test database name.

### 36. What would you test next?

The complete real-browser NGO-to-Donor journey, responsive breakpoints,
keyboard accessibility, production upload permissions, and deployment rollback.

## Docker, AWS, and DevOps

### 37. Why a multi-stage Docker build?

One stage builds React, another prepares server dependencies and Prisma, and
the runtime stage receives only needed artifacts. This improves reproducibility
and avoids shipping the full build environment.

### 38. What does Docker Compose do?

It defines the application, PostgreSQL, and Caddy services, their environment,
volumes, dependencies, health checks, restart behavior, networking, and logs.

### 39. Why Caddy?

Caddy offers simple reverse-proxy configuration and automatic TLS certificate
issuance/renewal. Only Caddy exposes public ports; internal services remain on
the Docker network.

### 40. Explain your CI/CD honestly.

GitHub Actions currently builds and publishes the Docker image to GHCR on
`main`, which is partial CI. EC2 deployment is manual continuous delivery. The
planned improvement adds lint/tests as gates and SHA-pinned automatic
deployment through GitHub OIDC and Systems Manager with health-check rollback.

### 41. Why GitHub Container Registry?

It integrates with GitHub Actions and repository permissions, supports
immutable commit tags, and allows EC2 to pull the same tested production image.

### 42. How do production migrations run?

The production start command runs `prisma migrate deploy` before Express.
Committed migrations are applied in order; production never generates schema
changes with `migrate dev`.

### 43. How do backups work?

A systemd timer is prepared to run a script that uses `pg_dump` in custom
format, uploads the temporary backup to the private S3 bucket, and removes the
local copy. Activation, 14-day lifecycle retention, and a restore rehearsal are
the immediate remaining operations tasks.

### 44. What is the biggest deployment limitation?

The application and primary database share one small EC2 instance, creating a
single failure domain. It is a deliberate cost tradeoff for a college project,
not the ideal architecture for a high-traffic service.

### 45. How would you scale Daanova?

Move PostgreSQL to RDS, use Redis for shared rate limits/cache, run multiple
stateless application replicas behind a load balancer, add centralized logs and
metrics, deploy immutable images automatically, and use tested backups.

## Behavioral and Project-Ownership Questions

### 46. What challenge did you face?

A strong answer: “The hardest part was connecting permissions to the donation
lifecycle. I separated route protection, role checks, ownership checks, and
valid state transitions, then added integration tests so a Donor, NGO, or Admin
could not perform another role's operation.”

### 47. What tradeoff did you make?

“I chose one EC2 instance with Dockerized PostgreSQL to control college-project
cost. I documented the reliability limitation, prepared off-instance S3
backups, and defined RDS as the scaling path.”

### 48. What would you change if starting again?

Possible honest answer: introduce a clearer service/repository boundary early,
add API documentation and browser E2E tests sooner, use immutable deployment
tags from the first release, and design observability alongside features.

### 49. What did you learn?

Discuss the complete chain: React state and routing, HTTP/REST, Express
middleware, validation, relational modeling, authentication, RBAC, tests,
Docker, Linux operations, DNS, HTTPS, IAM, S3, CI, backups, and tradeoffs.

### 50. Which parts are unfinished?

Daily backup activation and restore rehearsal, uptime alerts, full browser E2E,
accessibility automation, lint/test CI gates, and automatic SHA-pinned CD with
rollback. Optional payments, chat, maps, and trust score are future scope.

## Demonstration Order

1. Public home and Browse Needs.
2. NGO onboarding and verification status.
3. Admin verification and document review.
4. Approved NGO creates a requirement.
5. Donor submits an item offer.
6. NGO accepts and later confirms receipt.
7. NGO publishes the utilization report and evidence.
8. Donor opens the notification and impact report.
9. Show tests, architecture, Docker workflow, and live HTTPS domain.

## Résumé Bullet Examples

Adjust numbers only when they remain true:

- Built and deployed a role-based NGO–Donor platform using React, Express,
  PostgreSQL, Prisma, Docker, and AWS, covering verification, item donations,
  impact evidence, and Admin audit workflows.
- Designed opaque HttpOnly cookie authentication with bcrypt, hashed session
  tokens, RBAC, ownership checks, request validation, rate limiting, and private
  S3 uploads through an IAM role.
- Added 74 automated frontend/API tests and a GitHub Actions pipeline that
  publishes multi-stage Docker images to GHCR for an HTTPS EC2 deployment.

## Final Interview Rule

Never claim:

- JWT authentication—the project uses opaque sessions.
- Managed PostgreSQL/RDS—the current database is Dockerized on EC2.
- Fully automatic CD—the current EC2 deployment is manual.
- Complete browser E2E—the current 74 tests are API integration and frontend
  component tests.
- Verified backups until the timer, S3 object, and restore rehearsal pass.

Honest tradeoffs make the project sound more professional, not less.
