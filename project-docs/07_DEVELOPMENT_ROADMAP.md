# Development Roadmap

Work in small, approved checkpoints. Features created without testing still
require a verification pass before deployment.

## Phase 0 — Planning and Environment

- Finalize idea and scope — complete
- Select stack — complete
- Plan pages — complete
- Plan database — complete
- Plan API — complete
- Plan frontend components — complete
- Configure Node.js 24 LTS — complete
- Create project documentation — complete

## Phase 1 — Frontend Foundations

- Vite + React setup — complete
- Global CSS reset — complete
- Header and responsive navigation — complete
- React Router — complete
- Basic public routes — complete
- Login form structure and styling — complete
- Registration-choice page — complete
- Donor registration form — complete and connected to backend
- NGO registration form — complete and connected to backend
- Basic form validation — complete for current forms
- Not-found page — complete
- Home and not-found navigation links — complete

Phase 1 frontend foundations are complete.

## Phase 2 — Backend Foundation

- Create `server` folder — complete
- Initialize Node package — complete
- Install Express and essential dependencies — complete
- Add environment configuration — complete
- Create health-check endpoints — complete
- Add centralized error middleware — complete
- Add Zod validation pattern — complete
- Add backend ESLint — complete
- Add automated tests — pending

## Phase 3 — PostgreSQL and Prisma

- Configure local PostgreSQL — complete
- Install Prisma — complete
- Create User, DonorProfile, NgoProfile, and Session models — complete
- Run and verify migrations — complete
- Generate Prisma Client — complete
- Add database health check — complete
- Add seed data — pending
- Add remaining domain models — completed as their phases begin

## Phase 4 — Authentication

- Donor registration endpoint — complete and tested
- NGO account registration endpoint — complete and tested
- Password hashing with bcrypt — complete
- Secure opaque-token session creation — complete and tested
- Login/logout/current-user endpoints — complete and tested
- Auth middleware — complete and tested
- Frontend registration and login API connection — complete and tested
- Frontend current-user restoration and logout state — complete and tested
- Rate limiting — complete for authentication
- Backend role middleware — complete
- Frontend protected routes — complete
- Automated authentication tests — pending
- Dedicated AuthContext — optional refactor when authentication state grows

## Phase 5 — NGO Verification

- NGO organization profile — complete
- Document upload — complete
- Admin review queue — complete
- Private document review — complete
- Document approval/rejection — complete
- NGO approval/rejection — complete
- Notifications and audit logs — complete

## Phase 6 — Requirements

- Requirement schema and API — complete
- Category-specific validation — complete
- NGO requirement management — complete
- Public browsing — complete
- Search, filters, sorting, and pagination — complete
- Requirement details — complete

## Phase 7 — Donation Workflow

- Donor offer form — complete
- Donor offer history — complete
- NGO offer review — complete
- Accept/reject workflow — complete
- Donation status updates — complete

## Phase 8 — Impact and Notifications

- Impact-report form — complete
- Evidence upload — complete
- Utilization reporting — complete
- Donor notification — complete
- Impact viewer — complete
- Notification list and read state — complete

## Phase 9 — Dashboards and Administration

- Donor donation page — complete
- NGO requirement and offer pages — complete
- Admin dashboard — complete
- NGO verification frontend — complete
- User management — complete
- Requirement oversight — complete
- Statistics and recent audit activity — complete
- Dedicated Donor and NGO dashboard improvements — pending
- Complaints and reports — pending if retained in first release

## Phase 10 — Quality and Delivery

- Automated frontend component tests — complete (12 passing)
- Automated API integration tests — complete (46 passing)
- API-level donation-to-impact end-to-end flow — complete
- Browser-level end-to-end tests — pending
- Application security review and hardening — complete
- Production hosting security verification — pending deployment
- Accessibility review
- Responsive QA
- API documentation
- Deployment
- Demo accounts
- Screenshots and demo video
- Final README
- Resume bullet points and interview preparation
