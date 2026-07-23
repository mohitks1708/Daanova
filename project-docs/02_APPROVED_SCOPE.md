# Approved Scope

## First Working Version

The first working version focuses on item donations. Online payments are not part of the initial implementation.

### Essential Features

1. Donor registration and login
2. NGO registration and login
3. Admin login
4. NGO organization-profile creation
5. NGO verification-document upload
6. Admin approval or rejection of NGOs
7. Approved NGO requirement creation
8. Public NGO and requirement browsing
9. Search and filtering by category and location
10. Category-specific donation offers
11. NGO acceptance or rejection of offers
12. Donor dispatch details
13. NGO receipt confirmation
14. Donation status timeline
15. NGO impact report
16. Impact evidence upload
17. Donor donation history
18. In-app donor notifications
19. Role-based protected pages
20. Logout

## Donation Categories

- Clothes
- Medicines
- Food
- Books and educational material
- Hygiene products
- Household essentials
- Animal-care supplies
- Other approved items

Each category has different form fields.

### Clothes

- Clothing type
- Intended age group
- Size
- Gender category or unisex
- New or used
- Condition
- Washed and packed confirmation
- Photos

### Medicines

- Medicine name
- Manufacturer
- Batch number
- Quantity
- Expiry date
- Sealed/unopened confirmation
- Storage requirements
- Package photos

Medicine donations require stricter review. Expired, opened, damaged, or unsuitable medicines must not be accepted. Exact legal and medical compliance requirements must be verified before public release.

### Food

- Food type
- Packaged or freshly prepared
- Quantity and unit
- Preparation or packaging date
- Expiry or best-before date
- Storage requirements
- Pickup deadline
- Photos

### Education

- Item type
- Subject or category
- Language
- Education level
- New or used
- Condition
- Quantity

## Donation Statuses

Main successful flow:

```text
REQUESTED → ACCEPTED → DISPATCHED → RECEIVED → UTILIZED
```

Other possible statuses:

- `REJECTED`
- `CANCELLED`

Status ownership:

| Transition | Allowed actor |
|---|---|
| Create `REQUESTED` | Donor |
| `REQUESTED` to `ACCEPTED` | NGO |
| `REQUESTED` to `REJECTED` | NGO |
| Pending cancellation | Donor, subject to rules |
| `ACCEPTED` to `DISPATCHED` | Donor |
| `DISPATCHED` to `RECEIVED` | NGO |
| `RECEIVED` to `UTILIZED` | NGO through impact report |

Users must not skip required stages.

## Impact Report

Required fields:

- Usage/distribution date
- Usage location
- Quantity used
- Beneficiary group
- Beneficiary count
- Detailed explanation
- Supporting evidence

The system must not collect unnecessary beneficiary names or sensitive medical information.

## Phase 2 Features

- Daanova Trust Score
- Online payments
- Receipts
- Email and SMS notifications
- Maps and location-based search
- Donor–NGO chat
- Pickup and delivery integration
- Ratings and reviews
- Emergency campaigns
- Recurring donations
- Volunteer registration
- AI recommendations
- Fraud detection
- QR confirmation
- Multiple languages
- Mobile application
- Analytics dashboard
- Social sharing
- Tax-certificate support

## Daanova Trust Score — Later Phase

The score must be calculated from platform activity, not manually entered.

Proposed factors:

| Factor | Proposed weight |
|---|---:|
| Verification status | 20% |
| Impact-report completion | 25% |
| Successful donation completion | 20% |
| Requirement fulfilment | 15% |
| Receipt confirmations | 10% |
| Response time | 5% |
| Account history and campaigns | 5% |

New NGOs should display `Newly Verified — Not enough activity` rather than receiving an unfair low score.

