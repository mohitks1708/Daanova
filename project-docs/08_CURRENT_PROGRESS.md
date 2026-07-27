# Current Progress

Last updated: 23 July 2026

## Summary

Daanova's complete first-version workflow is implemented across the React
frontend, Express API, PostgreSQL database, private file storage, and
role-specific interfaces. The application is live at <https://daanova.live>.

Estimated status:

- Core product: approximately **92% complete**
- Current DevOps/operations plan: approximately **70% complete**

These percentages distinguish the working application from optional
portfolio polish and production operations.

## Completed Application Areas

- Public home, NGO discovery, requirement discovery, and requirement details
- Donor and NGO registration
- Donor, NGO, and Admin login using secure database-backed sessions
- Role-protected navigation, pages, APIs, and ownership rules
- NGO profile, documents, verification, and Admin decisions
- Requirements, category validation, search, filters, sorting, and pagination
- Donation offers, acceptance/rejection, dispatch, receipt, and completion
- Impact reports, evidence, and Donor notifications
- Donor, NGO, and Admin dashboards
- Admin user management, requirement oversight, notifications, and audit logs
- Responsive visual refinement for all four user experiences

## Database

PostgreSQL contains:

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

Ten committed Prisma migrations build the schema. Production startup runs
`prisma migrate deploy` before Express starts.

## Verification

- Backend: 61 passing tests in 8 files
- Frontend: 13 passing tests in 5 files
- Total: 74 passing tests
- Frontend ESLint: passing
- Backend ESLint: passing
- Vite production build: passing
- Production application health: passing
- Production database health: passing
- HTTPS and custom domain: passing
- Production Admin login and dashboard: passing

## Live Deployment

- Domain: `daanova.live`
- DNS: Name.com
- Cloud: AWS, Mumbai region
- Compute: one EC2 `t3.micro` instance running Ubuntu 24.04
- Runtime: Docker Compose
- Services: Daanova application, PostgreSQL 17, and Caddy
- Container registry: GitHub Container Registry
- Private files: Amazon S3 through an EC2 IAM role
- HTTPS: automatically managed by Caddy
- CI: GitHub Actions builds and publishes an image on pushes to `main`
- CD: manual `git pull`, image pull, and Compose update

## Prepared but Not Yet Activated

- Daily PostgreSQL custom-format backups to S3
- systemd backup service and timer
- 14-day S3 lifecycle retention

Before activating backups, the EC2 IAM policy must allow object management
under the `database-backups/` prefix. After activation, one backup and one
restore rehearsal must be verified.

## Remaining Work by Priority

### Production reliability

1. Activate and verify the database backup timer.
2. Configure backup expiration in S3.
3. Perform a restore rehearsal.
4. Add an external uptime monitor and alert.
5. Record a deployment and rollback checklist.

### CI/CD

1. Run backend lint/tests and frontend lint/tests/build in GitHub Actions.
2. Publish the image only after quality checks pass.
3. Deploy immutable SHA-tagged images instead of relying only on `latest`.
4. Add GitHub OIDC and AWS Systems Manager deployment.
5. Verify health and automatically roll back a failed release.

### Portfolio finish

1. Add Playwright browser end-to-end coverage.
2. Complete automated and manual accessibility checks.
3. Capture screenshots and a short demo video.
4. Prepare safe demo data/accounts.
5. Add résumé bullet points and practice `12_INTERVIEW_GUIDE.md`.

## Local Environment

- Root: `/Users/mohitsingh/Documents/project 1/Daanova`
- Frontend: `/Users/mohitsingh/Documents/project 1/Daanova/client`
- Backend: `/Users/mohitsingh/Documents/project 1/Daanova/server`
- Node.js 24.18.0
- npm 11.16.0
- PostgreSQL 17.10

Do not manually edit `node_modules`, generated Prisma Client files, migration
history, build output, or production secrets.
