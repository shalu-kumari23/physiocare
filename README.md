# PhysioCare

**PhysioCare** is a startup-level healthcare service marketplace connecting patients with verified physiotherapists for on-demand, home-visit physiotherapy care.

Patients can discover qualified professionals, review credentials and service pricing, inspect real-time availability calendars, book home visits, track appointment progress, and leave verified reviews. Physiotherapists manage their clinical profiles, availability, and home visits, while Admins oversee credential verification and platform governance.

---

## Technology Stack

| Layer | Planned Technology |
| :--- | :--- |
| **Web Frontend** | React.js, Vite, Tailwind CSS |
| **Backend API** | Node.js, Express.js |
| **Database** | MongoDB Atlas, Mongoose ODM |
| **Authentication & Security** | JWT (Access & Refresh Tokens), `bcrypt` password hashing, RBAC |
| **Mobile Apps (Phase 6)** | React Native, Expo SDK 58 (TypeScript), React Navigation, Axios, SecureStore |

---

## User Roles

1. **Patient** — Discovers verified physiotherapists, manages care details and addresses, books home-visit appointments, tracks visit status, and submits reviews.
2. **Physiotherapist** — Registers and submits professional credentials for verification, configures services and availability slots, and manages assigned home-visit appointments.
3. **Admin** — Verifies physiotherapist credentials, manages platform service categories, monitors bookings and reviews, and maintains audit logs.

---

## Core Platform Features

- Patient registration and login
- Physiotherapist registration and login
- Therapist profile, specializations, and qualification details
- Therapist credential verification workflow by Admin
- Search and filter physiotherapists (specialty, location, rating, price, availability)
- Standardized and therapist-specific service and pricing catalog
- Therapist availability calendar (weekly schedule + date overrides)
- Home-visit appointment booking and status tracking
- Dedicated dashboards for Patient, Physiotherapist, and Admin
- Post-visit reviews and ratings
- In-app notifications
- Role-scoped, secure patient information management

---

## Monorepo Folder Structure

```text
PhysioCare/
├── .gitignore                 # Ignores dependencies, secrets (.env), build artifacts, and OS/IDE files
├── package.json               # Root workspace metadata for the PhysioCare monorepo
├── README.md                  # Project overview, stack, structure, and documentation index
├── apps/
│   ├── web/                   # React.js + Vite + Tailwind CSS web platform
│   ├── api/                   # Node.js + Express.js + Mongoose REST API
│   ├── patient-mobile/        # React Native + Expo TypeScript app for patients
│   └── therapist-mobile/      # React Native + Expo TypeScript app for physiotherapists
└── docs/
    ├── ARCHITECTURE.md        # System architecture, boundaries, and security model
    ├── PROJECT_PLAN.md        # Phased development roadmap from foundation to mobile launch
    ├── DATABASE_DESIGN.md     # MongoDB Atlas collections, schemas, relationships, and indexes
    └── API_DESIGN.md          # REST API endpoints, RBAC permissions, and payload conventions
```

---

## Documentation Index

- **[System Architecture](./docs/ARCHITECTURE.md)** — High-level architecture, client-API-database boundaries, authentication, and data protection principles.
- **[Project Plan](./docs/PROJECT_PLAN.md)** — Phased execution roadmap, milestones, and acceptance criteria.
- **[Database Design](./docs/DATABASE_DESIGN.md)** — MongoDB Atlas collections, Mongoose schema structure, relationships, and indexing strategy.
- **[API Design](./docs/API_DESIGN.md)** — `/api/v1` REST endpoints, request/response standards, error model, and role-based access control.

---

## Current Project Status

**Phase 6: Patient & Therapist Mobile Applications — Implemented**

- **Phase 1 (Project Foundation):** Monorepo layout, `.gitignore`, workspace boundaries, and technical documentation in `docs/` are complete.
- **Phase 2 (Backend Core):** `apps/api` implements MongoDB/Mongoose connection handling, JWT + `bcrypt` authentication, RBAC (`patient`, `therapist`, `admin`), patient & therapist profile APIs, admin verification with audit logging, and security middleware.
- **Phase 3 (Services, Availability & Booking Engine):** `apps/api` implements verified-therapist service publishing, timezone-aware weekly availability & blocked dates, open-slot calculation, booking lifecycle state machine, and MongoDB transaction-based double-booking prevention.
- **Phase 4 (Web Frontend Platform):** `apps/web` implements the React + Vite + Tailwind CSS public marketplace, authentication, and dedicated Patient, Physiotherapist, and Admin dashboards.
- **Phase 5 (Hardening, Testing & Production Readiness):** Added public therapist discovery & private therapist/admin endpoints, deliberate dependency upgrades (`zod` v4, `mongoose` v9), security & bundle-splitting hardening, Vitest frontend tests, Playwright full-stack browser E2E tests, and GitHub Actions CI (`.github/workflows/ci.yml`).
- **Phase 6 (Mobile Applications):** Dedicated TypeScript Expo SDK 58 mobile apps in `apps/patient-mobile` and `apps/therapist-mobile` consuming `/api/v1` with `expo-secure-store` JWT persistence, role-isolated navigation, `expo-location` & address management, verified discovery & booking flow with `409` slot refresh, clinician verification/services/availability/visit-lifecycle management, and Jest + React Native Testing Library verification. See [Patient Mobile README](./apps/patient-mobile/README.md) and [Therapist Mobile README](./apps/therapist-mobile/README.md).
