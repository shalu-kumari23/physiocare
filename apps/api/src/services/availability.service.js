import Booking, { ACTIVE_BOOKING_STATUSES } from "../models/Booking.js";
import Service from "../models/Service.js";
import TherapistAvailability from "../models/TherapistAvailability.js";
import TherapistBlockedDate from "../models/TherapistBlockedDate.js";
import TherapistProfile from "../models/TherapistProfile.js";
import ApiError from "../utils/ApiError.js";
import {
  formatSlotInTimeZone,
  getCalendarDatesOverlappingUtcRange,
  parseDateString,
  parseTimeToMinutes,
  zonedDateTimeToUtc
} from "../utils/timezone.js";

async function getTherapistProfileForUser(userId) {
  const profile = await TherapistProfile.findOne({ user: userId });
  if (!profile) {
    throw new ApiError(404, "Therapist profile not found.");
  }
  return profile;
}

async function ensureNoOverlappingAvailability({
  therapistId,
  dayOfWeek,
  startTime,
  endTime,
  excludeId = null
}) {
  const newStart = parseTimeToMinutes(startTime);
  const newEnd = parseTimeToMinutes(endTime);

  const query = {
    therapist: therapistId,
    dayOfWeek,
    isActive: true
  };
  if (excludeId) {
    query._id = { $ne: excludeId };
  }

  const existingRules = await TherapistAvailability.find(query);
  for (const rule of existingRules) {
    const existingStart = parseTimeToMinutes(rule.startTime);
    const existingEnd = parseTimeToMinutes(rule.endTime);

    if (newStart < existingEnd && newEnd > existingStart) {
      throw new ApiError(
        409,
        "Availability window overlaps with an existing schedule for this day."
      );
    }
  }
}

export async function createAvailabilityForTherapist(userId, payload) {
  const therapist = await getTherapistProfileForUser(userId);

  if (payload.isActive !== false) {
    await ensureNoOverlappingAvailability({
      therapistId: therapist._id,
      dayOfWeek: payload.dayOfWeek,
      startTime: payload.startTime,
      endTime: payload.endTime
    });
  }

  const availability = await TherapistAvailability.create({
    therapist: therapist._id,
    dayOfWeek: payload.dayOfWeek,
    startTime: payload.startTime,
    endTime: payload.endTime,
    slotDurationMinutes: payload.slotDurationMinutes,
    bufferMinutes: payload.bufferMinutes,
    timezone: payload.timezone,
    isActive: payload.isActive
  });

  return availability;
}

export async function getPublicAvailabilityByTherapist(therapistId) {
  const therapist = await TherapistProfile.findById(therapistId).select(
    "verificationStatus"
  );

  if (!therapist || therapist.verificationStatus !== "verified") {
    throw new ApiError(404, "Verified therapist not found.");
  }

  return TherapistAvailability.find({
    therapist: therapistId,
    isActive: true
  })
    .select(
      "therapist dayOfWeek startTime endTime slotDurationMinutes bufferMinutes timezone isActive"
    )
    .sort({ dayOfWeek: 1, startTime: 1 });
}

export async function getMyAvailabilityForTherapist(userId) {
  const therapist = await getTherapistProfileForUser(userId);
  return TherapistAvailability.find({ therapist: therapist._id }).sort({
    dayOfWeek: 1,
    startTime: 1
  });
}

