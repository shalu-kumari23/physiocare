# PhysioCare Backend API (`apps/api`)

The RESTful backend service for **PhysioCare**, powering the web platform (`apps/web`) and future mobile applications (`apps/patient-mobile`, `apps/therapist-mobile`).

## Planned Stack

- **Runtime & Framework:** Node.js, Express.js
- **Database & ODM:** MongoDB Atlas, Mongoose
- **Security:** JWT authentication, `bcrypt` password hashing, Role-Based Access Control (RBAC)

## Planned Modular Structure

- `src/config/` — Environment configuration and MongoDB Atlas connection setup
- `src/middleware/` — JWT verification, RBAC guards, validation, and centralized error handling
- `src/models/` — Mongoose schemas (`users`, `patient_profiles`, `therapist_profiles`, `services`, `therapist_availability`, `bookings`, `reviews`, `notifications`, `admin_audit_logs`)
- `src/routes/` & `src/controllers/` — `/api/v1` domain endpoints
- `src/services/` — Business logic (availability slot calculation, booking conflict prevention, verification workflows)

## Current Status

**Phase 1 Placeholder:** Implementation begins in Phase 2 according to [API Design](../../docs/API_DESIGN.md) and [Database Design](../../docs/DATABASE_DESIGN.md).
