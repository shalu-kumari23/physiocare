# PhysioCare — Database Design

**Database:** MongoDB Atlas  
**ODM:** Mongoose (`apps/api`)

This document defines the planned MongoDB collections, relationships, indexing strategy, and data-protection rules for **PhysioCare**.

---

## 1. Entity-Relationship Overview

```text
users (1) ──────< (0..1) patient_profiles
  │                         │
  │ (1)                     │ (1)
  ▼                         ▼
(0..1) therapist_profiles ──< bookings >── services
  │        │                    │
  │        │                    │ (1)
  │        ▼                    ▼
  │   therapist_availability   reviews (0..1 per booking)
  │
  ├──< notifications (target userId)
  └──< admin_audit_logs (actor adminId, target therapistProfileId / entityId)
```

---

## 2. Planned Collections & Schemas

### 2.1 `users`
Core authentication and role identity shared across Patients, Physiotherapists, and Admins.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `fullName` | `String` | Required, trimmed |
| `email` | `String` | Required, unique, lowercase |
| `phone` | `String` | Optional/unique sparse index for contact & visit coordination |
| `passwordHash` | `String` | Required (`bcrypt` hash; never selected in default queries) |
| `role` | `String` | Enum: `"patient"`, `"therapist"`, `"admin"` |
| `isEmailVerified` | `Boolean` | Default `false` |
| `isActive` | `Boolean` | Default `true` (supports soft suspension by Admin) |
| `refreshTokenHash` | `String` | Optional hashed refresh token for rotation/revocation |
| `lastLoginAt` | `Date` | Updated on successful login |
| `createdAt` / `updatedAt` | `Date` | Managed by Mongoose `timestamps: true` |

**Indexes:** `{ email: 1 }` (unique), `{ phone: 1 }` (unique, sparse), `{ role: 1, isActive: 1 }`.

---

### 2.2 `patient_profiles`
Stores patient-specific demographics, saved home-visit addresses, and restricted care information.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `userId` | `ObjectId` | Ref `users`, required, unique (1:1 with Patient user) |
| `dateOfBirth` | `Date` | Optional |
| `gender` | `String` | Optional enum: `"female"`, `"male"`, `"non_binary"`, `"prefer_not_to_say"` |
| `addresses` | `[Subdocument]` | `{ label, street, area, city, state, postalCode, landmark, geo: { type: "Point", coordinates: [lng, lat] }, isDefault }` |
| `emergencyContact` | `Object` | `{ name, relationship, phone }` |
| `careProfile` | `Object` | Restricted clinical/care context: `{ primaryConcern, mobilityNotes, medicalHistorySummary, allergies }` |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes:** `{ userId: 1 }` (unique), `{ "addresses.geo": "2dsphere" }`.

> **Privacy Rule:** `careProfile` and home `addresses` must never be exposed publicly; physiotherapists may view only the visit address and relevant care notes for bookings assigned to them.

---

