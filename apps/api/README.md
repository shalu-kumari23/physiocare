# PhysioCare Backend API (`apps/api`)

The RESTful backend service for **PhysioCare**, powering authentication, role-based access control (RBAC), patient & therapist profiles, admin verification, physiotherapy services, timezone-aware availability scheduling, and transaction-safe appointment booking.

---

## Technology Stack

- **Runtime & Framework:** Node.js (ES Modules), Express.js
- **Database & ODM:** MongoDB Atlas (replica set), Mongoose
- **Authentication & Security:** JWT (`jsonwebtoken`), `bcrypt`, `helmet`, `cors`, `express-rate-limit`, Zod request/env validation, NoSQL operator sanitization
- **Testing:** Node.js built-in test runner (`node --test`), `supertest`, `mongodb-memory-server` (`MongoMemoryReplSet`)

---

## Folder Structure

```text
apps/api/
├── src/
│   ├── config/
│   │   ├── db.js                  # Mongoose connection & safe exit handling
│   │   └── env.js                 # Zod environment variable validation
│   ├── controllers/
│   │   ├── admin.controller.js
│   │   ├── auth.controller.js
│   │   ├── availability.controller.js
│   │   ├── booking.controller.js
│   │   ├── patient.controller.js
│   │   ├── service.controller.js
│   │   └── therapist.controller.js
│   ├── middleware/
│   │   ├── auth.middleware.js     # JWT Bearer verification & optionalAuth
│   │   ├── error.middleware.js    # 404 & centralized safe error handler
│   │   ├── role.middleware.js     # RBAC authorization guard
│   │   ├── sanitize.middleware.js # MongoDB operator ($) & dot-key stripping
│   │   └── validate.middleware.js # Zod schema validation middleware
│   ├── models/
│   │   ├── AdminAuditLog.js
│   │   ├── Booking.js
│   │   ├── PatientProfile.js
│   │   ├── Service.js
│   │   ├── TherapistAvailability.js
│   │   ├── TherapistBlockedDate.js
│   │   ├── TherapistProfile.js
│   │   └── User.js
│   ├── routes/
│   │   ├── admin.routes.js
│   │   ├── auth.routes.js
│   │   ├── booking.routes.js
│   │   ├── patient.routes.js
│   │   ├── service.routes.js
│   │   └── therapist.routes.js
│   ├── scripts/
│   │   └── seedAdmin.js           # Development-only interactive/env admin seeder
│   ├── services/
│   │   ├── admin.service.js
│   │   ├── auth.service.js
│   │   ├── availability.service.js
│   │   ├── booking.service.js
│   │   ├── patient.service.js
│   │   ├── service.service.js
│   │   └── therapist.service.js
│   ├── utils/
│   │   ├── ApiError.js
│   │   ├── apiResponse.js
│   │   ├── asyncHandler.js
│   │   ├── generateToken.js
│   │   └── timezone.js            # Native Intl.DateTimeFormat timezone helpers
│   ├── validators/
│   │   ├── admin.validator.js
│   │   ├── auth.validator.js
│   │   ├── availability.validator.js
│   │   ├── booking.validator.js
│   │   ├── profile.validator.js
│   │   └── service.validator.js
│   ├── app.js                     # Express app configuration & routes
│   └── server.js                  # Server startup & graceful shutdown
├── tests/
│   ├── helpers/
│   │   ├── testDb.js              # Isolated MongoMemoryReplSet lifecycle
│   │   └── testEnv.js             # Test environment configuration
│   ├── admin.test.js
│   ├── auth.test.js
│   ├── availability.test.js
│   ├── bookings.test.js
│   ├── healthAndConfig.test.js
│   ├── profiles.test.js
│   └── services.test.js
├── .env.example
└── package.json
```

---

## Installation & Environment Setup

1. Install dependencies from `apps/api`:
   ```bash
   cd apps/api
   npm install
   ```

2. Create a `.env` file from `.env.example` (never commit `.env`):
   ```bash
   cp .env.example .env
   ```

3. Configure your `.env` values:
   ```env
   PORT=5000
   NODE_ENV=development
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_long_random_secret
   JWT_EXPIRES_IN=7d
   CLIENT_URL=http://localhost:5173
   ```

   - `MONGODB_URI`: MongoDB Atlas SRV connection string or local MongoDB URI.
   - `JWT_SECRET`: Must be at least 16 characters (use a 32+ character cryptographically random secret).

