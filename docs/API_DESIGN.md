# PhysioCare — API Design

**Base URL:** `/api/v1`  
**Protocol:** HTTPS / JSON  
**Authentication:** JWT Bearer Token (`Authorization: Bearer <accessToken>`)

This document defines the planned REST API endpoints, role permissions, and payload conventions for **PhysioCare** (`apps/api`).

---

## 1. Standard Conventions

### 1.1 Success Response Envelope
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

### 1.2 Error Response Envelope
```json
{
  "success": false,
  "message": "Human-readable error description",
  "errors": []
}
```
*(The optional `errors` array is included for field-level validation errors.)*

### 1.3 Common HTTP Status Codes
- `200 OK` — Request succeeded
- `201 Created` — Resource created
- `400 Bad Request` — Validation or malformed input error
- `401 Unauthorized` — Missing, expired, or invalid JWT
- `403 Forbidden` — Authenticated user lacks required role or resource ownership
- `404 Not Found` — Resource does not exist
- `409 Conflict` — Duplicate email/review or overlapping booking slot
- `429 Too Many Requests` — Rate limit exceeded
- `500 Internal Server Error` — Unexpected server error

---

## 2. Role-Based Access Control (RBAC) Legend

- **Public:** No authentication required
- **Patient:** Authenticated user with `role: "patient"`
- **Therapist:** Authenticated user with `role: "therapist"`
- **Admin:** Authenticated user with `role: "admin"`
- **Authenticated:** Any valid logged-in role (`patient`, `therapist`, or `admin`)

---

## 3. Planned Endpoints by Domain

### 3.1 Health Check *(Implemented — Phase 2)*
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | API and database readiness probe |

---

### 3.2 Authentication (`/api/v1/auth`) *(Implemented — Phase 2)*
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a new `patient` or `therapist` account (hashes password with `bcrypt`, initializes role profile; `admin` registration is disabled publicly) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate with email + password and issue JWT token |
| `POST` | `/api/v1/auth/logout` | Authenticated | Logout acknowledgement endpoint |
| `GET` | `/api/v1/auth/me` | Authenticated | Return current authenticated user identity and role summary |
| `POST` | `/api/v1/auth/refresh` | Planned (Phase 3+) | Optional refresh token rotation endpoint |

---

### 3.3 Patient Profiles (`/api/v1/patients`)
| Method | Endpoint | Access | Status | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/patients/me` | Patient | Implemented (Phase 2) | Get own patient profile, contact, address, and medical history |
| `PUT` | `/api/v1/patients/me` | Patient | Implemented (Phase 2) | Update demographic details, address, emergency contact, and medical history |
| `POST` | `/api/v1/patients/me/addresses` | Patient | Planned (Phase 3+) | Add an additional saved home-visit address |
| `PATCH` | `/api/v1/patients/me/addresses/:addressId` | Patient | Planned (Phase 3+) | Update a saved home-visit address |
| `DELETE` | `/api/v1/patients/me/addresses/:addressId` | Patient | Planned (Phase 3+) | Remove a saved home-visit address |

---

### 3.4 Physiotherapist Discovery & Profiles (`/api/v1/therapists`)
| Method | Endpoint | Access | Status | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/therapists` | Public | Implemented (Phase 5) | Search and filter **verified** physiotherapists (`search`, `city`, `specialization`, `page`, `limit`) |
| `GET` | `/api/v1/therapists/:therapistId` | Public | Implemented (Phase 5) | Get public profile summary of a verified physiotherapist (`404` if unverified; excludes license number & private contact info) |
| `GET` | `/api/v1/therapists/me` | Therapist | Implemented (Phase 2) | Get own full physiotherapist profile including `verificationStatus` and `verificationHistory` |
| `PUT` | `/api/v1/therapists/me` | Therapist | Implemented (Phase 2) | Update qualification, specialization, experience, license number, clinic address, fee, and description (cannot modify verification status) |
| `GET` | `/api/v1/therapists/me/services` | Therapist | Implemented (Phase 5) | List all own services (active & deactivated) regardless of verification status |
| `GET` | `/api/v1/therapists/me/availability` | Therapist | Implemented (Phase 5) | List own saved weekly availability schedules regardless of verification status |

---

