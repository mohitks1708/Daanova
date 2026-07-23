# Database Plan

Database: PostgreSQL

Access layer: Prisma ORM

## Core Tables

### `users`

Shared account data:

- `id`
- `name`
- `email` — unique
- `phone`
- `passwordHash`
- `role` — DONOR, NGO, ADMIN
- `accountStatus` — ACTIVE, SUSPENDED, DEACTIVATED
- `emailVerified`
- `createdAt`
- `updatedAt`

Passwords must never be stored as readable text.

### `donor_profiles`

- `id`
- `userId`
- `city`
- `state`
- `profileImageUrl`
- timestamps

### `ngo_profiles`

- `id`
- `userId`
- `organizationName`
- `registrationNumber`
- `yearEstablished`
- `category`
- `description`
- `address`
- `city`
- `state`
- `websiteUrl`
- `logoUrl`
- `verificationStatus` — PENDING, APPROVED, REJECTED, SUSPENDED
- `verificationRemarks`
- `verifiedAt`
- `verifiedBy`
- timestamps

### `ngo_documents`

- `id`
- `ngoId`
- `documentType`
- `fileUrl`
- `originalFileName`
- `mimeType`
- `reviewStatus`
- `reviewRemarks`
- `uploadedAt`
- `reviewedAt`

Private verification documents must not be publicly accessible.

### `requirements`

- `id`
- `ngoId`
- `title`
- `category`
- `itemName`
- `requiredQuantity`
- `unit`
- `purpose`
- `description`
- `usageLocation`
- `neededBy`
- `status` — DRAFT, OPEN, PARTIALLY_FULFILLED, FULFILLED, CLOSED
- `categoryDetails` — JSONB validated by category
- timestamps

### `requirement_images`

- `id`
- `requirementId`
- `fileUrl`
- `caption`
- `createdAt`

### `donations`

An offer becomes a tracked donation record.

- `id`
- `requirementId`
- `donorId`
- `offeredQuantity`
- `unit`
- `itemCondition`
- `deliveryMethod`
- `expectedDeliveryDate`
- `donorMessage`
- `status`
- `rejectionReason`
- `categoryDetails` — JSONB
- timestamps

### `donation_status_history`

- `id`
- `donationId`
- `fromStatus`
- `toStatus`
- `changedBy`
- `note`
- `createdAt`

Every status change must create a history record.

### `delivery_details`

- `id`
- `donationId`
- `deliveryMethod`
- `courierName`
- `trackingNumber`
- `dispatchedAt`
- `expectedArrival`
- `deliveryNote`
- `proofFileUrl`

### `receipt_confirmations`

- `id`
- `donationId` — unique
- `confirmedBy`
- `quantityReceived`
- `conditionReceived`
- `receivedAt`
- `note`
- `proofFileUrl`
- `createdAt`

### `impact_reports`

- `id`
- `donationId` — unique
- `ngoId`
- `usageDate`
- `usageLocation`
- `quantityUsed`
- `beneficiaryGroup`
- `beneficiaryCount`
- `description`
- timestamps

### `impact_files`

- `id`
- `impactReportId`
- `fileType` — PHOTO, BILL, RECEIPT, REPORT
- `fileUrl`
- `caption`
- `uploadedAt`

### `notifications`

- `id`
- `userId`
- `type`
- `title`
- `message`
- `relatedDonationId`
- `isRead`
- `createdAt`
- `readAt`

### `sessions`

- `id`
- `userId`
- `tokenHash`
- `expiresAt`
- `createdAt`
- `revokedAt`

Only a hash of the session token should be stored.

### `password_reset_tokens`

Add when password recovery is implemented.

### `admin_action_logs`

- `id`
- `adminId`
- `action`
- `targetType`
- `targetId`
- `reason`
- `createdAt`

## Important Rules

- Unique emails
- Positive quantities
- One role-specific profile per account
- Only approved NGOs can publish requirements
- Donation ownership checks
- One receipt confirmation per donation
- One impact report per donation
- Impact quantity cannot exceed received quantity
- Important history should be archived rather than silently deleted
- Database transactions must prevent over-accepting requirement quantity
- Remaining quantity should be calculated from accepted active donations

