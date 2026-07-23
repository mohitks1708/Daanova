# Frontend Plan

## Frontend Structure

```text
client/src/
├── assets/
├── components/
│   ├── common/
│   ├── donations/
│   ├── forms/
│   ├── ngo/
│   └── requirements/
├── context/
├── hooks/
├── layouts/
├── pages/
│   ├── public/
│   ├── auth/
│   ├── donor/
│   ├── ngo/
│   ├── admin/
│   └── errors/
├── routes/
├── services/
├── constants/
├── utils/
├── validators/
├── App.jsx
├── main.jsx
└── index.css
```

Do not create every folder prematurely. Add folders when their first real file is needed.

## Public Pages

- `/` Home
- `/ngos` Browse approved NGOs
- `/ngos/:ngoId` NGO details
- `/requirements` Browse requirements
- `/requirements/:requirementId` Requirement details
- `/about`
- `/contact`

## Authentication Pages

- `/login`
- `/register`
- `/register/donor`
- `/register/ngo`
- `/forgot-password`
- `/reset-password/:token`

## Donor Pages

- `/donor/dashboard`
- `/requirements/:requirementId/donate`
- `/donor/donations`
- `/donor/donations/:donationId`
- `/donor/notifications`
- `/donor/profile`

## NGO Pages

- `/ngo/dashboard`
- `/ngo/profile/setup`
- `/ngo/verification`
- `/ngo/profile`
- `/ngo/requirements`
- `/ngo/requirements/new`
- `/ngo/requirements/:requirementId`
- `/ngo/requirements/:requirementId/edit`
- `/ngo/donations`
- `/ngo/donations/:donationId`
- `/ngo/donations/:donationId/impact`

## Admin Pages

- `/admin/dashboard`
- `/admin/ngos`
- `/admin/ngos/:ngoId`
- `/admin/users`
- `/admin/requirements`
- `/admin/donations`
- `/admin/complaints`
- `/admin/reports`

## Error Pages

- Unauthorized
- Not found
- Server error

## Shared Components

- Header
- Footer
- Dashboard sidebar and header
- Button
- Input
- Select
- Textarea
- Checkbox
- File upload
- Modal
- Badge
- Card
- Spinner
- Empty state
- Error message
- Pagination
- Search input
- Confirmation dialog

## Domain Components

- NGO card and verification badge
- Requirement card and progress indicator
- Donation card and filters
- Donation timeline
- Dispatch form
- Receipt confirmation form
- Impact-report form and viewer
- Notification bell and list

## Dynamic Forms

The requirement category controls which additional fields appear. Use shared fields plus category-specific child components.

## Authentication State

Plan for an `AuthContext` that stores:

- Current safe user data
- Authentication state
- Loading state
- Login/logout/refresh functions

Sensitive session tokens must not be stored in React state. Use secure HTTP-only cookies.

## Protected Routes

- `/donor/*` — DONOR only
- `/ngo/*` — NGO only
- `/admin/*` — ADMIN only

Frontend checks improve UX. Backend authorization provides actual security.

## API Service Layer

Planned services:

- `apiClient.js`
- `authService.js`
- `ngoService.js`
- `requirementService.js`
- `donationService.js`
- `notificationService.js`
- `adminService.js`

## Required UI States

Every data page should support:

- Loading
- Success with data
- Success with no data
- Error

## Accessibility

- Proper labels
- Keyboard navigation
- Visible focus
- Alternative text
- Sufficient contrast
- Text labels in addition to colour
- Helpful validation errors

## Responsive Design

Support mobile, tablet, laptop, and desktop. Tables may become cards on small screens. Sidebars should become mobile menus.

