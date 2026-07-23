# Architecture and Technology Stack

## High-Level Architecture

```text
Donor / NGO / Admin
        ↓
React frontend in the browser
        ↓ REST API requests
Node.js + Express backend
        ↓ Prisma queries
PostgreSQL database
        ↓
File storage for documents and evidence
```

The frontend must never connect directly to PostgreSQL. It communicates through the backend API.

## Frontend

- HTML
- CSS
- JavaScript
- React
- Vite
- React Router
- Tailwind CSS later, after CSS fundamentals
- Browser Fetch API
- Lucide React later for icons

### Responsibilities

- Display pages and reusable components
- Collect and validate user input
- Call backend APIs
- Show loading, success, empty, and error states
- Protect role-specific routes for user experience
- Provide responsive and accessible design

Frontend route protection is not sufficient security. The backend must enforce every permission.

## Backend

- Node.js
- Express
- Zod
- bcrypt
- Secure HTTP-only cookie sessions
- Node `crypto`
- Cookie Parser
- CORS
- Helmet
- Express Rate Limit
- Multer

### Responsibilities

- Authentication
- Role authorization
- Ownership checks
- Input validation
- Business rules
- Donation-state transitions
- Notifications
- File-upload handling
- Database access
- Safe API responses

## Database

- PostgreSQL
- Prisma ORM
- SQL fundamentals

## Testing

- Vitest
- React Testing Library
- Supertest
- Manual browser testing
- `curl` for API testing

## Code Quality

- ESLint
- Prettier later
- Git

## Documentation

- Markdown
- OpenAPI/Swagger later

## Deployment — Provider Not Yet Selected

Potential categories:

- Frontend host
- Node.js backend host
- Managed PostgreSQL
- Cloud object storage
- GitHub Actions for CI

No provider should be selected without reviewing current pricing, limits, and project needs.

## Local Environment

- macOS
- Node.js 24 LTS
- npm
- Git
- Codex workspace
- Vite development server