### 2.3 `therapist_profiles`
Stores physiotherapist professional credentials, service coverage, verification state, and rating summaries.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `userId` | `ObjectId` | Ref `users`, required, unique (1:1 with Physiotherapist user) |
| `headline` | `String` | Short professional title |
| `bio` | `String` | Clinical background & treatment approach |
| `specializations` | `[String]` | e.g., Orthopedics, Sports Rehab, Neurological, Post-Surgical, Geriatric |
| `qualifications` | `[Subdocument]` | `{ degree, institution, yearCompleted }` |
| `licenseNumber` | `String` | Professional registration/license identifier |
| `licenseIssuingBody` | `String` | Regulatory council/board name |
| `credentialDocuments` | `[Subdocument]` | `{ docType, fileKeyOrUrl, uploadedAt }` (restricted to Therapist & Admin) |
| `yearsOfExperience` | `Number` | Non-negative integer |
| `languages` | `[String]` | Spoken languages |
| `serviceAreas` | `[String]` | Cities/neighborhoods covered for home visits |
| `baseLocation` | `GeoJSON Point` | `{ type: "Point", coordinates: [lng, lat] }` |
| `maxTravelRadiusKm` | `Number` | Maximum home-visit travel radius |
| `verificationStatus` | `String` | Enum: `"pending"`, `"under_review"`, `"verified"`, `"rejected"` (default `"pending"`) |
| `verificationNotes` | `String` | Admin review feedback (especially on rejection) |
| `verifiedAt` | `Date` | Timestamp when approved |
| `verifiedBy` | `ObjectId` | Ref `users` (Admin) |
| `isAcceptingBookings` | `Boolean` | Default `true` (effective only when `verificationStatus === "verified"`) |
| `averageRating` | `Number` | Cached aggregate (`0`–`5`, default `0`) |
| `reviewCount` | `Number` | Cached total reviews (default `0`) |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes:** `{ userId: 1 }` (unique), `{ verificationStatus: 1, isAcceptingBookings: 1 }`, `{ specializations: 1 }`, `{ serviceAreas: 1 }`, `{ baseLocation: "2dsphere" }`, `{ averageRating: -1 }`.

---

### 2.4 `services`
Defines physiotherapy services and pricing offered by verified therapists (optionally linked to Admin-managed standard categories).

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `therapistProfileId` | `ObjectId` | Ref `therapist_profiles`, required (or `null` for platform-level catalog templates) |
| `category` | `String` | Required (e.g., Orthopedic, Post-Operative, Neuro Rehab, Pain Management) |
| `title` | `String` | Required |
| `description` | `String` | Session scope and expectations |
| `durationMinutes` | `Number` | Required (e.g., 45, 60, 90) |
| `priceAmount` | `Number` | Non-negative displayed session fee |
| `currency` | `String` | ISO code (e.g., `"INR"`, `"USD"`) |
| `isActive` | `Boolean` | Default `true` |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes:** `{ therapistProfileId: 1, isActive: 1 }`, `{ category: 1, priceAmount: 1 }`.

---

### 2.5 `therapist_availability`
Manages a physiotherapist's recurring weekly availability and date-specific exceptions/blocks.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `therapistProfileId` | `ObjectId` | Ref `therapist_profiles`, required |
| `ruleType` | `String` | Enum: `"weekly_recurring"`, `"date_override"` |
| `dayOfWeek` | `Number` | `0` (Sunday)–`6` (Saturday); required when `ruleType === "weekly_recurring"` |
| `specificDate` | `String` | `YYYY-MM-DD` (in therapist local timezone); required when `ruleType === "date_override"` |
| `isAvailable` | `Boolean` | `true` for open windows, `false` to block an entire date or window |
| `slots` | `[Subdocument]` | `{ startTime: "HH:mm", endTime: "HH:mm" }` |
| `timezone` | `String` | IANA timezone (e.g., `"Asia/Kolkata"`) |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes:** `{ therapistProfileId: 1, ruleType: 1, dayOfWeek: 1 }`, `{ therapistProfileId: 1, specificDate: 1 }`.

---

### 2.6 `bookings`
Tracks home-visit physiotherapy appointments from request through completion or cancellation.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `bookingCode` | `String` | Human-readable unique reference (e.g., `PC-YYYYMMDD-XXXX`) |
| `patientUserId` | `ObjectId` | Ref `users`, required |
| `therapistProfileId` | `ObjectId` | Ref `therapist_profiles`, required |
| `serviceId` | `ObjectId` | Ref `services`, required |
| `serviceSnapshot` | `Object` | `{ title, category, durationMinutes, priceAmount, currency }` captured at booking time |
| `scheduledStart` | `Date` | Required (UTC timestamp) |
| `scheduledEnd` | `Date` | Required (UTC timestamp) |
| `visitAddress` | `Object` | `{ street, area, city, state, postalCode, landmark, coordinates }` |
| `patientNotes` | `String` | Symptoms/instructions shared by patient for this visit |
| `status` | `String` | Enum: `"requested"`, `"confirmed"`, `"en_route"`, `"in_progress"`, `"completed"`, `"cancelled"` |
| `statusHistory` | `[Subdocument]` | `{ status, changedByUserId, note, changedAt }` |
| `cancellation` | `Object` | `{ cancelledByRole, reason, cancelledAt }` |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes:**
- `{ bookingCode: 1 }` (unique)
- `{ patientUserId: 1, scheduledStart: -1 }`
- `{ therapistProfileId: 1, scheduledStart: 1, status: 1 }` (powers slot conflict checks & therapist schedule queries)

