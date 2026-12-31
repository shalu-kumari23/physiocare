import { DAYS_OF_WEEK } from "../constants/domain";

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

export function formatDateOnly(isoString?: string | null): string {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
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

export function getTodayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function buildUpcomingDates(days = 14): { dateStr: string; dayShort: string; dayNum: string; monthShort: string }[] {
  const result = [];
  const base = new Date();
  for (let i = 0; i < days; i += 1) {
    const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const d = String(dt.getDate()).padStart(2, "0");
    result.push({
      dateStr: `${y}-${m}-${d}`,
      dayShort: dt.toLocaleDateString("en-US", { weekday: "short" }),
      dayNum: d,
      monthShort: dt.toLocaleDateString("en-US", { month: "short" })
    });
  }
  return result;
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
