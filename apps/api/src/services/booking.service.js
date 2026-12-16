import mongoose from "mongoose";
import AdminAuditLog from "../models/AdminAuditLog.js";
import Booking, { ACTIVE_BOOKING_STATUSES } from "../models/Booking.js";
import Service from "../models/Service.js";
import TherapistAvailability from "../models/TherapistAvailability.js";
import TherapistBlockedDate from "../models/TherapistBlockedDate.js";
import TherapistProfile from "../models/TherapistProfile.js";
import ApiError from "../utils/ApiError.js";
import {
  getCalendarDatesOverlappingUtcRange,
  parseTimeToMinutes,
  zonedDateTimeToUtc
} from "../utils/timezone.js";

const ALLOWED_BOOKING_TRANSITIONS = {
  requested: ["confirmed", "cancelled"],
  confirmed: ["en_route", "cancelled"],
  en_route: ["in_progress", "cancelled"],
  in_progress: ["completed"],
  completed: [],
  cancelled: []
};

const SAFE_THERAPIST_PROJECTION =
  "user qualification specialization yearsOfExperience clinicAddress city state consultationFee verificationStatus";

function findMatchingAvailabilityRule(rules, appointmentStart, appointmentEnd) {
  for (const rule of rules) {
    const startMins = parseTimeToMinutes(rule.startTime);
    const endMins = parseTimeToMinutes(rule.endTime);

    const localDates = getCalendarDatesOverlappingUtcRange(
      appointmentStart,
      appointmentEnd,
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

      if (appointmentStart >= windowStartUtc && appointmentEnd <= windowEndUtc) {
        return rule;
      }
    }
  }
  return null;
}

function isTransientTransactionError(err) {
  return (
    err?.code === 112 ||
    err?.errorLabels?.includes("TransientTransactionError") ||
    err?.errorLabels?.includes("UnknownTransactionCommitResult")
  );
}

