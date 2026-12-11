# PhysioCare — Project Plan & Development Phases

This document defines the phased roadmap for building **PhysioCare**, moving systematically from project foundation to backend core, marketplace workflows, web dashboards, quality hardening, and mobile applications.

---

## Phase 1: Project Foundation (Current Phase)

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

## Phase 2: Backend Core, Auth & Profiles (`apps/api`)

**Objective:** Stand up the Express.js server, MongoDB Atlas connection, authentication system, and core role profiles.

**Key Tasks:**
- Initialize `apps/api` Node.js + Express.js project with environment validation (`.env.example`)
- Configure Mongoose connection to MongoDB Atlas and implement core models (`users`, `patient_profiles`, `therapist_profiles`, `admin_audit_logs`)
- Implement `bcrypt` password hashing and JWT authentication (`/api/v1/auth/register`, `login`, `refresh`, `logout`, `me`)
- Implement RBAC middleware (`patient`, `therapist`, `admin`) and centralized error handling
- Build Patient profile endpoints (saved addresses, emergency contact, restricted care notes)
- Build Physiotherapist profile & qualification submission endpoints
- Build Admin therapist verification workflow (`pending` -> `under_review` -> `verified` / `rejected`) with audit logging

**Exit Criteria:** Authenticated registration/login works for all three roles; Admins can verify or reject therapist profiles; automated API integration tests pass for auth and RBAC.

---

## Phase 3: Marketplace Services, Availability & Booking Engine (`apps/api`)

**Objective:** Implement the core marketplace discovery, scheduling, booking, review, and notification APIs.

**Key Tasks:**
- Implement `services` catalog and therapist service/pricing management
- Implement `therapist_availability` (recurring weekly slots + date overrides) and open-slot computation
- Build public physiotherapist search and filter endpoint (specialty, city/area, rating, price range, date availability, verified-only enforcement)
- Build `bookings` lifecycle (`requested`, `confirmed`, `en_route`, `in_progress`, `completed`, `cancelled`) with double-booking prevention
- Build `reviews` submission (restricted to completed bookings, 1:1 per booking) with therapist rating aggregation
- Build `notifications` service triggered by booking updates and verification outcomes

**Exit Criteria:** End-to-end API flow verified from therapist verification -> availability setup -> patient search -> home-visit booking -> completion -> review.

---

## Phase 4: Web Frontend Platform (`apps/web`)

**Objective:** Build the responsive React.js + Vite + Tailwind CSS web platform for all three user roles.

**Key Tasks:**
- Initialize `apps/web` with React, Vite, Tailwind CSS, router, and API client with JWT token handling
- Build public pages: Landing page, Physiotherapist Search & Filters, Therapist Public Profile & Service Catalog, Availability Picker
- Build Auth pages: Patient & Physiotherapist Registration and Login
- Build **Patient Dashboard**: Upcoming/past bookings, live visit status tracking, saved addresses, care profile, review submission, notifications
- Build **Physiotherapist Dashboard**: Profile & qualification editor, verification status banner, service/pricing manager, availability calendar, booking request & visit status controls
- Build **Admin Dashboard**: Pending verification queue, credential review view, approve/reject actions, platform overview metrics, and audit log viewer

**Exit Criteria:** All three roles can complete their primary workflows cleanly through the web UI against `apps/api`.

---

## Phase 5: Hardening, Security Review & Testing

**Objective:** Prepare **PhysioCare** for staging/production readiness.

**Key Tasks:**
- Comprehensive unit, integration, and end-to-end tests across `apps/api` and `apps/web`
- Security audit: rate limiting, input sanitization, CORS hardening, strict field projection on patient clinical notes, and RBAC boundary verification
- Performance tuning: MongoDB compound index verification, query pagination, and frontend bundle optimization
- Deployment configuration and CI pipeline setup (excluding real patient data or committed secrets)

**Exit Criteria:** Test suites pass reliably, security checklist items are verified, and staging deployment succeeds.

---

## Phase 6: Mobile Applications (`apps/patient-mobile` & `apps/therapist-mobile`)

**Objective:** Deliver dedicated mobile experiences using React Native + Expo consuming the existing `/api/v1` backend.

**Key Tasks:**
- Scaffold `apps/patient-mobile` (Expo) for patient discovery, booking, status tracking, and push/in-app notifications
- Scaffold `apps/therapist-mobile` (Expo) for therapist schedule management, visit lifecycle updates (`en_route`, `in_progress`, `completed`), and notifications
- Share API types/contracts cleanly and test across iOS and Android simulators/devices

**Exit Criteria:** Both mobile apps interoperate seamlessly with `apps/api` and share consistent business rules with `apps/web`.

---

## Out of Scope for Early Phases

- Payment gateway integration and invoicing (deferred until post-MVP roadmap decision)
- Real patient or clinical data collection prior to compliance/security sign-off
- Third-party telehealth video streaming (marketplace focus is home-visit physiotherapy)
