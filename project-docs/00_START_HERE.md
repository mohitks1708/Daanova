# Daanova AI Handoff — Start Here

This folder is the complete planning and handoff reference for Daanova. A new AI assistant or developer should read these files in numeric order before making changes.

## Project Summary

Daanova is a full-stack platform that connects verified NGOs with donors. NGOs publish category-specific item requirements, donors offer suitable items, both sides track the donation journey, and NGOs must publish an impact report explaining where and how donated items were used.

The core promise is not merely donation collection. It is traceable impact:

```text
Verified NGO request
→ Donor offer
→ NGO acceptance
→ Dispatch
→ NGO receipt confirmation
→ NGO utilization report
→ Donor impact notification
```

## Current Stage

Frontend foundations, the Express backend foundation, PostgreSQL/Prisma setup,
donor and NGO account registration, and secure cookie-session authentication are
working. Login, current-user restoration, and logout have been connected to the
React interface and tested end to end.

The project is finishing Phase 4 — Authentication. The next authentication
work is rate limiting, backend role authorization, frontend protected routes,
and automated tests. After that, Phase 5 begins with the NGO organization
profile and verification workflow.

## Read Next

1. `01_PROJECT_VISION.md`
2. `02_APPROVED_SCOPE.md`
3. `03_ARCHITECTURE_AND_STACK.md`
4. `04_DATABASE_PLAN.md`
5. `05_API_PLAN.md`
6. `06_FRONTEND_PLAN.md`
7. `07_DEVELOPMENT_ROADMAP.md`
8. `08_CURRENT_PROGRESS.md`
9. `09_WORKING_RULES.md`

## Important Instruction for Any AI Assistant

The project owner is learning development from the beginning. Do not make unexplained changes. Before each new change, explain what will change, why it is required, which files are affected, and the important code concepts. After every action, report exactly what changed, why, verification results, and the updated project tree. Read `09_WORKING_RULES.md` before editing anything.
