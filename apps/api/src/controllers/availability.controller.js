import {
  createAvailabilityForTherapist,
  createBlockedDateForTherapist,
  deleteAvailabilityForTherapist,
  deleteBlockedDateForTherapist,
  getAvailableSlotsForTherapist,
  getMyAvailabilityForTherapist,
  getPublicAvailabilityByTherapist,
  listBlockedDatesForTherapist,
  updateAvailabilityForTherapist
} from "../services/availability.service.js";
import { sendSuccess } from "../utils/apiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

export const createAvailability = asyncHandler(async (req, res) => {
  const availability = await createAvailabilityForTherapist(
    req.user._id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: "Availability created successfully",
    data: { availability }
  });
});

export const getTherapistAvailability = asyncHandler(async (req, res) => {
  const availability = await getPublicAvailabilityByTherapist(
    req.params.therapistId
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: "Therapist availability fetched successfully",
    data: { availability }
  });
});

export const getMyAvailability = asyncHandler(async (req, res) => {
  const availability = await getMyAvailabilityForTherapist(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Your availability schedules fetched successfully",
    data: { availability }
  });
});

export const updateAvailability = asyncHandler(async (req, res) => {
  const availability = await updateAvailabilityForTherapist(
    req.user._id,
    req.params.id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: "Availability updated successfully",
    data: { availability }
  });
});

export const deleteAvailability = asyncHandler(async (req, res) => {
  const availability = await deleteAvailabilityForTherapist(
    req.user._id,
    req.params.id
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: "Availability deleted successfully",
    data: { availability }
  });
});

export const createBlockedDate = asyncHandler(async (req, res) => {
  const blockedDate = await createBlockedDateForTherapist(
    req.user._id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: "Blocked period created successfully",
    data: { blockedDate }
  });
});

export const listMyBlockedDates = asyncHandler(async (req, res) => {
  const blockedDates = await listBlockedDatesForTherapist(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Blocked periods fetched successfully",
    data: { blockedDates }
  });
});

export const deleteBlockedDate = asyncHandler(async (req, res) => {
  const blockedDate = await deleteBlockedDateForTherapist(
    req.user._id,
    req.params.id
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: "Blocked period deleted successfully",
    data: { blockedDate }
  });
});

export const getAvailableSlots = asyncHandler(async (req, res) => {
  const result = await getAvailableSlotsForTherapist({
    therapistId: req.params.therapistId,
    date: req.query.date,
    serviceId: req.query.serviceId,
    timezone: req.query.timezone
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: "Available slots calculated successfully",
    data: result
  });
});
