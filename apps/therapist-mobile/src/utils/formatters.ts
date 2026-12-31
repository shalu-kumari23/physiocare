import { DAYS_OF_WEEK } from "../constants/domain";
import type { TherapistProfile } from "../types/api";

export function formatCurrency(amount?: number | null, currency = "INR"): string {
  if (amount === undefined || amount === null || Number.isNaN(Number(amount))) {
    return "—";
  }
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0
    }).format(Number(amount));
  } catch {
    return `${currency} ${amount}`;
  }
}

export function formatDateTime(isoString?: string | null, timeZone?: string): string {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "—";

  const options: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  };

  if (timeZone) {
    options.timeZone = timeZone;
    options.timeZoneName = "short";
  }

  try {
    return new Intl.DateTimeFormat("en-US", options).format(date);
  } catch {
    return date.toLocaleString();
  }
}

export function getDayLabel(dayOfWeek: number): string {
  return (
    DAYS_OF_WEEK.find((d) => d.value === Number(dayOfWeek))?.label ??
    `Day ${dayOfWeek}`
  );
}

export function getDeviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
  } catch {
    return "Asia/Kolkata";
  }
}

export function calculateProfileCompletion(profile?: TherapistProfile | null): {
  percent: number;
  missingFields: string[];
} {
  if (!profile) {
    return {
      percent: 0,
      missingFields: [
        "Qualification",
        "Specialization",
        "License Number",
        "Clinic Address",
        "City",
        "State",
        "Bio"
      ]
    };
  }

  const checks: { label: string; filled: boolean }[] = [
    { label: "Qualification", filled: Boolean(profile.qualification?.trim()) },
    { label: "Specialization", filled: Boolean(profile.specialization?.trim()) },
    { label: "License Number", filled: Boolean(profile.licenseNumber?.trim()) },
    { label: "Clinic Address", filled: Boolean(profile.clinicAddress?.trim()) },
    { label: "City", filled: Boolean(profile.city?.trim()) },
    { label: "State", filled: Boolean(profile.state?.trim()) },
    { label: "Bio", filled: Boolean(profile.description?.trim()) },
    {
      label: "Consultation Fee",
      filled:
        typeof profile.consultationFee === "number" && profile.consultationFee > 0
    }
  ];

  const completed = checks.filter((c) => c.filled).length;
  return {
    percent: Math.round((completed / checks.length) * 100),
    missingFields: checks.filter((c) => !c.filled).map((c) => c.label)
  };
}

export function isSameLocalCalendarDay(isoDate: string): boolean {
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return false;
  const now = new Date();
  return (
    dt.getFullYear() === now.getFullYear() &&
    dt.getMonth() === now.getMonth() &&
    dt.getDate() === now.getDate()
  );
}

export function extractApiError(
  err: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  const anyErr = err as {
    response?: { data?: { message?: string; errors?: { message?: string }[] } };
    message?: string;
  };
  if (anyErr?.response?.data?.errors?.length) {
    const firstMsg = anyErr.response.data.errors[0]?.message;
    if (firstMsg) return firstMsg;
  }
  if (anyErr?.response?.data?.message) {
    return anyErr.response.data.message;
  }
  if (anyErr?.message) {
    return anyErr.message;
  }
  return fallback;
}
