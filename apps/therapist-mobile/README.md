# PhysioCare Therapist Mobile App (`apps/therapist-mobile`)

Dedicated React Native + Expo (TypeScript) mobile application for **PhysioCare** physiotherapists to complete credential onboarding, manage weekly availability and services, accept bookings, and progress home-visit statuses.

---

## Technology Stack

- **Framework:** React Native `0.88.2` + Expo SDK `~58.1.3` (TypeScript)
- **Navigation:** React Navigation (`@react-navigation/native`, `bottom-tabs`, `native-stack`)
- **HTTP Client:** Axios with Bearer JWT interceptor and automatic `401` session clear
- **Secure Storage:** `expo-secure-store` (in-memory fallback on Web/Jest runtimes)
- **Device Capabilities:** `expo-location`, `expo-linking` (Google/Apple Maps launch), `expo-notifications`, `react-native-maps`
- **Icons & Validation:** `lucide-react-native`, `zod` v4

---

## Implemented Features

- **Authentication & Role Protection:** Splash screen, Welcome, Physiotherapist Registration (`role: "therapist"`), Login with visibility toggle, JWT persistence in `SecureStore`, automatic logout on HTTP `401`, and strict rejection of `patient` and `admin` roles.
- **Onboarding & Verification Tracking:** Profile completion indicator (`calculateProfileCompletion`), full credential & clinic form (`PUT /api/v1/therapists/me`), live verification status card (`pending`, `under_review`, `verified`, `rejected`), admin feedback notes, and `verificationHistory` timeline.
- **Clinician Dashboard:** Real metrics computed from `/bookings/my` and `/therapists/me/services` (Today, Pending, Upcoming, Completed), shortcuts to Availability and Services, and pending booking request cards.
- **Schedule & Availability Management:** Toggle active booking availability windows, add/toggle/delete recurring weekly rules (`dayOfWeek`, `startTime`, `endTime`, `slotDurationMinutes`, `bufferMinutes`, IANA `timezone`), and add/delete unavailable `blocked-dates`.
- **Service Catalog Management:** Strictly gated behind `verificationStatus === "verified"`, supporting create (`POST /services`), update (`PUT /services/:id`), and soft-deactivation/reactivation (`DELETE /services/:id`).
- **Booking & Home-Visit Management:** Filter bookings by status, confirm `requested` appointments (`PATCH /bookings/:id/confirm`), transition live visits (`confirmed -> en_route -> in_progress -> completed`), cancel eligible bookings with reason (`PATCH /bookings/:id/cancel`), view visit map preview/navigation, and track timeline history.
- **Earnings & Profile:** Displays real `completed` visit count alongside clearly labeled *Coming Soon* settlement/payout placeholders (no fabricated earnings), clinician profile editor, notification permissions toggle, and secure logout.

---

## Environment Configuration

Copy `.env.example` to `.env`:

```bash
cp apps/therapist-mobile/.env.example apps/therapist-mobile/.env
```

Set `EXPO_PUBLIC_API_BASE_URL` cleanly for your runtime:

- **Physical Phone (Android / iOS on same Wi-Fi):** `http://<YOUR_LAN_IP>:5000/api/v1` (do **not** use `localhost` on a phone)
- **Android Emulator:** `http://10.0.2.2:5000/api/v1` (automatic default if unset on Android)
- **iOS Simulator / Expo Web on same machine:** `http://localhost:5000/api/v1`
- **Production:** `https://your-api-domain.example/api/v1`

---

## Installation & Startup

```bash
npm --prefix apps/therapist-mobile install --workspaces=false
npm --prefix apps/therapist-mobile start
```

Platform shortcuts:

```bash
npm --prefix apps/therapist-mobile run android
npm --prefix apps/therapist-mobile run ios
npm --prefix apps/therapist-mobile run web
```

---

## Verification Commands

```bash
npm --prefix apps/therapist-mobile run typecheck
npm --prefix apps/therapist-mobile test
```

---

## Known Limitations & Future Backend Features

- **Home Visit Street Coordinates & Check-In OTP:** Current `Booking` payloads include patient contact info (`fullName`, `phone`) and `patientNotes`, without residential `visitAddress` coordinates or visit OTP endpoints; both are clearly documented in `VisitDetailScreen` as future-phase enhancements.
- **Payments & Payout Ledger:** Payment gateway, commissions, and payout ledger APIs are deferred beyond Phase 6; `EarningsScreen` displays real completed visit counts plus *Coming Soon* states.
- **Real-Time Presence:** Availability toggle updates recurring weekly rule `isActive` flags via `PUT /api/v1/therapists/me/availability/:id`; live WebSocket GPS tracking is reserved for future phases.
