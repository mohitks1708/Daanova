# Current Progress

Last updated: 23 July 2026

## Current Milestone

Daanova now has its complete first-version workflow represented across the
database, backend APIs, and frontend pages: authentication, NGO onboarding and
verification, requirements, item-donation offers, impact reporting,
notifications, and core Admin operations.

The project is now in the quality-and-completion stage. Automated backend API
and frontend component testing are configured and passing. The main work
remaining is browser-level end-to-end and visual QA, security and accessibility
review, deployment, and project-delivery material.

## Local Environment

- Project: `/Users/mohitsingh/Documents/project 1/Daanova`
- Frontend: `/Users/mohitsingh/Documents/project 1/Daanova/client`
- Backend: `/Users/mohitsingh/Documents/project 1/Daanova/server`
- Node.js 24.18.0 LTS
- npm 11.16.0
- PostgreSQL 17.10 through Homebrew
- Database: `daanova`, schema `public`
- Frontend URL: `http://localhost:5173`
- Backend URL: `http://localhost:5001`

Node 24 is located at `/opt/homebrew/opt/node@24/bin`. An older Node 25
installation also exists, so terminal commands may need Node 24 placed first
in `PATH`.

## Frontend

### Public and authentication pages

- Home, registration choice, Donor registration, and NGO registration
- Login and logout connected to the backend
- Public NGO and requirement browsing
- Requirement details and item-donation offer creation
- Session restoration through `/api/auth/me`
- Role-protected routes and unauthorized/not-found pages

### NGO pages

- NGO organization-profile setup
- Verification-document upload and management
- NGO requirement management
- Incoming donation-offer management
- Impact-report creation with evidence upload

### Donor pages

- Donor donation history and status tracking
- Impact-report viewing
- Notifications

### Admin pages

- Admin dashboard with platform statistics and recent audit actions
- NGO verification queue with search, status filters, and pagination
- NGO profile and private-document review
- Individual document approval and rejection
- Final NGO approval and rejection
- User search, filtering, profile inspection, suspension, and reactivation
- Requirement search, filtering, detail inspection, and administrative closure
- Admin navigation links for Dashboard, NGO Verification, Users, and Requirements

## Backend

- Express 5 API with CORS, JSON parsing, cookie parsing, JSON 404 responses,
  centralized errors, Zod validation, and login rate limiting
- PostgreSQL access through Prisma 7.8.0
- Secure bcrypt password hashes and opaque database-backed sessions
- Authentication and role-authorization middleware
- Donor and NGO registration, login, current-user, and logout endpoints
- NGO profile, document upload, and verification endpoints
- Admin NGO review and audit operations
- NGO requirement and public requirement endpoints
- Donor offer and NGO offer-management endpoints
- Impact reports, private evidence files, and donor notifications
- Admin dashboard, user management, and requirement-oversight endpoints

## Database and Prisma

### Applied migrations

- `20260713150914_create_users`
- `20260715163118_add_donor_profiles`
- `20260715170344_add_ngo_profiles`
- `20260722144909_add_sessions`
- `20260722160707_add_ngo_documents`
- `20260722161808_add_notifications_and_admin_logs`
- `20260722172001_add_document_audit_actions`
- `20260722174755_add_donation_requirements`
- `20260722185401_add_donation_offers`
- `20260722191521_add_impact_reports`

### Domain tables

- `users`
- `donor_profiles`
- `ngo_profiles`
- `sessions`
- `ngo_documents`
- `notifications`
- `admin_action_logs`
- `donation_requirements`
- `donation_offers`
- `donation_impact_reports`
- `impact_evidence`

Generated Prisma Client files live in `server/src/generated/prisma` and must
not be edited manually.

## Verified Earlier During Development

- Donor and NGO registration
- Duplicate-account and validation-error handling
- Password hashing and database persistence
- Login, current-user restoration, logout, and session revocation
- Authentication and role protection
- NGO profile creation
- Database and API health endpoints

Later feature work was created without manual testing at the user's request.
Those workflows now have automated API coverage, but they still need a manual
browser and responsive-layout verification pass before deployment.

## Automated Test Coverage

### Backend

- Vitest and Supertest integration-test setup
- Isolated PostgreSQL database: `daanova_test`
- Test-database name guard and fixture cleanup
- API health and JSON 404 behavior
- Donor and NGO registration, validation, duplicate protection, password
  hashing, login, session cookies, current-user restoration, and logout
- Authentication and Donor/NGO/Admin role boundaries
- NGO profile onboarding
- NGO document upload, file validation, private access, document review, final
  verification decisions, notifications, and audit logs
- Requirements, public browsing, donation offers, status transitions, receipt,
  impact reports, evidence, and final Donor notification
- Admin dashboard, user suspension/reactivation, requirement closure,
  notifications, and audit history

Result: **8 test files and 61 tests passing**.

### Frontend

- Vitest, jsdom, and Testing Library setup
- Protected-route loading, login redirect, role redirect, and allowed access
- Login success and safe error presentation
- Explore Needs rendering, filtering, progress, and empty state
- Donor dashboard data presentation
- NGO dashboard onboarding and approved-organization summaries

Result: **5 test files and 13 tests passing**.

### Static verification

- Frontend ESLint passes
- Backend ESLint passes
- Vite production build succeeds
- Test cleanup leaves no test users or uploaded test files behind

## Security and Production Hardening

- Helmet response headers and reduced Express fingerprinting
- Validated environment configuration and production origin requirement
- Configurable credentialed CORS allowlist
- Unsafe cross-origin request rejection
- Explicit JSON body limit and safe malformed/oversized body errors
- General API, login, and upload-specific rate limits
- PDF/JPEG/PNG magic-byte validation
- No-store headers on private responses
- Centralized secure cookie configuration
- Configurable reverse-proxy trust
- Graceful HTTP and Prisma shutdown
- Automated security regression tests

See `10_SECURITY_AND_PRODUCTION.md` for deployment requirements.

## Dependency Audit

Prisma and its related packages were upgraded together to 7.9.0. Current
frontend and backend audits both report zero vulnerabilities.

## Commands

Backend development server:

```bash
cd "/Users/mohitsingh/Documents/project 1/Daanova/server"
npm run dev
```

Frontend development server:

```bash
cd "/Users/mohitsingh/Documents/project 1/Daanova/client"
npm run dev
```

## Remaining Work

- Provision external production services: managed PostgreSQL, private
  S3-compatible storage, HTTPS hosting, monitoring, and backups.
- Run the production-domain launch checklist in `DEPLOYMENT.md`.
- Add optional portfolio delivery material: screenshots, demo video, résumé
  points, and interview preparation.

Do not manually edit `node_modules`, generated Prisma Client files, migration
history, or build output.
