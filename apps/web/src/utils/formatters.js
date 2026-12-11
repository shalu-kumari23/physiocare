import { DAYS_OF_WEEK } from "../constants/domain.js";

export function formatCurrency(amount, currency = "INR") {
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

export function formatDateTime(isoString, timeZone) {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "—";

  const options = {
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

export function formatDateOnly(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export function getDayLabel(dayOfWeek) {
  return DAYS_OF_WEEK.find((d) => d.value === Number(dayOfWeek))?.label ?? `Day ${dayOfWeek}`;
}

export function getBrowserTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function getTodayDateInput() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function extractApiError(err, fallback = "Something went wrong. Please try again.") {
  if (err?.response?.data?.message) {
    return err.response.data.message;
  }
  if (err?.message) {
    return err.message;
  }
  return fallback;
}