export async function createBookingForPatient(
  patientUserId,
  { serviceId, therapistId, appointmentStart, timezone, patientNotes }
) {
  const maxAttempts = 5;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const session = await mongoose.startSession();
    try {
      let createdBooking = null;

      await session.withTransaction(async () => {
        const service = await Service.findById(serviceId).session(session);
        if (!service) {
          throw new ApiError(404, "Service not found.");
        }

        if (!service.isActive) {
          throw new ApiError(400, "This service is no longer active.");
        }

        if (therapistId && !service.therapist.equals(therapistId)) {
          throw new ApiError(
            400,
            "Service does not belong to the specified therapist."
          );
        }

        // Acquire a write lock on the therapist profile inside the transaction so
        // concurrent booking requests for the same therapist serialize safely.
        const therapist = await TherapistProfile.findByIdAndUpdate(
          service.therapist,
          { $inc: { bookingSequence: 1 } },
          { session, returnDocument: "after" }
        );

        if (!therapist) {
          throw new ApiError(404, "Therapist not found.");
        }

        if (therapist.verificationStatus !== "verified") {
          throw new ApiError(
            400,
            "Cannot book an appointment with an unverified therapist."
          );
        }

        const now = new Date();
        if (appointmentStart <= now) {
          throw new ApiError(400, "Cannot book an appointment in the past.");
        }

        const appointmentEnd = new Date(
          appointmentStart.getTime() + service.durationMinutes * 60_000
        );

        const availabilityRules = await TherapistAvailability.find({
          therapist: therapist._id,
          isActive: true
        }).session(session);

        const matchingRule = findMatchingAvailabilityRule(
          availabilityRules,
          appointmentStart,
          appointmentEnd
        );

        if (!matchingRule) {
          throw new ApiError(
            400,
            "Requested appointment time is outside the therapist's availability."
          );
        }

        const blockedOverlap = await TherapistBlockedDate.findOne({
          therapist: therapist._id,
          startDateTime: { $lt: appointmentEnd },
          endDateTime: { $gt: appointmentStart }
        }).session(session);

        if (blockedOverlap) {
          throw new ApiError(
            400,
            "Requested appointment time falls within a therapist blocked period."
          );
        }

        const bufferMinutes = matchingRule.bufferMinutes || 0;
        const candidateEndWithBuffer = new Date(
          appointmentEnd.getTime() + bufferMinutes * 60_000
        );

        // Fetch potentially overlapping active bookings (pad range for existing buffers).
        const maxBufferPaddingMs = 120 * 60_000;
        const candidateExisting = await Booking.find({
          therapist: therapist._id,
          status: { $in: ACTIVE_BOOKING_STATUSES },
          appointmentStart: { $lt: candidateEndWithBuffer },
          appointmentEnd: {
            $gt: new Date(appointmentStart.getTime() - maxBufferPaddingMs)
          }
        }).session(session);

        const hasConflict = candidateExisting.some((existing) => {
          const existingEndWithBuffer = new Date(
            existing.appointmentEnd.getTime() +
              (existing.bufferMinutes || 0) * 60_000
          );
          return (
            existing.appointmentStart < candidateEndWithBuffer &&
            existingEndWithBuffer > appointmentStart
          );
        });

        if (hasConflict) {
          throw new ApiError(409, "This time slot is already reserved.");
        }

        const [bookingDoc] = await Booking.create(
          [
            {
              patient: patientUserId,
              therapist: therapist._id,
              service: service._id,
              serviceSnapshot: {
                name: service.name,
                description: service.description,
                category: service.category,
                durationMinutes: service.durationMinutes,
                price: service.price,
                currency: service.currency
              },
              appointmentStart,
              appointmentEnd,
              bufferMinutes,
              timezone: timezone || matchingRule.timezone || "UTC",
              status: "requested",
              patientNotes,
              statusHistory: [
                {
                  status: "requested",
                  changedBy: patientUserId,
                  note: "Appointment requested by patient",
                  changedAt: now
                }
              ]
            }
          ],
          { session }
        );

        createdBooking = bookingDoc;
      });

      await createdBooking.populate([
        { path: "patient", select: "fullName email phone" },
        {
          path: "therapist",
          select: SAFE_THERAPIST_PROJECTION,
          populate: { path: "user", select: "fullName" }
        }
      ]);

      return createdBooking;
    } catch (err) {
      if (isTransientTransactionError(err) && attempt < maxAttempts) {
        continue;
      }
      throw err;
    } finally {
      await session.endSession();
    }
  }

  throw new ApiError(409, "Could not complete booking due to concurrent requests.");
}

export async function listBookingsForUser(
  user,
  { status, upcoming, page = 1, limit = 20 }
) {
  const filter = {};

  if (user.role === "patient") {
    filter.patient = user._id;
  } else if (user.role === "therapist") {
    const therapist = await TherapistProfile.findOne({ user: user._id });
    if (!therapist) {
      throw new ApiError(404, "Therapist profile not found.");
    }
    filter.therapist = therapist._id;
  } else {
    throw new ApiError(403, "Forbidden.");
  }

  if (status) {
    filter.status = status;
  }

  if (upcoming === true) {
    filter.appointmentStart = { $gte: new Date() };
  } else if (upcoming === false) {
    filter.appointmentStart = { $lt: new Date() };
  }

  const skip = (page - 1) * limit;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate("patient", "fullName email phone")
      .populate({
        path: "therapist",
        select: SAFE_THERAPIST_PROJECTION,
        populate: { path: "user", select: "fullName" }
      })
      .sort({ appointmentStart: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter)
  ]);

  return {
    bookings,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1
    }
  };
}

export async function getBookingByIdForActor(bookingId, actor) {
  const booking = await Booking.findById(bookingId)
    .populate("patient", "fullName email phone")
    .populate({
      path: "therapist",
      select: SAFE_THERAPIST_PROJECTION,
      populate: { path: "user", select: "fullName" }
    });

  if (!booking) {
    throw new ApiError(404, "Booking not found.");
  }

  if (actor.role === "patient") {
    if (!booking.patient._id.equals(actor._id)) {
      throw new ApiError(403, "Forbidden. You can only view your own bookings.");
    }
  } else if (actor.role === "therapist") {
    const therapist = await TherapistProfile.findOne({ user: actor._id });
    if (!therapist || !booking.therapist._id.equals(therapist._id)) {
      throw new ApiError(
        403,
        "Forbidden. You can only view bookings assigned to you."
      );
    }
  } else if (actor.role !== "admin") {
    throw new ApiError(403, "Forbidden.");
  }

  return booking;
}