export async function updateAvailabilityForTherapist(userId, availabilityId, updates) {
  const therapist = await getTherapistProfileForUser(userId);
  const availability = await TherapistAvailability.findById(availabilityId);

  if (!availability) {
    throw new ApiError(404, "Availability schedule not found.");
  }

  if (!availability.therapist.equals(therapist._id)) {
    throw new ApiError(
      403,
      "Forbidden. You can only modify your own availability."
    );
  }

  const nextDayOfWeek = updates.dayOfWeek ?? availability.dayOfWeek;
  const nextStartTime = updates.startTime ?? availability.startTime;
  const nextEndTime = updates.endTime ?? availability.endTime;
  const nextIsActive = updates.isActive ?? availability.isActive;

  const startMins = parseTimeToMinutes(nextStartTime);
  const endMins = parseTimeToMinutes(nextEndTime);
  if (endMins <= startMins) {
    throw new ApiError(400, "endTime must be strictly after startTime");
  }

  if (nextIsActive) {
    await ensureNoOverlappingAvailability({
      therapistId: therapist._id,
      dayOfWeek: nextDayOfWeek,
      startTime: nextStartTime,
      endTime: nextEndTime,
      excludeId: availability._id
    });
  }

  const allowedFields = [
    "dayOfWeek",
    "startTime",
    "endTime",
    "slotDurationMinutes",
    "bufferMinutes",
    "timezone",
    "isActive"
  ];

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      availability[field] = updates[field];
    }
  }

  await availability.save();
  return availability;
}

export async function deleteAvailabilityForTherapist(userId, availabilityId) {
  const therapist = await getTherapistProfileForUser(userId);
  const availability = await TherapistAvailability.findById(availabilityId);

  if (!availability) {
    throw new ApiError(404, "Availability schedule not found.");
  }

  if (!availability.therapist.equals(therapist._id)) {
    throw new ApiError(
      403,
      "Forbidden. You can only delete your own availability."
    );
  }

  await TherapistAvailability.deleteOne({ _id: availability._id });
  return availability;
}

export async function createBlockedDateForTherapist(userId, payload) {
  const therapist = await getTherapistProfileForUser(userId);

  const blocked = await TherapistBlockedDate.create({
    therapist: therapist._id,
    startDateTime: payload.startDateTime,
    endDateTime: payload.endDateTime,
    reason: payload.reason
  });

  return blocked;
}

export async function listBlockedDatesForTherapist(userId) {
  const therapist = await getTherapistProfileForUser(userId);
  return TherapistBlockedDate.find({ therapist: therapist._id }).sort({
    startDateTime: 1
  });
}

export async function deleteBlockedDateForTherapist(userId, blockedDateId) {
  const therapist = await getTherapistProfileForUser(userId);
  const blocked = await TherapistBlockedDate.findById(blockedDateId);

  if (!blocked) {
    throw new ApiError(404, "Blocked period not found.");
  }

  if (!blocked.therapist.equals(therapist._id)) {
    throw new ApiError(
      403,
      "Forbidden. You can only delete your own blocked periods."
    );
  }

  await TherapistBlockedDate.deleteOne({ _id: blocked._id });
  return blocked;
}

