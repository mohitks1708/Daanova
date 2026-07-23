# Backend API Plan

Base path:

```text
/api
```

The current implementation uses `/api`. Introducing API versioning such as
`/api/v1` can be considered later as a deliberate migration.

## Standard Responses

Success:

```json
{
  "success": true,
  "message": "Operation completed",
  "data": {}
}
```

Error:

```json
{
  "success": false,
  "message": "Operation failed",
  "errors": []
}
```

## Authentication

- `POST /api/auth/register/donor` — implemented
- `POST /api/auth/register/ngo` — implemented
- `POST /api/auth/login` — implemented
- `GET /api/auth/me` — implemented and protected
- `POST /api/auth/logout` — implemented and protected
- `POST /api/auth/logout-all` — planned later

Authentication uses a random opaque token in an HttpOnly cookie. Only its
SHA-256 hash is stored in PostgreSQL. Current sessions expire after seven days
and are retained with `revokedAt` when the user logs out.

All paths below are relative to `/api`.

## Public NGOs

- `GET /ngos` — implemented
- `GET /ngos/:ngoId` — implemented

Support search, category, location, sorting, and pagination. Only approved NGOs are public.

## NGO Profile and Verification Submission

- `POST /ngo/profile` — implemented
- `GET /ngo/profile` — implemented
- NGO document upload, listing, and deletion — implemented

## Admin NGO Verification

- `GET /admin/ngos` — implemented
- `GET /admin/ngos/:ngoId` — implemented
- Private NGO-document access — implemented
- NGO-document approval/rejection — implemented
- `PATCH /admin/ngos/:ngoId/approve` — implemented
- `PATCH /admin/ngos/:ngoId/reject` — implemented

Every decision needs an audit log and user notification.

## Public Requirements

- `GET /requirements` — implemented
- `GET /requirements/:requirementId` — implemented

## NGO Requirements

- NGO requirement creation and listing — implemented
- NGO requirement updates and status management — implemented

Only approved NGOs may publish.

## Donor Donation Offers

- Donor offer creation — implemented
- Donor offer listing and details — implemented
- Donor offer status actions — implemented

## NGO Donation-Offer Management

- NGO incoming-offer listing and details — implemented
- Offer acceptance and rejection — implemented
- Donation progress/status workflow — implemented

Accepting an offer must use a transaction to prevent quantity conflicts.

## Impact Reports

- NGO impact-report creation — implemented
- Private impact-evidence upload and access — implemented
- Donor impact-report viewing — implemented

Submitting the report changes status to UTILIZED and creates a donor notification.

## Notifications

- Notification listing — implemented
- Unread-count reporting — implemented
- Mark-one and mark-all read operations — implemented

## Profiles

- `GET /profile`
- `PATCH /profile`
- `PATCH /profile/password`

## Admin Management

- Admin dashboard and statistics — implemented
- User listing, details, suspension, and reactivation — implemented
- Requirement listing, details, and administrative closure — implemented
- Admin action history — implemented

## Security Pipeline

```text
Request
→ Security headers
→ Rate limiting
→ Cookie parsing
→ Authentication
→ Role authorization
→ Ownership checks
→ Zod validation
→ Controller/service
→ Prisma transaction/query
→ Safe response
```

## Common HTTP Codes

- `200` success
- `201` created
- `204` success without response body
- `400` bad request
- `401` not authenticated
- `403` not authorized
- `404` not found
- `409` conflict
- `422` validation failure
- `429` too many requests
- `500` unexpected server error
