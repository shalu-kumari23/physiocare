# PhysioCare — Project Plan & Development Phases

This document defines the phased roadmap for building **PhysioCare**, moving systematically from project foundation to backend core, marketplace workflows, web dashboards, quality hardening, and mobile applications.

---

## Phase 1: Project Foundation (Completed)

**Objective:** Establish a clean, scalable monorepo structure and align all technical specifications before writing application code.

**Deliverables:**
- Monorepo folder structure (`apps/web`, `apps/api`, `apps/patient-mobile`, `apps/therapist-mobile`, `docs/`)
- Root `README.md`, `package.json` workspace metadata, and `.gitignore`
- `docs/ARCHITECTURE.md` — System architecture, boundaries, and security principles
- `docs/PROJECT_PLAN.md` — Phased roadmap and acceptance criteria
- `docs/DATABASE_DESIGN.md` — MongoDB Atlas collections, relationships, and indexes
- `docs/API_DESIGN.md` — `/api/v1` REST API contract and RBAC rules

**Exit Criteria:** Human review and sign-off on all foundation folders and documentation before Phase 2 starts.

---

## Phase 2: Backend Core, Auth & Profiles (`apps/api`) (Completed)

**Objective:** Stand up the Express.js server, MongoDB Atlas connection, authentication system, and core role profiles.

**Key Tasks:**
- Initialize `apps/api` Node.js + Express.js (ES Modules) project with Zod environment validation (`.env.example`)
- Configure Mongoose connection to MongoDB Atlas and implement core models (`users`, `patient_profiles`, `therapist_profiles`, `admin_audit_logs`)
- Implement `bcrypt` password hashing and JWT authentication (`/api/v1/auth/register`, `login`, `logout`, `me`)
- Implement RBAC middleware (`patient`, `therapist`, `admin`), Helmet, CORS, rate limiting, NoSQL injection sanitization, and centralized error handling
- Build Patient profile endpoints (`GET /api/v1/patients/me`, `PUT /api/v1/patients/me`)
- Build Physiotherapist profile endpoints (`GET /api/v1/therapists/me`, `PUT /api/v1/therapists/me`)
- Build Admin therapist verification workflow (`pending` -> `under_review` -> `verified` / `rejected`) with timestamped history, audit logging, and safe dev-only admin provisioning (`seedAdmin.js`)

**Exit Criteria:** Authenticated registration/login works for all three roles; Admins can verify or reject therapist profiles; automated API integration tests pass against an isolated test database.

---

## Phase 3: Marketplace Services, Availability & Booking Engine (`apps/api`) (Completed)

**Objective:** Implement the core physiotherapy services, timezone-aware availability, slot calculation, and transaction-safe booking engine.

**Key Tasks:**
- Implement `Service`, `TherapistAvailability`, `TherapistBlockedDate`, and `Booking` Mongoose models and indexes
- Implement service management APIs restricted to verified physiotherapists with soft deactivation to preserve booking snapshots
- Implement weekly recurring availability, overlap prevention, and blocked date management APIs
- Implement timezone-aware `GET /api/v1/therapists/:therapistId/available-slots` calculation using native `Intl.DateTimeFormat`
- Implement `bookings` lifecycle (`requested`, `confirmed`, `en_route`, `in_progress`, `completed`, `cancelled`) with strict state-machine validation and admin audit logging
- Implement MongoDB replica-set transaction + therapist lock serialization to prevent concurrent double booking (`409 Conflict`)

**Exit Criteria:** End-to-end automated tests pass across services, availability, timezone handling, booking lifecycle, and concurrent double-booking prevention against an isolated replica-set test database.

---

## Phase 4: Web Frontend Platform (`apps/web`) (Completed)

**Objective:** Build the responsive React.js + Vite + Tailwind CSS web platform for all three user roles.

**Key Tasks:**
- Initialize `apps/web` with React, Vite, Tailwind CSS, React Router DOM, Axios, Zod, and Lucide React
- Build public pages: Home, Services, Verified Therapists, Therapist Detail, About, and Contact
- Build Auth pages: Patient & Physiotherapist Registration (with role selection & password confirmation) and Login, plus `/auth/me` session hydration and `ProtectedRoute`
- Build **Patient Dashboard**: Overview, Profile & Care Notes, Discover Services, 8-step `BookingWizard` (live `/available-slots` + HTTP `409` conflict recovery), and My Appointments
- Build **Physiotherapist Dashboard**: Overview & Verification banner, Profile & Credentials, Service Management, Weekly Availability, Blocked Dates, and Appointment lifecycle controls
- Build **Admin Dashboard**: Live Overview metrics, Therapist Verification queue, Booking management, and honest User Management scope notice

**Exit Criteria:** Production `vite build` succeeds cleanly and all three roles integrate cleanly with the implemented `apps/api` `/api/v1` endpoints.

---

## Phase 5: Hardening, Security Review & Testing (Completed)

**Objective:** Prepare **PhysioCare** for staging/production readiness.

**Key Tasks:**
- Resolved Phase 4 API integration gaps (`GET /api/v1/therapists`, `GET /api/v1/therapists/:therapistId`, `GET /api/v1/therapists/me/availability`, `GET /api/v1/therapists/me/services`, `GET /api/v1/admin/overview`)
- Hardened backend production env validation, CORS error handling, malformed JSON handling, ReDoS regex escaping, and prototype-pollution sanitization
- Upgraded `zod` (`v4`) and `mongoose` (`v9`) deliberately to eliminate production runtime vulnerabilities (`npm audit --omit=dev` clean)
- Added frontend Vitest + React Testing Library suite, Playwright full-stack browser E2E suite (Workflows A, B, C + responsive checks), route lazy loading, accessibility attributes, and GitHub Actions CI pipeline

**Exit Criteria:** Backend tests, frontend tests, full-stack browser E2E tests, and production Vite build pass reliably.

---

## Phase 6: Mobile Applications (`apps/patient-mobile` & `apps/therapist-mobile`) (Implemented)

**Objective:** Deliver dedicated mobile experiences using React Native + Expo consuming the existing `/api/v1` backend.

**Key Tasks:**
- Built `apps/patient-mobile` (Expo SDK 58, TypeScript) with `expo-secure-store` JWT persistence, role protection (`patient` only), `expo-location` one-time address capture, labeled saved addresses, verified therapist & service discovery, live `/available-slots` booking flow with HTTP `409` refresh recovery, appointments/cancellations, and private medical overview (`Coming Soon` clinical record placeholders)
- Built `apps/therapist-mobile` (Expo SDK 58, TypeScript) with `expo-secure-store` JWT persistence, role protection (`therapist` only), credential onboarding completion & verification history, availability rules & blocked dates, verification-gated services, booking confirmations & visit lifecycle controls (`confirmed` -> `en_route` -> `in_progress` -> `completed`), Maps launch support, and transparent `Coming Soon` placeholders for earnings payouts and visit OTP
- Verified TypeScript compilation, Jest + React Native Testing Library component/integration tests, live HTTP backend integration against `apps/api`, and Expo Android bundle compilation

**Exit Criteria:** Both mobile apps interoperate cleanly with `apps/api` and preserve all Phase 1–5 web and backend contracts.

---

## Out of Scope for Early Phases

- Payment gateway integration and invoicing (deferred until post-MVP roadmap decision)
- Real patient or clinical data collection prior to compliance/security sign-off
- Third-party telehealth video streaming (marketplace focus is home-visit physiotherapy)
