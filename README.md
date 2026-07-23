# Daanova

> Giving with trust. Creating impact.

Daanova is a full-stack NGO-donor connect platform that helps verified NGOs share their current item requirements and enables donors to contribute useful items with transparency. The platform tracks a donation from the initial offer through delivery, receipt confirmation, and a final impact report explaining where and how the donated items were used.

## Problem Statement

People often want to donate but may not know which NGOs are genuine, what those NGOs currently need, or how donated items are eventually used. At the same time, smaller NGOs may struggle to reach suitable donors and demonstrate their work online.

Daanova addresses these problems by providing one platform where:

- Admins verify NGOs before they can publish requirements.
- Approved NGOs post clear, category-specific item requirements.
- Donors discover requirements and offer suitable items.
- Both sides track every important donation status.
- NGOs publish impact reports after using or distributing donated items.
- Donors receive notifications and see the result of their contribution.

## User Roles

### Donor

A donor can:

- Register and log in.
- Browse verified NGOs and their requirements.
- Search and filter requirements by category and location.
- Offer clothes, medicines, food, educational material, and other approved items.
- Provide category-specific information about offered items.
- Track donation progress.
- Add dispatch or delivery details.
- Receive notifications.
- View NGO receipt confirmations and impact reports.

### NGO

An NGO can:

- Register and create an organization profile.
- Upload verification documents.
- Submit its profile for admin verification.
- Post item requirements after approval.
- Accept or reject donation offers.
- Confirm receipt of donated items.
- Explain where and how donated items were used.
- Upload photos, bills, receipts, or reports as impact evidence.

### Admin

An admin can:

- Review NGO profiles and verification documents.
- Approve, reject, or suspend NGOs.
- Manage users and suspicious accounts.
- Monitor requirements and donation activity.
- Record reasons for important administrative actions.
- View basic platform statistics.

## First-Version Scope

The first working version will focus on item donations. It will include:

1. Donor and NGO registration and login.
2. Protected Donor, NGO, and Admin areas.
3. NGO profile creation and document upload.
4. Admin verification of NGO applications.
5. Category-specific NGO requirements.
6. Public NGO and requirement browsing.
7. Category-specific donation offers.
8. NGO acceptance or rejection of offers.
9. Donor dispatch information.
10. NGO receipt confirmation.
11. NGO impact reports with supporting evidence.
12. Donor donation history and in-app notifications.

Online payments, chat, maps, email, SMS, AI recommendations, and the Daanova Trust Score are planned for later phases.

## Donation Workflow

```text
NGO registers
    -> Admin verifies the NGO
    -> NGO posts an item requirement
    -> Donor submits a donation offer
    -> NGO accepts or rejects the offer
    -> Donor dispatches or delivers the items
    -> NGO confirms receipt
    -> NGO submits an impact report
    -> Donor receives a notification and views the impact
```

The main donation statuses are:

```text
REQUESTED -> ACCEPTED -> IN_PROGRESS -> RECEIVED -> COMPLETED
```

An offer may instead become `REJECTED` or `CANCELLED` when permitted by the workflow.

## Donation Categories

The first version will support separate forms for:

- Clothes
- Medicines
- Food
- Books and educational material
- Stationery
- Other approved items

Medicine and perishable-food donations will require additional validation and safety checks.

## Technology Stack

### Frontend

- HTML, CSS, and JavaScript fundamentals
- React
- Vite
- React Router
- Browser Fetch API

### Backend

- Node.js
- Express
- Zod
- bcrypt
- Secure HTTP-only cookie authentication
- Multer for file uploads

### Database

- PostgreSQL
- Prisma ORM
- SQL fundamentals

### Testing and Quality

- Vitest
- React Testing Library
- Supertest
- ESLint
- Git

## Development Phases

1. Learn the required web-development foundations.
2. Create the project structure and documentation.
3. Build the React foundation and shared design system.
4. Build public pages and authentication screens.
5. Build the Express API foundation.
6. Design and connect the PostgreSQL database.
7. Implement authentication and role-based authorization.
8. Implement NGO verification.
9. Implement requirements and category-specific donations.
10. Implement status tracking, receipt confirmation, and impact reports.
11. Implement notifications and dashboards.
12. Add automated tests, security improvements, and accessibility.
13. Prepare deployment, documentation, and a project demonstration.

## Current Status

- Project idea: Approved
- Technology stack: Approved
- Page plan: Approved
- Database plan: Approved
- Backend API plan: Approved
- Frontend component plan: Approved
- Development environment: Node.js 24 LTS, npm, and Git ready
- Public, Donor, NGO, and Admin applications: Complete
- Authentication and role permissions: Complete
- NGO verification and private documents: Complete
- Donation requirements and offer lifecycle: Complete
- Impact reporting and Donor notifications: Complete
- Automated verification: 74 tests passing
- Production container and deployment guide: Complete
- External hosting account setup: Pending

## Run Locally

Backend:

```bash
cd server
npm install
npm run db:generate
npm run dev
```

Frontend:

```bash
cd client
npm install
npm run dev
```

The frontend runs at `http://localhost:5173` and the API runs at
`http://localhost:5001`.

## Deploy

Daanova includes a production Docker image that serves the React application
and Express API from one origin. Production requires managed PostgreSQL and a
private S3-compatible bucket.

See [DEPLOYMENT.md](./DEPLOYMENT.md) for environment variables, migrations,
Admin creation, health checks, backups, and launch verification.

## Learning Approach

This project is being developed from the beginning with beginner-friendly explanations. Each implementation step will explain:

- What is being built.
- Which technology is being used.
- Why the technology is needed.
- Which files change.
- What the important code means.
- How to run and verify the result.