---

## Database Setup & Admin Provisioning (Development Only)

- Mongoose automatically initializes indexes defined on `User`, `PatientProfile`, `TherapistProfile`, and `AdminAuditLog` upon connecting.
- Public registration only accepts `patient` or `therapist` roles (`admin` registration is blocked).
- To provision the first **development** admin account without hardcoding passwords:

  ```bash
  npm run seed:admin
  ```

  The script refuses to run outside `NODE_ENV=development` and prompts interactively (or reads `ADMIN_FULL_NAME`, `ADMIN_EMAIL`, `ADMIN_PHONE`, `ADMIN_PASSWORD` from temporary environment variables) before hashing the password with `bcrypt`.

---

## Starting the API

```bash
# Development mode (auto-reloads on file changes)
npm run dev

# Standard start
npm start
```

Verify the server is running:
```bash
GET http://localhost:5000/api/v1/health
```

---

## Authentication Flow

1. A user registers via `POST /api/v1/auth/register` as `patient` or `therapist` (or logs in via `POST /api/v1/auth/login`).
2. The API hashes/verifies the password using `bcrypt` and returns a signed JWT token (`data.token`).
3. Subsequent protected requests include the header:
   ```http
   Authorization: Bearer <token>
   ```
4. `auth.middleware.js` verifies the JWT signature and expiration, fetches the user record from MongoDB, verifies `isActive`, and attaches `req.user` (relying strictly on the database role).
5. `role.middleware.js` enforces endpoint access for `patient`, `therapist`, or `admin`.

---

## Phase 2 & Phase 3 API Endpoints

| Domain | Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- | :--- |
| Health | `GET` | `/api/v1/health` | Public | API & database readiness probe |
| Auth | `POST` | `/api/v1/auth/register` | Public | Register `patient` or `therapist` |
| Auth | `POST` | `/api/v1/auth/login` | Public | Authenticate and issue JWT |
| Auth | `POST` | `/api/v1/auth/logout` | Authenticated | Logout acknowledgement |
| Auth | `GET` | `/api/v1/auth/me` | Authenticated | Get current authenticated user |
| Patient | `GET` | `/api/v1/patients/me` | Patient | Get own patient profile |
| Patient | `PUT` | `/api/v1/patients/me` | Patient | Update own patient profile |
| Therapist | `GET` | `/api/v1/therapists` | Public | List/filter verified physiotherapists |
| Therapist | `GET` | `/api/v1/therapists/:therapistId` | Public | Get verified physiotherapist public profile |
| Therapist | `GET` | `/api/v1/therapists/me` | Therapist | Get own therapist profile |
| Therapist | `PUT` | `/api/v1/therapists/me` | Therapist | Update own therapist profile (cannot self-verify) |
| Therapist | `GET` | `/api/v1/therapists/me/services` | Therapist | List all own services (active & inactive) |
| Therapist | `GET` | `/api/v1/therapists/me/availability` | Therapist | List own weekly availability schedules |
| Services | `POST` | `/api/v1/services` | Therapist (Verified) | Publish a physiotherapy service |
| Services | `GET` | `/api/v1/services` | Public | Browse active services from verified therapists |
| Services | `GET` | `/api/v1/services/:id` | Public (or Owner/Admin) | Get service details |
| Services | `GET` | `/api/v1/therapists/:therapistId/services` | Public | List active services for a verified therapist |
| Services | `PUT` | `/api/v1/services/:id` | Therapist (Owner) | Update own service |
| Services | `DELETE` | `/api/v1/services/:id` | Therapist (Owner) | Soft-deactivate own service |
| Availability | `POST` | `/api/v1/therapists/me/availability` | Therapist | Add weekly availability window |
| Availability | `GET` | `/api/v1/therapists/:therapistId/availability` | Public | Get active weekly schedule of verified therapist |
| Availability | `PUT` | `/api/v1/therapists/me/availability/:id` | Therapist (Owner) | Update weekly availability window |
| Availability | `DELETE` | `/api/v1/therapists/me/availability/:id` | Therapist (Owner) | Remove weekly availability window |
| Blocked Dates | `POST` | `/api/v1/therapists/me/blocked-dates` | Therapist | Block unavailable date/time range |
| Blocked Dates | `GET` | `/api/v1/therapists/me/blocked-dates` | Therapist | List own blocked periods |
| Blocked Dates | `DELETE` | `/api/v1/therapists/me/blocked-dates/:id` | Therapist (Owner) | Delete own blocked period |
| Slots | `GET` | `/api/v1/therapists/:therapistId/available-slots` | Public | Compute open slots (`?date=YYYY-MM-DD&serviceId=...&timezone=...`) |
| Bookings | `POST` | `/api/v1/bookings` | Patient | Request a booking (transaction-safe double-booking guard) |
| Bookings | `GET` | `/api/v1/bookings/my` | Patient / Therapist | List own/assigned bookings |
| Bookings | `GET` | `/api/v1/bookings/:id` | Patient / Therapist / Admin | Get scoped booking details |
| Bookings | `PATCH` | `/api/v1/bookings/:id/confirm` | Therapist (Assigned) | Confirm a `requested` booking |
| Bookings | `PATCH` | `/api/v1/bookings/:id/status` | Therapist (Assigned) | Advance status (`confirmed` -> `en_route` -> `in_progress` -> `completed`) |
| Bookings | `PATCH` | `/api/v1/bookings/:id/cancel` | Patient / Therapist / Admin | Cancel an eligible booking |
| Admin | `GET` | `/api/v1/admin/overview` | Admin | Live platform user, verification, service & booking counts |
| Admin | `GET` | `/api/v1/admin/therapists` | Admin | List therapist profiles (optional `?status=`) |
| Admin | `GET` | `/api/v1/admin/therapists/:id` | Admin | Inspect single therapist profile |
| Admin | `PATCH` | `/api/v1/admin/therapists/:id/verification` | Admin | Update verification (`under_review`, `verified`, `rejected`) |
| Admin | `GET` | `/api/v1/admin/bookings` | Admin | List platform bookings |

