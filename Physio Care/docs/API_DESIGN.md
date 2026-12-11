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
  "message": "Optional human-readable summary",
  "data": {},
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 0
  }
}
```
*(The `meta` object is included on paginated list responses.)*

### 1.2 Error Response Envelope
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable error description",
    "details": []
  }
}
```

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

### 3.1 Health Check
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | API and database readiness probe |

---

### 3.2 Authentication (`/api/v1/auth`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a new `patient` or `therapist` account (hashes password with `bcrypt`, initializes role profile; `admin` registration is disabled publicly) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate with email + password and issue JWT access & refresh tokens |
| `POST` | `/api/v1/auth/refresh` | Public (Refresh Token) | Rotate refresh token and issue a new access token |
| `POST` | `/api/v1/auth/logout` | Authenticated | Revoke current refresh token |
| `GET` | `/api/v1/auth/me` | Authenticated | Return current authenticated user identity and role summary |

---

### 3.3 Patient Profiles (`/api/v1/patients`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/patients/me` | Patient | Get own patient profile, saved addresses, and care profile |
| `PATCH` | `/api/v1/patients/me` | Patient | Update demographic details, emergency contact, and restricted `careProfile` notes |
| `POST` | `/api/v1/patients/me/addresses` | Patient | Add a new home-visit address |
| `PATCH` | `/api/v1/patients/me/addresses/:addressId` | Patient | Update a saved home-visit address |
| `DELETE` | `/api/v1/patients/me/addresses/:addressId` | Patient | Remove a saved home-visit address |

---

### 3.4 Physiotherapist Discovery & Profiles (`/api/v1/therapists`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/therapists` | Public | Search and filter **verified** physiotherapists (`specialization`, `city`/`area`, `minRating`, `maxPrice`, `date`, `page`, `limit`, `sort`) |
| `GET` | `/api/v1/therapists/:therapistId` | Public | Get public profile, qualifications summary, services, ratings, and review summary of a verified physiotherapist |
| `GET` | `/api/v1/therapists/me/profile` | Therapist | Get own full physiotherapist profile including `verificationStatus`, `verificationNotes`, and credential references |
| `PATCH` | `/api/v1/therapists/me/profile` | Therapist | Update bio, specializations, qualifications, license details, service areas, and `isAcceptingBookings` |
| `POST` | `/api/v1/therapists/me/credentials` | Therapist | Submit/update credential document references for Admin verification |

---

### 3.5 Services & Pricing (`/api/v1/services`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/services/categories` | Public | List standardized physiotherapy service categories |
| `GET` | `/api/v1/therapists/:therapistId/services` | Public | List active services & pricing offered by a verified physiotherapist |
| `POST` | `/api/v1/therapists/me/services` | Therapist | Create a new service offering with duration and pricing |
| `PATCH` | `/api/v1/therapists/me/services/:serviceId` | Therapist | Update own service details, pricing, or active flag |
| `DELETE` | `/api/v1/therapists/me/services/:serviceId` | Therapist | Deactivate/remove own service offering |

---

### 3.6 Availability Calendar (`/api/v1/availability`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/therapists/:therapistId/availability` | Public | Query computed bookable time slots for a verified therapist within a requested date range (`from`, `to`) |
| `GET` | `/api/v1/therapists/me/availability` | Therapist | View own weekly recurring rules and date-specific overrides |
| `PUT` | `/api/v1/therapists/me/availability/weekly` | Therapist | Replace/update weekly recurring working hours |
| `POST` | `/api/v1/therapists/me/availability/overrides` | Therapist | Block a specific date or define custom hours for a specific date |
| `DELETE` | `/api/v1/therapists/me/availability/overrides/:overrideId` | Therapist | Remove a date override |

---

### 3.7 Home-Visit Bookings (`/api/v1/bookings`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/bookings` | Patient | Create a home-visit booking with a verified therapist for an available slot (`status: "requested"`) |
| `GET` | `/api/v1/bookings/me` | Patient / Therapist | List bookings belonging to the logged-in patient or therapist (filterable by `status`, `upcoming`, `page`, `limit`) |
| `GET` | `/api/v1/bookings/:bookingId` | Patient / Therapist / Admin | Get full booking details (strictly scoped to booking owner, assigned therapist, or admin) |
| `PATCH` | `/api/v1/bookings/:bookingId/status` | Therapist | Transition assigned booking status (`confirmed`, `en_route`, `in_progress`, `completed`) with state-machine validation |
| `POST` | `/api/v1/bookings/:bookingId/cancel` | Patient / Therapist / Admin | Cancel an eligible booking with reason and actor tracking |

**Allowed Booking State Transitions:**
- `requested` -> `confirmed` (Therapist) or `cancelled` (Patient / Therapist / Admin)
- `confirmed` -> `en_route` (Therapist) or `cancelled` (Patient / Therapist / Admin)
- `en_route` -> `in_progress` (Therapist) or `cancelled` (Admin / exceptional flow)
- `in_progress` -> `completed` (Therapist)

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
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/overview` | Admin | Dashboard summary counts (users, pending verifications, active bookings) |
| `GET` | `/api/v1/admin/therapists/verifications` | Admin | List physiotherapists filtered by `verificationStatus` (`pending`, `under_review`, `verified`, `rejected`) |
| `GET` | `/api/v1/admin/therapists/:therapistId` | Admin | Inspect full therapist credentials and submitted documents |
| `PATCH` | `/api/v1/admin/therapists/:therapistId/verify` | Admin | Update `verificationStatus` (`under_review`, `verified`, `rejected`) with notes; writes to `admin_audit_logs` and notifies therapist |
| `GET` | `/api/v1/admin/bookings` | Admin | Monitor platform bookings with status and date filters |
| `PATCH` | `/api/v1/admin/users/:userId/status` | Admin | Activate or suspend a user account (`isActive`); writes to `admin_audit_logs` |
| `GET` | `/api/v1/admin/audit-logs` | Admin | View chronological `admin_audit_logs` |
