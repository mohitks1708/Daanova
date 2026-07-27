# Daanova Documentation — Start Here

Last updated: 23 July 2026

This folder is the project handoff, learning reference, and interview-preparation
guide for Daanova. A new developer or AI assistant should read this file first.

## Project in One Sentence

Daanova is a full-stack platform where verified NGOs publish item requirements,
donors offer useful items, and NGOs later show donors where those items were
used through receipt confirmation, impact reports, and evidence.

## Live Project

- Production: <https://daanova.live>
- Source code: <https://github.com/mohitks1708/Daanova>
- Local frontend: `http://localhost:5173`
- Local API: `http://localhost:5001`

## Main Workflow

```text
NGO registration
→ Organization profile and private documents
→ Admin verification
→ NGO requirement
→ Donor offer
→ NGO acceptance
→ Donor dispatch
→ NGO receipt confirmation
→ Impact report and evidence
→ Donor notification
```

## Current State

The first-version application is implemented and deployed. It includes the
public website plus protected Donor, NGO, and Admin areas. There are 74 passing
automated tests: 61 backend tests and 13 frontend tests.

Production runs on one AWS EC2 instance using Docker Compose:

```text
Name.com DNS
→ Caddy HTTPS reverse proxy
→ React + Express application container
→ PostgreSQL container
→ Private Amazon S3 storage
```

GitHub Actions builds and publishes the production image to GitHub Container
Registry. Deployment from the registry to EC2 is currently manual.

## Documentation Map

1. `01_PROJECT_VISION.md` — problem, users, and product purpose
2. `02_APPROVED_SCOPE.md` — first-version and future scope
3. `03_ARCHITECTURE_AND_STACK.md` — code and production architecture
4. `04_DATABASE_PLAN.md` — entities, relationships, and data rules
5. `05_API_PLAN.md` — API resources and endpoint design
6. `06_FRONTEND_PLAN.md` — routes, pages, and components
7. `07_DEVELOPMENT_ROADMAP.md` — completed and remaining phases
8. `08_CURRENT_PROGRESS.md` — exact project status and next work
9. `09_WORKING_RULES.md` — collaboration rules for this beginner-led project
10. `10_SECURITY_AND_PRODUCTION.md` — controls, risks, and launch checklist
11. `11_DEVOPS_AND_CICD.md` — Docker, AWS, CI/CD, DNS, HTTPS, and operations
12. `12_INTERVIEW_GUIDE.md` — project explanation and likely interview questions

The root `README.md` is the public portfolio overview. The root
`DEPLOYMENT.md` is the step-by-step production runbook.

## Instructions for Future Development

The project owner is learning development from the beginning.

Before changing code:

1. Explain the task and why it is needed.
2. Name the files that will change.
3. Explain the important technology and code concepts.
4. Ask for approval unless the owner has already approved that exact task.

After changing code:

1. List every file changed.
2. Explain what changed and why.
3. Report verification performed and its result.
4. Explain the next recommended task.

Never commit `.env` files, passwords, session tokens, AWS credentials, database
backups, uploaded private documents, or other secrets.