---

## Booking Lifecycle, Availability & Double-Booking Prevention

- **Booking Lifecycle:** `requested` -> `confirmed` -> `en_route` -> `in_progress` -> `completed`. Eligible bookings may transition to `cancelled` (`requested` or `confirmed` by Patient, Assigned Therapist, or Admin; `en_route` only by Admin override with a required reason and `AdminAuditLog` record).
- **Timezone-Aware Availability:** Each `TherapistAvailability` rule stores an explicit IANA timezone (e.g., `Asia/Kolkata`, `UTC`). Native `Intl.DateTimeFormat` helpers (`src/utils/timezone.js`) convert local therapist windows into UTC, step by `service.durationMinutes + bufferMinutes`, exclude past slots, blocked ranges, and active bookings (`requested`, `confirmed`, `en_route`, `in_progress`), and format results in the requested `timezone`.
- **Concurrent Double-Booking Prevention:** `POST /api/v1/bookings` runs inside a MongoDB replica-set transaction (`session.withTransaction`) and acquires a write lock on the `TherapistProfile` (`$inc: { bookingSequence: 1 }`), serializing simultaneous requests for the same therapist and returning HTTP `409 Conflict` if an overlapping active booking exists. Cancelled bookings do not block slots.

---

## Sample Request & Response

### Register Patient
`POST /api/v1/auth/register`
```json
{
  "fullName": "Sample Patient",
  "email": "patient.sample@example.com",
  "phone": "+1 555 010 2000",
  "password": "Password123",
  "role": "patient"
}
```

Response (`201 Created`):
```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "user": {
      "id": "660000000000000000000001",
      "fullName": "Sample Patient",
      "email": "patient.sample@example.com",
      "phone": "+1 555 010 2000",
      "role": "patient",
      "isActive": true
    },
    "token": "<jwt_token>"
  }
}
```

### Error Response (`403 Forbidden`)
```json
{
  "success": false,
  "message": "Forbidden. You do not have permission to perform this action."
}
```

---

## Running Tests

Tests run against an isolated single-node in-memory MongoDB replica set (`MongoMemoryReplSet` via `mongodb-memory-server`) to exercise Mongoose schemas, transactions, and concurrent booking prevention without touching development or production databases:

```bash
cd apps/api
npm test
```

---

## Current Status

**Phase 3 Implemented:** Services, timezone-aware weekly availability, blocked periods, available slot computation, booking lifecycle, and transaction-safe double-booking prevention are implemented and verified alongside all Phase 2 functionality. Reviews, notifications, and frontend/mobile applications remain deferred to later phases. See [Project Plan](../../docs/PROJECT_PLAN.md).