### 3.5 Services & Pricing (`/api/v1/services`) *(Implemented — Phase 3)*
| Method | Endpoint | Access | Status | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/services` | Therapist (Verified) | Implemented (Phase 3) | Create a new physiotherapy service offering |
| `GET` | `/api/v1/services` | Public | Implemented (Phase 3) | Browse active services offered by verified physiotherapists (`category`, `therapistId`, `city`, `minPrice`, `maxPrice`, `page`, `limit`) |
| `GET` | `/api/v1/services/:id` | Public (or Owner/Admin) | Implemented (Phase 3) | Get service details (active services of verified therapists publicly) |
| `GET` | `/api/v1/therapists/:therapistId/services` | Public | Implemented (Phase 3) | List active services offered by a verified physiotherapist |
| `PUT` | `/api/v1/services/:id` | Therapist (Owner) | Implemented (Phase 3) | Update own service details, pricing, or active flag |
| `DELETE` | `/api/v1/services/:id` | Therapist (Owner) | Implemented (Phase 3) | Soft-deactivate own service (`isActive: false`) to preserve booking history |

---

### 3.6 Availability Calendar & Blocked Periods *(Implemented — Phase 3)*
| Method | Endpoint | Access | Status | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/therapists/me/availability` | Therapist | Implemented (Phase 3) | Create a weekly recurring availability window with explicit IANA `timezone` and `bufferMinutes` (rejects overlapping windows with `409`) |
| `GET` | `/api/v1/therapists/:therapistId/availability` | Public | Implemented (Phase 3) | Get non-private active weekly availability windows for a verified therapist |
| `PUT` | `/api/v1/therapists/me/availability/:id` | Therapist (Owner) | Implemented (Phase 3) | Update an availability window |
| `DELETE` | `/api/v1/therapists/me/availability/:id` | Therapist (Owner) | Implemented (Phase 3) | Delete an availability window |
| `POST` | `/api/v1/therapists/me/blocked-dates` | Therapist | Implemented (Phase 3) | Block an unavailable date/time period (`startDateTime` to `endDateTime`) |
| `GET` | `/api/v1/therapists/me/blocked-dates` | Therapist | Implemented (Phase 3) | List own blocked periods |
| `DELETE` | `/api/v1/therapists/me/blocked-dates/:id` | Therapist (Owner) | Implemented (Phase 3) | Remove a blocked period |
| `GET` | `/api/v1/therapists/:therapistId/available-slots` | Public | Implemented (Phase 3) | Compute open appointment slots for `?date=YYYY-MM-DD&serviceId=...&timezone=...` applying service duration, buffer time, blocked periods, active bookings, and past-slot exclusion |

---

### 3.7 Home-Visit Bookings (`/api/v1/bookings`) *(Implemented — Phase 3)*
| Method | Endpoint | Access | Status | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/bookings` | Patient | Implemented (Phase 3) | Request a booking with a verified therapist inside an available, unblocked slot; uses a MongoDB transaction + therapist write-lock to prevent double booking (`409` on conflict) |
| `GET` | `/api/v1/bookings/my` | Patient / Therapist | Implemented (Phase 3) | List bookings belonging to the logged-in patient or therapist (`status`, `upcoming`, `page`, `limit`) |
| `GET` | `/api/v1/bookings/:id` | Patient / Therapist / Admin | Implemented (Phase 3) | Get full booking details (strictly scoped to booking patient, assigned therapist, or admin) |
| `PATCH` | `/api/v1/bookings/:id/confirm` | Therapist (Assigned) | Implemented (Phase 3) | Confirm a `requested` booking (`requested` -> `confirmed`) |
| `PATCH` | `/api/v1/bookings/:id/status` | Therapist (Assigned) | Implemented (Phase 3) | Transition assigned booking status (`confirmed`, `en_route`, `in_progress`, `completed`) with state-machine validation |
| `PATCH` | `/api/v1/bookings/:id/cancel` | Patient / Therapist / Admin | Implemented (Phase 3) | Cancel an eligible booking (`requested` or `confirmed`; `en_route` restricted to Admin override with required reason and audit log) |

**Allowed Booking State Transitions:**
- `requested` -> `confirmed` (Therapist) or `cancelled` (Patient / Therapist / Admin)
- `confirmed` -> `en_route` (Therapist) or `cancelled` (Patient / Therapist / Admin)
- `en_route` -> `in_progress` (Therapist) or `cancelled` (Admin exceptional override with reason & `AdminAuditLog`)
- `in_progress` -> `completed` (Therapist)
- `completed` and `cancelled` are terminal states.

---

### 3.8 Reviews & Ratings (`/api/v1/reviews`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/therapists/:therapistId/reviews` | Public | Paginated list of visible reviews for a verified physiotherapist |
| `POST` | `/api/v1/bookings/:bookingId/reviews` | Patient | Submit rating (`1`–`5`) and comment for own `completed` booking (1:1 per booking) |

---

### 3.9 Notifications (`/api/v1/notifications`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/notifications` | Authenticated | List notifications for the current user (`unreadOnly`, `page`, `limit`) |
| `PATCH` | `/api/v1/notifications/:notificationId/read` | Authenticated | Mark a single notification as read |
| `PATCH` | `/api/v1/notifications/read-all` | Authenticated | Mark all notifications for the current user as read |

---

### 3.10 Admin Governance (`/api/v1/admin`)
| Method | Endpoint | Access | Status | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/therapists` | Admin | Implemented (Phase 2) | List therapist profiles with optional `?status=`, `page`, and `limit` filters |
| `GET` | `/api/v1/admin/therapists/:id` | Admin | Implemented (Phase 2) | Inspect full therapist profile and verification history |
| `PATCH` | `/api/v1/admin/therapists/:id/verification` | Admin | Implemented (Phase 2) | Update `verificationStatus` (`under_review`, `verified`, `rejected`) with notes; records timestamped history and `admin_audit_logs` |
| `GET` | `/api/v1/admin/overview` | Admin | Implemented (Phase 5) | Live dashboard summary counts (`users`, `verifications`, `bookings`, `services`) |
| `GET` | `/api/v1/admin/bookings` | Admin | Implemented (Phase 3) | Monitor platform bookings with status and therapist filters |
| `PATCH` | `/api/v1/admin/users/:userId/status` | Admin | Planned (Phase 3+) | Activate or suspend a user account (`isActive`); writes to `admin_audit_logs` |
| `GET` | `/api/v1/admin/audit-logs` | Admin | Planned (Phase 3+) | View chronological `admin_audit_logs` |
