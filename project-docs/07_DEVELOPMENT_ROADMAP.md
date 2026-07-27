# Development Roadmap

Last updated: 23 July 2026

## Completed Product Work

### Planning and foundations

- Product idea, first-version scope, pages, database, API, and component plan
- React/Vite frontend and Express backend
- PostgreSQL/Prisma database and migration history
- Shared responsive design system and role-aware navigation

### Authentication and permissions

- Donor, NGO, and Admin accounts
- bcrypt password hashing
- Opaque database-backed cookie sessions
- Login, current-user restoration, logout, and session revocation
- Backend authentication, role, ownership, and account-status checks
- Protected frontend routes and role redirects
- Authentication and API rate limiting

### NGO verification

- Organization profile and verification documents
- Private document upload and review
- Admin approval, rejection, suspension, remarks, notifications, and audit logs

### Donation workflow

- NGO requirements with category rules
- Public browsing, searching, filtering, sorting, pagination, and details
- Donor item offers
- NGO accept/reject workflow
- Dispatch, receipt confirmation, completion, and history
- Impact reports, evidence, and Donor notifications

### Role-specific experiences

- Public marketing and discovery pages
- Donor dashboard, donations, impact, and notifications
- NGO onboarding, dashboard, requirements, offers, and impact builder
- Admin dashboard, verification, user management, and requirement oversight

### Quality and security

- 61 backend tests across 8 files
- 13 frontend tests across 5 files
- Frontend and backend ESLint
- Production build verification
- Security hardening and upload validation
- Responsive and visual review

### Deployment

- Production multi-stage Dockerfile
- Docker Compose application/database/proxy stack
- GitHub Actions image build and GHCR publication
- AWS EC2 production host
- Private S3 object storage through an IAM instance role
- Name.com DNS and Caddy-managed HTTPS
- Live production site at `https://daanova.live`
- Admin account and production health verification

## Current Operations Work

- Activate the prepared daily PostgreSQL-to-S3 backup timer on EC2.
- Add the backup-prefix permissions to the EC2 IAM policy.
- Add a 14-day S3 lifecycle rule for database backups.
- Perform and document one restore rehearsal.
- Add uptime monitoring and alerting.

## Recommended Portfolio Finish

- Add full browser end-to-end tests with Playwright.
- Add accessibility automation plus a keyboard/screen-reader pass.
- Capture final screenshots and a short demonstration video.
- Add API documentation or an exported API collection.
- Add résumé bullet points using measured, truthful results.
- Create demo accounts or safe seed data if public evaluation needs them.

## Recommended DevOps Improvements

- Add lint and automated tests to GitHub Actions before image publication.
- Pin production deployment to an immutable SHA image instead of only `latest`.
- Add automatic deployment through GitHub OIDC and AWS Systems Manager.
- Add deployment health checks and rollback to the previous image.
- Add image vulnerability scanning and dependency update automation.

## Future Product Features

These are intentionally outside the first release:

- Online payments and receipts
- Email/SMS notifications
- Chat and pickup logistics
- Maps and location-based discovery
- Ratings and NGO trust score
- Complaints and public reporting workflow
- Volunteer registration
- Multiple languages and mobile application
- Analytics, recommendations, and fraud detection

## Scaling Path

If usage grows:

1. Move PostgreSQL from EC2 Docker to managed PostgreSQL/RDS.
2. Restore the latest verified backup and switch `DATABASE_URL`.
3. Use managed Redis for shared rate limits and caching.
4. Run multiple stateless application replicas behind a load balancer.
5. Move logs and metrics to a centralized monitoring platform.
6. Use a CDN for public static assets.
