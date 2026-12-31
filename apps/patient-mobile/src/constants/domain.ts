import type { BookingStatus, GenderOption, VerificationStatus } from "../types/api";

export const APP_NAME = "PhysioCare";

export const SERVICE_CATEGORIES = [
  "Orthopedic",
  "Sports Rehabilitation",
  "Neurological",
  "Post-Surgical",
  "Geriatric",
  "Pain Management",
  "Posture Correction",
  "Pediatric",
  "Cardiopulmonary"
] as const;

export const BOOKING_STATUS_META: Record<
  BookingStatus,
  { label: string; bg: string; text: string }
> = {
  requested: { label: "Requested", bg: "#FEF3C7", text: "#B45309" },
  confirmed: { label: "Confirmed", bg: "#E0F2FE", text: "#0369A1" },
  en_route: { label: "En Route", bg: "#EDE9FE", text: "#6D28D9" },
  in_progress: { label: "In Progress", bg: "#CCFBF1", text: "#0F766E" },
  completed: { label: "Completed", bg: "#D1FAE5", text: "#047857" },
  cancelled: { label: "Cancelled", bg: "#FEE2E2", text: "#B91C1C" }
};

export const VERIFICATION_STATUS_META: Record<
  VerificationStatus,
  { label: string; bg: string; text: string }
> = {
  pending: { label: "Pending Verification", bg: "#FEF3C7", text: "#B45309" },
  under_review: { label: "Under Review", bg: "#E0F2FE", text: "#0369A1" },
  verified: { label: "Verified Clinician", bg: "#D1FAE5", text: "#047857" },
  rejected: { label: "Verification Declined", bg: "#FEE2E2", text: "#B91C1C" }
};

export const DAYS_OF_WEEK = [
  { value: 0, label: "Sunday", short: "Sun" },
  { value: 1, label: "Monday", short: "Mon" },
  { value: 2, label: "Tuesday", short: "Tue" },
  { value: 3, label: "Wednesday", short: "Wed" },
  { value: 4, label: "Thursday", short: "Thu" },
  { value: 5, label: "Friday", short: "Fri" },
  { value: 6, label: "Saturday", short: "Sat" }
] as const;

export const COMMON_TIMEZONES = [
  "Asia/Kolkata",
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Europe/London",
  "Asia/Singapore"
] as const;

export const GENDER_OPTIONS: { value: GenderOption; label: string }[] = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "non_binary", label: "Non-binary" },
  { value: "prefer_not_to_say", label: "Prefer not to say" }
];

export const ADDRESS_LABELS = ["Home", "Work", "Other"] as const;
