export const ROLES = {
  PATIENT: "patient",
  THERAPIST: "therapist",
  ADMIN: "admin"
};

export const ROLE_DASHBOARD_PATH = {
  patient: "/patient/overview",
  therapist: "/therapist/overview",
  admin: "/admin/overview"
};

export const VERIFICATION_STATUS_META = {
  pending: {
    label: "Pending",
    variant: "warning",
    description: "Your credentials are awaiting review by a PhysioCare administrator."
  },
  under_review: {
    label: "Under Review",
    variant: "info",
    description: "A PhysioCare administrator is currently reviewing your credentials."
  },
  verified: {
    label: "Verified",
    variant: "success",
    description: "Your profile is verified. You can publish services and receive bookings."
  },
  rejected: {
    label: "Rejected",
    variant: "danger",
    description: "Your verification was not approved. Please review the feedback and update your profile."
  }
};

export const BOOKING_STATUS_META = {
  requested: { label: "Requested", variant: "warning" },
  confirmed: { label: "Confirmed", variant: "info" },
  en_route: { label: "En Route", variant: "purple" },
  in_progress: { label: "In Progress", variant: "teal" },
  completed: { label: "Completed", variant: "success" },
  cancelled: { label: "Cancelled", variant: "danger" }
};

export const DAYS_OF_WEEK = [
  { value: 0, label: "Sunday", short: "Sun" },
  { value: 1, label: "Monday", short: "Mon" },
  { value: 2, label: "Tuesday", short: "Tue" },
  { value: 3, label: "Wednesday", short: "Wed" },
  { value: 4, label: "Thursday", short: "Thu" },
  { value: 5, label: "Friday", short: "Fri" },
  { value: 6, label: "Saturday", short: "Sat" }
];

export const COMMON_TIMEZONES = [
  "Asia/Kolkata",
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Singapore",
  "Australia/Sydney"
];

export const SERVICE_CATEGORIES = [
  "Orthopedic",
  "Sports Rehabilitation",
  "Neurological",
  "Post-Surgical",
  "Geriatric",
  "Pain Management",
  "Pediatric",
  "Cardiopulmonary"
];

export const GENDER_OPTIONS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "non_binary", label: "Non-binary" },
  { value: "prefer_not_to_say", label: "Prefer not to say" }
];
