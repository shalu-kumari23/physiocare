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

### 2.2 `patient_profiles` *(Implemented — Phase 2)*
Stores patient-specific demographics, address details, emergency contact, and restricted medical history.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `user` | `ObjectId` | Ref `User` (`users`), required, unique (1:1 with Patient user) |
| `dateOfBirth` | `Date` | Optional |
| `gender` | `String` | Optional enum: `"female"`, `"male"`, `"non_binary"`, `"prefer_not_to_say"` |
| `address` | `String` | Street / home-visit address line (optional, trimmed) |
| `city` | `String` | Optional, trimmed |
| `state` | `String` | Optional, trimmed |
| `emergencyContact` | `Object` | `{ name, relationship, phone }` (optional) |
| `medicalHistory` | `String` | Restricted care/medical notes (optional, max 2000 chars) |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes:** `{ user: 1 }` (unique).

> **Privacy Rule:** `medicalHistory` and home `address` must never be exposed publicly; patients access only their own record, and in future phases physiotherapists may view only visit details relevant to assigned bookings.

---

### 2.3 `therapist_profiles` *(Implemented — Phase 2)*
Stores physiotherapist professional credentials, clinic location, fee, verification state, and verification history.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `user` | `ObjectId` | Ref `User` (`users`), required, unique (1:1 with Physiotherapist user) |
| `qualification` | `String` | Professional qualification (e.g., BPT, MPT) |
| `specialization` | `String` | Primary clinical specialization |
| `yearsOfExperience` | `Number` | Non-negative integer (default `0`) |
| `licenseNumber` | `String` | Professional registration/license identifier (restricted from public exposure) |
| `clinicAddress` | `String` | Clinic street address |
| `city` | `String` | City covered |
| `state` | `String` | State/region |
| `consultationFee` | `Number` | Non-negative base consultation fee |
| `description` | `String` | Profile bio / clinical approach |
| `verificationStatus` | `String` | Enum: `"pending"`, `"under_review"`, `"verified"`, `"rejected"` (default `"pending"`) |
| `verificationNotes` | `String` | Admin review feedback (required on rejection) |
| `verifiedAt` | `Date` | Timestamp when approved (`null` otherwise) |
| `verifiedBy` | `ObjectId` | Ref `User` (Admin) |
| `verificationHistory` | `[Subdocument]` | `[{ status, notes, changedBy, changedAt }]` |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes:** `{ user: 1 }` (unique), `{ verificationStatus: 1, city: 1 }`, `{ specialization: 1 }`.

---

### 2.4 `services` *(Implemented — Phase 3)*
Defines physiotherapy services and pricing published by **verified** physiotherapists.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `therapist` | `ObjectId` | Ref `TherapistProfile` (`therapist_profiles`), required |
| `name` | `String` | Required, trimmed (`2`–`120` chars) |
| `description` | `String` | Session scope and expectations (max `1500` chars) |
| `category` | `String` | Required (e.g., Orthopedic, Post-Surgical, Sports, Neuro Rehab) |
| `durationMinutes` | `Number` | Required (`15`–`240` minutes) |
| `price` | `Number` | Required, non-negative (`0`–`100000`) |
| `currency` | `String` | 3-letter uppercase ISO code (default `"INR"`) |
| `isActive` | `Boolean` | Default `true` (soft-deactivated on `DELETE` to preserve booking history) |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes:** `{ therapist: 1, isActive: 1 }`, `{ category: 1, isActive: 1, price: 1 }`.

---

### 2.5 `therapist_availabilities` *(Implemented — Phase 3)*
Manages recurring weekly availability windows per physiotherapist with explicit IANA timezone and buffer support. Multiple non-overlapping windows per day are supported.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `therapist` | `ObjectId` | Ref `TherapistProfile` (`therapist_profiles`), required |
| `dayOfWeek` | `Number` | Required, `0` (Sunday)–`6` (Saturday) |
| `startTime` | `String` | Required, `"HH:mm"` 24-hour format |
| `endTime` | `String` | Required, `"HH:mm"` 24-hour format (must be strictly after `startTime`) |
| `slotDurationMinutes` | `Number` | Default `60` (`15`–`240`) |
| `bufferMinutes` | `Number` | Default `15` (`0`–`120`) applied between consecutive appointments |
| `timezone` | `String` | Valid IANA timezone (default `"UTC"`) |
| `isActive` | `Boolean` | Default `true` |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes:** `{ therapist: 1, dayOfWeek: 1, isActive: 1 }`.