---

### 2.7 `reviews`
Verified post-visit feedback left by patients for completed bookings.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `bookingId` | `ObjectId` | Ref `bookings`, required, unique (enforces 1 review per booking) |
| `patientUserId` | `ObjectId` | Ref `users`, required |
| `therapistProfileId` | `ObjectId` | Ref `therapist_profiles`, required |
| `rating` | `Number` | Integer `1` to `5`, required |
| `comment` | `String` | Optional trimmed review text |
| `isVisible` | `Boolean` | Default `true` (allows Admin moderation if needed) |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes:** `{ bookingId: 1 }` (unique), `{ therapistProfileId: 1, isVisible: 1, createdAt: -1 }`.

---

### 2.8 `notifications`
In-app notification feed for booking lifecycle events, verification decisions, and reminders.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `recipientUserId` | `ObjectId` | Ref `users`, required |
| `type` | `String` | e.g., `"booking_requested"`, `"booking_confirmed"`, `"booking_status_updated"`, `"booking_cancelled"`, `"therapist_verified"`, `"therapist_rejected"`, `"review_received"` |
| `title` | `String` | Required |
| `message` | `String` | Required |
| `relatedEntityType` | `String` | Enum: `"booking"`, `"therapist_profile"`, `"review"`, `"system"` |
| `relatedEntityId` | `ObjectId` | Optional reference ID |
| `isRead` | `Boolean` | Default `false` |
| `readAt` | `Date` | Optional timestamp |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes:** `{ recipientUserId: 1, isRead: 1, createdAt: -1 }`.

---

### 2.9 `admin_audit_logs`
Immutable audit trail of sensitive administrative actions (such as therapist credential verification or account suspension).

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `adminUserId` | `ObjectId` | Ref `users`, required |
| `action` | `String` | e.g., `"THERAPIST_VERIFIED"`, `"THERAPIST_REJECTED"`, `"USER_SUSPENDED"`, `"REVIEW_HIDDEN"` |
| `targetEntityType` | `String` | e.g., `"therapist_profile"`, `"user"`, `"review"` |
| `targetEntityId` | `ObjectId` | Required |
| `details` | `Object` | Before/after state or decision notes |
| `createdAt` | `Date` | Timestamp |

**Indexes:** `{ targetEntityType: 1, targetEntityId: 1, createdAt: -1 }`, `{ adminUserId: 1, createdAt: -1 }`.

---

## 3. Data Integrity & Security Guidelines

1. **Snapshot Pricing on Bookings:** `bookings.serviceSnapshot` freezes the service title, duration, and price at booking time so later therapist edits do not mutate historical appointments.
2. **Preventing Double-Booking:** Before inserting a booking, `apps/api` validates availability rules and checks for overlapping `bookings` in active states (`requested`, `confirmed`, `en_route`, `in_progress`) inside a MongoDB transaction or atomic check.
3. **Sensitive Field Projection:** `users.passwordHash`, `users.refreshTokenHash`, `therapist_profiles.credentialDocuments`, and `patient_profiles.careProfile` are excluded by default from public queries and strictly gated by role and ownership.
4. **No Real Patient Data in Early Development:** Seed or test scripts created in later phases must use clearly synthetic placeholders only—never real patient or clinician records.
