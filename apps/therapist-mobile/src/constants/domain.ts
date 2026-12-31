import type { BookingStatus, VerificationStatus } from "../types/api";

export const APP_NAME = "PhysioCare Therapist";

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

export const VERIFICATION_STATUS_META: Record<
  VerificationStatus,
  { label: string; bg: string; text: string; description: string }
> = {
  pending: {
    label: "Pending Review",
    bg: "#FEF3C7",
    text: "#B45309",
    description:
      "Complete your credentials, license number, and clinic location so a PhysioCare administrator can review your profile."
  },
  under_review: {
    label: "Under Review",
    bg: "#E0F2FE",
    text: "#0369A1",
    description:
      "An administrator is currently verifying your clinical qualifications and registration."
  },
  verified: {
    label: "Verified",
    bg: "#D1FAE5",
    text: "#047857",
    description:
      "Your profile is verified. You can publish services, appear in public discovery, and accept home-visit bookings."
  },
  rejected: {
    label: "Rejected",
    bg: "#FEE2E2",
    text: "#B91C1C",
    description:
      "Verification was not approved. Review the administrator notes below, update your credentials, and contact support."
  }
};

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

export const NEXT_VISIT_TRANSITION: Partial<
  Record<
    BookingStatus,
    { nextStatus: "en_route" | "in_progress" | "completed"; label: string }
  >
> = {
  confirmed: { nextStatus: "en_route", label: "Mark En Route" },
  en_route: { nextStatus: "in_progress", label: "Start Home Visit" },
  in_progress: { nextStatus: "completed", label: "Complete Visit" }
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