export async function getAvailableSlotsForTherapist({
  therapistId,
  date,
  serviceId,
  timezone
}) {
  const therapist = await TherapistProfile.findById(therapistId).select(
    "verificationStatus"
  );

  if (!therapist) {
    throw new ApiError(404, "Therapist not found.");
  }

  if (therapist.verificationStatus !== "verified") {
    throw new ApiError(400, "Therapist is not verified for bookings.");
  }

  const service = await Service.findById(serviceId);
  if (!service || !service.therapist.equals(therapist._id) || !service.isActive) {
    throw new ApiError(404, "Active service not found for this therapist.");
  }

  const rules = await TherapistAvailability.find({
    therapist: therapist._id,
    isActive: true
  }).sort({ dayOfWeek: 1, startTime: 1 });

  const requestedTimezone = timezone || rules[0]?.timezone || "UTC";
  const parsedDate = parseDateString(date);
  if (!parsedDate) {
    throw new ApiError(400, "Invalid date parameter.");
  }

  if (rules.length === 0) {
    return {
      therapistId,
      serviceId,
      date,
      timezone: requestedTimezone,
      durationMinutes: service.durationMinutes,
      slots: []
    };
  }

  const dayStartUtc = zonedDateTimeToUtc(
    { ...parsedDate, hour: 0, minute: 0, second: 0, millisecond: 0 },
    requestedTimezone
  );
  const dayEndUtc = zonedDateTimeToUtc(
    { ...parsedDate, hour: 23, minute: 59, second: 59, millisecond: 999 },
    requestedTimezone
  );

  // Pad query range by 4 hours so buffer intervals near midnight edges are captured.
  const searchPaddingMs = 4 * 60 * 60 * 1000;
  const rangeStart = new Date(dayStartUtc.getTime() - searchPaddingMs);
  const rangeEnd = new Date(dayEndUtc.getTime() + searchPaddingMs);

  const [blockedPeriods, activeBookings] = await Promise.all([
    TherapistBlockedDate.find({
      therapist: therapist._id,
      startDateTime: { $lt: rangeEnd },
      endDateTime: { $gt: rangeStart }
    }),
    Booking.find({
      therapist: therapist._id,
      status: { $in: ACTIVE_BOOKING_STATUSES },
      appointmentStart: { $lt: rangeEnd },
      appointmentEnd: { $gt: rangeStart }
    }).select("appointmentStart appointmentEnd bufferMinutes")
  ]);

  const now = new Date();
  const durationMs = service.durationMinutes * 60_000;
  const candidateSlots = [];
  const seenStartIso = new Set();

  for (const rule of rules) {
    const startMins = parseTimeToMinutes(rule.startTime);
    const endMins = parseTimeToMinutes(rule.endTime);
    const bufferMs = (rule.bufferMinutes || 0) * 60_000;

    const localDates = getCalendarDatesOverlappingUtcRange(
      dayStartUtc,
      dayEndUtc,
      rule.timezone
    );

    for (const localDate of localDates) {
      if (localDate.dayOfWeek !== rule.dayOfWeek) {
        continue;
      }

      const windowStartUtc = zonedDateTimeToUtc(
        {
          year: localDate.year,
          month: localDate.month,
          day: localDate.day,
          hour: Math.floor(startMins / 60),
          minute: startMins % 60
        },
        rule.timezone
      );

      const windowEndUtc = zonedDateTimeToUtc(
        {
          year: localDate.year,
          month: localDate.month,
          day: localDate.day,
          hour: Math.floor(endMins / 60),
          minute: endMins % 60
        },
        rule.timezone
      );

      let cursorMs = windowStartUtc.getTime();
      const windowEndMs = windowEndUtc.getTime();

      while (cursorMs + durationMs <= windowEndMs) {
        const slotStart = new Date(cursorMs);
        const slotEnd = new Date(cursorMs + durationMs);
        const slotEndWithBuffer = new Date(slotEnd.getTime() + bufferMs);

        cursorMs = slotEnd.getTime() + bufferMs;

        if (slotStart < dayStartUtc || slotStart > dayEndUtc) {
          continue;
        }

        if (slotStart <= now) {
          continue;
        }

        const isBlocked = blockedPeriods.some(
          (block) => block.startDateTime < slotEnd && block.endDateTime > slotStart
        );
        if (isBlocked) {
          continue;
        }

        const hasBookingConflict = activeBookings.some((booking) => {
          const bookingEndWithBuffer = new Date(
            booking.appointmentEnd.getTime() + (booking.bufferMinutes || 0) * 60_000
          );
          return (
            booking.appointmentStart < slotEndWithBuffer &&
            bookingEndWithBuffer > slotStart
          );
        });

        if (hasBookingConflict) {
          continue;
        }

        const startIso = slotStart.toISOString();
        if (!seenStartIso.has(startIso)) {
          seenStartIso.add(startIso);
          const localStart = formatSlotInTimeZone(slotStart, requestedTimezone);
          const localEnd = formatSlotInTimeZone(slotEnd, requestedTimezone);

          candidateSlots.push({
            startTimeUtc: startIso,
            endTimeUtc: slotEnd.toISOString(),
            startTimeLocal: localStart.localDateTime,
            endTimeLocal: localEnd.localDateTime,
            dateLocal: localStart.date,
            timezone: requestedTimezone
          });
        }
      }
    }
  }

  candidateSlots.sort((a, b) => a.startTimeUtc.localeCompare(b.startTimeUtc));

  return {
    therapistId,
    serviceId,
    date,
    timezone: requestedTimezone,
    durationMinutes: service.durationMinutes,
    slots: candidateSlots
  };
}
