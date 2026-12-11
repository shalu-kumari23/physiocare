const formatterCache = new Map();

function getFormatter(timeZone) {
  if (!formatterCache.has(timeZone)) {
    formatterCache.set(
      timeZone,
      new Intl.DateTimeFormat("en-US", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        weekday: "short",
        hourCycle: "h23"
      })
    );
  }
  return formatterCache.get(timeZone);
}

const WEEKDAY_MAP = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6
};

export function isValidTimeZone(timeZone) {
  if (!timeZone || typeof timeZone !== "string") {
    return false;
  }
  try {
    Intl.DateTimeFormat(undefined, { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function getDatePartsInTimeZone(date, timeZone = "UTC") {
  const parts = getFormatter(timeZone).formatToParts(date);
  const values = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      values[part.type] = part.value;
    }
  }

  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour === "24" ? 0 : values.hour),
    minute: Number(values.minute),
    second: Number(values.second),
    dayOfWeek: WEEKDAY_MAP[values.weekday]
  };
}

export function parseDateString(dateStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() + 1 !== month ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function parseTimeToMinutes(timeStr) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeStr);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function zonedDateTimeToUtc(
  { year, month, day, hour = 0, minute = 0, second = 0, millisecond = 0 },
  timeZone = "UTC"
) {
  const targetUtcMillis = Date.UTC(year, month - 1, day, hour, minute, second, 0);
  let guess = new Date(targetUtcMillis);

  // Two iterations converge accurately even across DST transitions.
  for (let i = 0; i < 2; i += 1) {
    const parts = getDatePartsInTimeZone(guess, timeZone);
    const actualAsUtc = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
      0
    );
    const diff = targetUtcMillis - actualAsUtc;
    if (diff === 0) break;
    guess = new Date(guess.getTime() + diff);
  }

  return new Date(guess.getTime() + millisecond);
}

export function formatSlotInTimeZone(date, timeZone = "UTC") {
  const parts = getDatePartsInTimeZone(date, timeZone);
  const pad = (n) => String(n).padStart(2, "0");
  const datePart = `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
  const timePart = `${pad(parts.hour)}:${pad(parts.minute)}`;
  return {
    date: datePart,
    time: timePart,
    localDateTime: `${datePart}T${timePart}:00`
  };
}

export function getCalendarDatesOverlappingUtcRange(startUtc, endUtc, timeZone = "UTC") {
  const dates = new Map();
  // Step every 6 hours + endpoints to guarantee every local calendar day in range is captured.
  const stepMs = 6 * 60 * 60 * 1000;
  for (let ts = startUtc.getTime(); ts <= endUtc.getTime(); ts += stepMs) {
    const parts = getDatePartsInTimeZone(new Date(ts), timeZone);
    const key = `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(
      parts.day
    ).padStart(2, "0")}`;
    dates.set(key, parts);
  }
  const endParts = getDatePartsInTimeZone(endUtc, timeZone);
  const endKey = `${endParts.year}-${String(endParts.month).padStart(2, "0")}-${String(
    endParts.day
  ).padStart(2, "0")}`;
  dates.set(endKey, endParts);

  return Array.from(dates.values());
}
