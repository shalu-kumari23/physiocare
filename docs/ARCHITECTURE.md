# PhysioCare — System Architecture

## 1. Overview

**PhysioCare** is a multi-client healthcare service marketplace designed around a single, modular REST API (`apps/api`) backed by MongoDB Atlas. Separating client applications (`apps/web`, `apps/patient-mobile`, `apps/therapist-mobile`) from the core backend enables consistent business logic, centralized security enforcement, and seamless expansion from web to mobile.

---

## 2. High-Level Architecture

```text
+--------------------------+   +--------------------------+   +----------------------------+
|     Web Application      |   |    Patient Mobile App    |   |   Therapist Mobile App     |
|        (apps/web)        |   |  (apps/patient-mobile)   |   |  (apps/therapist-mobile)   |
|  React + Vite + Tailwind |   |   React Native + Expo    |   |    React Native + Expo     |
+------------+-------------+   +------------+-------------+   +-------------+--------------+
             |                              |                               |
             +------------------------------+-------------------------------+
                                            | HTTPS / JSON (/api/v1)
                                            v
                         +-------------------------------------+
                         |         PhysioCare API              |
                         |            (apps/api)               |
                         |  Node.js + Express.js + Mongoose    |
                         |  - Auth & RBAC Middleware           |
                         |  - Request Validation               |
                         |  - Domain Services & Controllers    |
                         +------------------+------------------+
                                            | TLS / Mongoose ODM
                                            v
                         +-------------------------------------+
                         |           MongoDB Atlas             |
                         |  users, patient_profiles,           |
                         |  therapist_profiles, services,      |
                         |  therapist_availability, bookings,  |
                         |  reviews, notifications,            |
                         |  admin_audit_logs                   |
                         +-------------------------------------+
```

---

## 3. Monorepo Boundaries & Responsibilities

| Workspace | Technology | Primary Consumers | Responsibility |
| :--- | :--- | :--- | :--- |
| `apps/web` | React.js, Vite, Tailwind CSS | Patients, Physiotherapists, Admins | Public therapist discovery, booking UI, Patient/Therapist/Admin dashboards. |
| `apps/api` | Node.js, Express.js, Mongoose | All PhysioCare clients | Authentication, RBAC, therapist verification workflow, availability calculation, booking lifecycle, notifications, and database access. |
| `apps/patient-mobile` | React Native, Expo SDK 58 (TypeScript), SecureStore | Patients | Patient mobile auth, location & address presets, service/therapist discovery, conflict-safe slot booking, appointments, and private care overview. |
| `apps/therapist-mobile` | React Native, Expo SDK 58 (TypeScript), SecureStore | Physiotherapists | Clinician onboarding & verification status tracking, weekly schedule & blocked dates, service publishing, booking confirmation, and home-visit lifecycle controls. |
| `docs/` | Markdown | Engineering & Product | Authoritative architecture, roadmap, database schema, and API specifications. |

---

## 4. Core Domain Workflows

### 4.1 Physiotherapist Onboarding & Admin Verification
1. A user registers with role `therapist`, creating a `users` record and a `therapist_profiles` record with `verificationStatus: "pending"`.
2. The physiotherapist submits education, clinical license references, specializations, service areas, and service pricing.
3. Only therapists with `verificationStatus: "verified"` appear in public patient search results and can receive home-visit bookings.
4. An `admin` reviews the submission (moving status to `under_review`, then `verified` or `rejected` with optional notes), generating an immutable entry in `admin_audit_logs` and a notification to the therapist.

### 4.2 Availability & Home-Visit Booking Flow
1. Verified physiotherapists publish services in `services` and define weekly recurring availability windows (`therapist_availabilities` with explicit IANA `timezone` and `bufferMinutes`) plus unavailable date/time ranges (`therapist_blocked_dates`).
2. When a patient queries `/api/v1/therapists/:therapistId/available-slots`, `apps/api` evaluates the therapist's rules in their local timezone, converts windows to UTC, applies service duration and buffer time, excludes past slots, blocked periods, and active bookings (`requested`, `confirmed`, `en_route`, `in_progress`), and formats the resulting slots in the requested timezone.
3. Booking creation executes inside a MongoDB transaction (`session.withTransaction`) while acquiring a write lock on the `TherapistProfile` (`$inc: { bookingSequence: 1 }`) so simultaneous concurrent requests serialize cleanly and return `409 Conflict` if a slot overlaps an active booking.
4. Booking lifecycle states progress cleanly:
   `requested` -> `confirmed` -> `en_route` -> `in_progress` -> `completed` (or `cancelled` with reason, actor metadata, and `AdminAuditLog` entry for admin overrides). Cancelled bookings no longer reserve slots.

### 4.3 Post-Visit Reviews
1. Reviews may only be submitted by the booking's `patient` once the booking reaches `completed`.
2. Each booking supports at most one review, preventing duplicate rating inflation.
3. Creating a review updates the therapist's cached `averageRating` and `reviewCount` on `therapist_profiles`.

---

## 5. Security & Patient Information Protection

**PhysioCare** handles sensitive personal and health-related information and enforces defense-in-depth from Phase 1 design:

1. **Authentication & Credential Hygiene**
   - Passwords are salted and hashed with `bcrypt` before persistence; plaintext passwords are never logged or returned.
   - Stateless JWT access tokens (short-lived) paired with refresh token rotation/revocation strategy.
2. **Role-Based & Resource-Level Authorization**
   - Route-level RBAC guards restrict endpoints to `patient`, `therapist`, or `admin`.
   - Ownership checks ensure patients only access their own `patient_profiles` and `bookings`, and therapists only view care notes or visit addresses for patients with an active/assigned booking.
3. **Data Minimization & Separation**
   - Public discovery endpoints return only non-sensitive therapist professional details (never personal contact details or private patient info).
   - Patient health/care notes (`medicalHistorySummary`, `mobilityNotes`, `allergies`) are stored separately in `patient_profiles` and excluded from public or unauthenticated responses.
4. **Transport, Validation & Auditability**
   - Strict schema validation on all incoming payloads, rate limiting on auth endpoints, CORS allowlisting, and security headers.
   - Administrative verification decisions and status overrides are recorded in `admin_audit_logs`.
5. **Secrets Management**
   - Database URIs, JWT signing secrets, and third-party keys live exclusively in `.env` files (excluded via `.gitignore`) and deployment secret managers.

---

## 6. Cross-Document References

- [Project Plan](./PROJECT_PLAN.md)
- [Database Design](./DATABASE_DESIGN.md)
- [API Design](./API_DESIGN.md)
