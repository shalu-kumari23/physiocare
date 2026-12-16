# PhysioCare Web Application (`apps/web`)

The responsive web frontend for **PhysioCare**, providing public discovery pages and dedicated role-based dashboards for Patients, Physiotherapists, and Admins.

---

## Technology Stack

- **Framework:** React 18 (ES Modules)
- **Build Tool:** Vite
- **Styling:** Tailwind CSS
- **Routing:** React Router DOM
- **HTTP Client:** Axios (`src/services/apiClient.js`)
- **Validation & Icons:** Zod, Lucide React

---

## Folder Structure

```text
apps/web/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── booking/               # 8-step BookingWizard
│   │   ├── cards/                 # ServiceCard, TherapistCard, BookingCard
│   │   ├── common/                # Button, Card, Badge, Input, Select, Textarea, Alert, Modal, Spinner, EmptyState
│   │   └── layout/                # Navbar, Footer, DashboardSidebar
│   ├── constants/
│   │   └── domain.js              # Roles, statuses, categories, timezones
│   ├── context/
│   │   └── AuthContext.jsx        # JWT persistence, /auth/me hydration, 401 session expiry
│   ├── hooks/
│   │   └── useAuth.js
│   ├── layouts/
│   │   ├── PublicLayout.jsx
│   │   └── DashboardLayout.jsx
│   ├── pages/
│   │   ├── public/                # HomePage, ServicesPage, TherapistsPage, TherapistDetailPage, AboutPage, ContactPage
│   │   ├── auth/                  # LoginPage, RegisterPage
│   │   ├── patient/               # PatientOverviewPage, PatientProfilePage, PatientDiscoverPage, PatientBookPage, PatientAppointmentsPage
│   │   ├── therapist/             # TherapistOverviewPage, TherapistProfilePage, TherapistServicesPage, TherapistAvailabilityPage, TherapistBlockedDatesPage, TherapistAppointmentsPage
│   │   └── admin/                 # AdminOverviewPage, AdminVerificationsPage, AdminBookingsPage, AdminUsersPage
│   ├── routes/
│   │   ├── AppRouter.jsx
│   │   └── ProtectedRoute.jsx
│   ├── services/                  # Centralized Axios API integration layer
│   ├── utils/                     # Formatters & Zod form validators
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
└── vite.config.js
```

---

## Local Setup & Running

1. Install dependencies:
   ```bash
   cd apps/web
   npm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Default `apps/web/.env.example`:
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api/v1
   ```

3. Start the backend API (`apps/api`) on port `5000` (with `CLIENT_URL=http://localhost:5173`), then start the web dev server:
   ```bash
   npm run dev
   ```

4. Build for production:
   ```bash
   npm run build
   ```

5. Run frontend unit/integration tests and full-stack browser E2E tests:
   ```bash
   npm test       # Vitest + React Testing Library
   npm run test:e2e  # Playwright full-stack E2E (MongoMemoryReplSet + Express + Vite + Chrome)
   ```

---

## Implemented Features & Backend Alignment

- **Public Pages:** Home, Services (live `GET /services`), Verified Therapists (derived from `GET /services` active listings), Therapist Detail (`GET /therapists/:therapistId/availability` + services), About, and Contact (labelled placeholder info).
- **Authentication & RBAC:** Registration (`patient` or `therapist` only), Login, Logout, `/auth/me` session hydration on page refresh, and `ProtectedRoute` role enforcement (`patient`, `therapist`, `admin`).
- **Patient Dashboard:** Overview with profile completion, Profile editor (`GET/PUT /patients/me`), Service discovery, 8-step `BookingWizard` (`GET /therapists/:therapistId/available-slots`, `POST /bookings`, HTTP `409` slot-conflict refresh), and Appointment management (`GET /bookings/my`, `GET /bookings/:id`, `PATCH /bookings/:id/cancel`).
- **Therapist Dashboard:** Verification status visibility (`pending`, `under_review`, `verified`, `rejected`), Profile management (`GET/PUT /therapists/me`), Service CRUD & soft deactivation, Weekly availability windows, Blocked dates, and Appointment status lifecycle (`confirmed` -> `en_route` -> `in_progress` -> `completed` + cancellations).
- **Admin Dashboard:** Live therapist & booking overview counts, Therapist verification queue with history and required rejection notes, Booking governance, and explicit API scope notice for user management.

---

## Current Status

**Phase 4 Implemented:** Web Frontend Platform built and verified via production `vite build`. Mobile apps (`apps/patient-mobile`, `apps/therapist-mobile`) remain deferred to Phase 6. See [Project Plan](../../docs/PROJECT_PLAN.md).