---

### 2.5.1 `therapist_blocked_dates` *(Implemented — Phase 3)*
Stores therapist-defined unavailable date/time ranges (vacations, clinic commitments, personal blocks).

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `therapist` | `ObjectId` | Ref `TherapistProfile` (`therapist_profiles`), required |
| `startDateTime` | `Date` | Required (UTC timestamp) |
| `endDateTime` | `Date` | Required (UTC timestamp, strictly after `startDateTime`) |
| `reason` | `String` | Optional, trimmed (max `300` chars) |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes:** `{ therapist: 1, startDateTime: 1, endDateTime: 1 }`.

---

### 2.6 `bookings` *(Implemented — Phase 3)*
Tracks home-visit physiotherapy appointments from request through completion or cancellation, with frozen service snapshots and atomic double-booking protection.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `patient` | `ObjectId` | Ref `User` (`users`), required |
| `therapist` | `ObjectId` | Ref `TherapistProfile` (`therapist_profiles`), required |
| `service` | `ObjectId` | Ref `Service` (`services`), required |
| `serviceSnapshot` | `Object` | `{ name, description, category, durationMinutes, price, currency }` captured at booking creation |
| `appointmentStart` | `Date` | Required (UTC timestamp) |
| `appointmentEnd` | `Date` | Required (UTC timestamp) |
| `bufferMinutes` | `Number` | Captured from matching availability rule (`default: 0`) |
| `timezone` | `String` | IANA timezone used for the booking |
| `status` | `String` | Enum: `"requested"`, `"confirmed"`, `"en_route"`, `"in_progress"`, `"completed"`, `"cancelled"` |
| `patientNotes` | `String` | Optional symptoms/instructions (max `1000` chars) |
| `cancellationReason` | `String` | Optional cancellation reason (max `500` chars) |
| `cancelledBy` | `ObjectId` | Ref `User` (`users`), default `null` |
| `confirmedAt` / `enRouteAt` / `startedAt` / `completedAt` / `cancelledAt` | `Date` | Lifecycle transition timestamps |
| `statusHistory` | `[Subdocument]` | `{ status, changedBy, note, changedAt }` |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes:**
- `{ patient: 1, appointmentStart: -1 }`
- `{ therapist: 1, appointmentStart: 1, appointmentEnd: 1, status: 1 }` (powers conflict detection & therapist schedule queries)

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

### 2.9 `admin_audit_logs` *(Implemented — Phase 2)*
Immutable audit trail of sensitive administrative actions (such as therapist credential verification or account suspension).

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `adminUser` | `ObjectId` | Ref `User` (`users`), required |
| `action` | `String` | e.g., `"THERAPIST_VERIFICATION_VERIFIED"`, `"THERAPIST_VERIFICATION_REJECTED"` |
| `targetEntityType` | `String` | e.g., `"therapist_profile"`, `"user"`, `"review"` |
| `targetEntityId` | `ObjectId` | Required |
| `details` | `Object` | Before/after state or decision notes |
| `createdAt` | `Date` | Timestamp |

**Indexes:** `{ targetEntityType: 1, targetEntityId: 1, createdAt: -1 }`, `{ adminUser: 1, createdAt: -1 }`.

---

## 3. Data Integrity & Security Guidelines

1. **Snapshot Pricing on Bookings:** `bookings.serviceSnapshot` freezes the service name, description, category, duration, price, and currency at booking time so later therapist edits or deactivations do not mutate historical appointments.
2. **Preventing Double-Booking:** Inside a MongoDB transaction (`session.withTransaction`), `apps/api` acquires a write lock on the `TherapistProfile` (`$inc: { bookingSequence: 1 }`) to serialize concurrent requests for the same therapist, validates availability and blocked dates, and checks for overlapping `bookings` (including buffer time) in active states (`requested`, `confirmed`, `en_route`, `in_progress`). Cancelled bookings remain stored for auditability without blocking future reservations.
3. **Sensitive Field Projection:** `users.passwordHash`, `therapist_profiles.licenseNumber` (excluded from public service/slot listings), `therapist_profiles.bookingSequence`, and `patient_profiles.medicalHistory` are excluded from public queries and strictly gated by role and ownership.
4. **No Real Patient Data in Early Development:** Seed or test scripts must use synthetic placeholders only—never real patient or clinician records.
