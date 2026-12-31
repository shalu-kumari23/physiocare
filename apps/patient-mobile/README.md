# PhysioCare Patient Mobile App (`apps/patient-mobile`)

Dedicated React Native + Expo (TypeScript) mobile application for **PhysioCare** patients to discover verified physiotherapists, manage home-visit addresses, check live available slots, book appointments, and track visits.

---

## Technology Stack

- **Framework:** React Native `0.88.2` + Expo SDK `~58.1.3` (TypeScript)
- **Navigation:** React Navigation (`@react-navigation/native`, `bottom-tabs`, `native-stack`)
- **HTTP Client:** Axios with Bearer JWT interceptor and automatic `401` session clear
- **Secure Storage:** `expo-secure-store` (in-memory fallback on Web/Jest runtimes)
- **Device Capabilities:** `expo-location` (one-time address fill with consent), `expo-notifications` (local notification permissions), `@react-native-async-storage/async-storage` (labeled saved addresses), `react-native-maps`
- **Icons & Validation:** `lucide-react-native`, `zod` v4

---

## Implemented Features

- **Authentication & Role Protection:** Splash screen, Welcome, Patient Registration (`role: "patient"`), Login with password visibility toggle, JWT persistence in `SecureStore`, automatic logout on HTTP `401`, and strict rejection of non-patient accounts (`therapist` / `admin`).
- **Patient Home Dashboard:** Greeting, active visit city indicator, search shortcut, quick booking banner, category chips, upcoming appointment summary, featured verified therapists, and recent activity.
- **Location & Address Management:** One-time `expo-location` GPS lookup with graceful denial handling, labeled on-device saved addresses (`Home`, `Work`, `Other`), primary address sync to `PUT /api/v1/patients/me`, and city coverage count from `GET /api/v1/therapists`.
- **Services & Verified Clinician Discovery:** Category, city, and keyword filtering across `GET /api/v1/services` and `GET /api/v1/therapists`, plus `TherapistDetailScreen` displaying active services and live weekly schedule rules.
- **Booking Wizard:** End-to-end flow connecting to `GET /api/v1/therapists/:therapistId/available-slots` and `POST /api/v1/bookings`, refreshing slots cleanly on HTTP `409 Conflict` and preserving `Requested` status until clinician confirmation.
- **Appointments, Profile & Medical Hub:** Filterable appointment list, full lifecycle status history, cancellation with reason (`PATCH /api/v1/bookings/:id/cancel`), private `medicalHistory` & `emergencyContact` editing (`PUT /api/v1/patients/me`), completed session log, and clearly labeled future placeholders for clinical treatment plans, exercise prescriptions, and recovery metrics.

---

## Environment Configuration

Copy `.env.example` to `.env`:

```bash
cp apps/patient-mobile/.env.example apps/patient-mobile/.env
```

Set `EXPO_PUBLIC_API_BASE_URL` cleanly for your runtime:

- **Physical Phone (Android / iOS on same Wi-Fi):** `http://<YOUR_LAN_IP>:5000/api/v1` (do **not** use `localhost` on a phone)
- **Android Emulator:** `http://10.0.2.2:5000/api/v1` (automatic default if unset on Android)
- **iOS Simulator / Expo Web on same machine:** `http://localhost:5000/api/v1`
- **Production:** `https://your-api-domain.example/api/v1`

---

## Installation & Startup

```bash
npm --prefix apps/patient-mobile install --workspaces=false
npm --prefix apps/patient-mobile start
```

Platform shortcuts:

```bash
npm --prefix apps/patient-mobile run android
npm --prefix apps/patient-mobile run ios
npm --prefix apps/patient-mobile run web
```

### Android & iOS Testing Notes

- Ensure `apps/api` is running on port `5000` (or configured port) before launching the app.
- For **physical iOS or Android testing** with **Expo Go**, connect the phone to the same LAN as your computer and set `EXPO_PUBLIC_API_BASE_URL` to your computer's LAN IPv4 address.
- For **iOS builds** (`expo run:ios`), Xcode on macOS is required.

---

## Verification Commands

```bash
npm --prefix apps/patient-mobile run typecheck
npm --prefix apps/patient-mobile test
```

---

## Known Limitations & Future Backend APIs

- **Multiple Backend Addresses:** Saved address presets (`Home`/`Work`/`Other`) persist on-device while syncing the active address to `PUT /api/v1/patients/me`; multi-address backend endpoints (`/patients/me/addresses`) remain planned.
- **Clinical Treatment & Exercise Plans:** Empty states in `MedicalRecoveryScreen` are explicitly marked *Coming Soon* pending future clinical record endpoints (`/patients/me/clinical-records`).
- **Push Token Registration:** Local notifications use `expo-notifications`; remote push token registration awaits backend notification endpoints (`/notifications`).
