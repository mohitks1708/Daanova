# Daanova Web Client

This folder contains the React single-page application for Daanova.

## Technology

- React 19
- React Router 8
- Vite 8
- Fetch API
- Vitest and React Testing Library
- ESLint

## Responsibilities

- Public NGO and requirement discovery
- Donor, NGO, and Admin registration/login experiences
- Role-protected dashboards and workflows
- Form state and client-side validation feedback
- Loading, empty, success, and error states
- Responsive and accessible presentation

The client does not connect directly to PostgreSQL or S3. It calls the Express
API. The backend remains responsible for authentication and permissions.

## Local Commands

```bash
cd "/Users/mohitsingh/Documents/project 1/Daanova/client"
npm install
npm run dev
```

Open `http://localhost:5173`.

Quality commands:

```bash
npm run lint
npm test
npm run build
npm run preview
```

During local development, API requests target `http://localhost:5001`. The
production build uses the same origin as the backend.