export async function updateBookingStatusByTherapist(
  bookingId,
  therapistUserId,
  { status, note = "" }
) {
  const therapist = await TherapistProfile.findOne({ user: therapistUserId });
  if (!therapist) {
    throw new ApiError(404, "Therapist profile not found.");
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(404, "Booking not found.");
  }

  if (!booking.therapist.equals(therapist._id)) {
    throw new ApiError(
      403,
      "Forbidden. You can only update bookings assigned to you."
    );
  }

  const currentStatus = booking.status;
  const allowedNext = ALLOWED_BOOKING_TRANSITIONS[currentStatus] || [];

  if (!allowedNext.includes(status) || status === "cancelled") {
    throw new ApiError(
      400,
      `Invalid booking status transition from '${currentStatus}' to '${status}'.`
    );
  }

  const now = new Date();
  booking.status = status;

  if (status === "confirmed") booking.confirmedAt = now;
  if (status === "en_route") booking.enRouteAt = now;
  if (status === "in_progress") booking.startedAt = now;
  if (status === "completed") booking.completedAt = now;

  booking.statusHistory.push({
    status,
    changedBy: therapistUserId,
    note,
    changedAt: now
  });

  await booking.save();

  await booking.populate([
    { path: "patient", select: "fullName email phone" },
    {
      path: "therapist",
      select: SAFE_THERAPIST_PROJECTION,
      populate: { path: "user", select: "fullName" }
    }
  ]);

  return booking;
}

export async function cancelBookingByActor(bookingId, actor, reason = "") {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(404, "Booking not found.");
  }

  if (actor.role === "patient") {
    if (!booking.patient.equals(actor._id)) {
      throw new ApiError(403, "Forbidden. You can only cancel your own bookings.");
    }
  } else if (actor.role === "therapist") {
    const therapist = await TherapistProfile.findOne({ user: actor._id });
    if (!therapist || !booking.therapist.equals(therapist._id)) {
      throw new ApiError(
        403,
        "Forbidden. You can only cancel bookings assigned to you."
      );
    }
  } else if (actor.role !== "admin") {
    throw new ApiError(403, "Forbidden.");
  }

  const currentStatus = booking.status;
  if (currentStatus === "completed" || currentStatus === "cancelled") {
    throw new ApiError(
      400,
      `Cannot cancel a booking that is already '${currentStatus}'.`
    );
  }

  if (currentStatus === "in_progress") {
    throw new ApiError(400, "Cannot cancel an in-progress appointment.");
  }

  // En-route cancellation is permitted only as an exceptional admin override with a reason.
  if (currentStatus === "en_route") {
    if (actor.role !== "admin") {
      throw new ApiError(
        400,
        "Cannot cancel a booking once the physiotherapist is already en_route."
      );
    }
    if (!reason) {
      throw new ApiError(
        400,
        "A cancellation reason is required for cancelling an en_route booking."
      );
    }
  }

  const now = new Date();
  booking.status = "cancelled";
  booking.cancelledAt = now;
  booking.cancelledBy = actor._id;
  booking.cancellationReason = reason;
  booking.statusHistory.push({
    status: "cancelled",
    changedBy: actor._id,
    note: reason || `Cancelled by ${actor.role}`,
    changedAt: now
  });

  await booking.save();

  if (actor.role === "admin") {
    await AdminAuditLog.create({
      adminUser: actor._id,
      action: "BOOKING_CANCELLED_BY_ADMIN",
      targetEntityType: "booking",
      targetEntityId: booking._id,
      details: {
        previousStatus: currentStatus,
        reason
      }
    });
  }

  await booking.populate([
    { path: "patient", select: "fullName email phone" },
    {
      path: "therapist",
      select: SAFE_THERAPIST_PROJECTION,
      populate: { path: "user", select: "fullName" }
    }
  ]);

  return booking;
}
