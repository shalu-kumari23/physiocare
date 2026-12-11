import {
  cancelBookingByActor,
  createBookingForPatient,
  getBookingByIdForActor,
  listBookingsForUser,
  updateBookingStatusByTherapist
} from "../services/booking.service.js";
import { sendSuccess } from "../utils/apiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

export const createBooking = asyncHandler(async (req, res) => {
  const booking = await createBookingForPatient(req.user._id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: "Booking requested successfully",
    data: { booking }
  });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const result = await listBookingsForUser(req.user, req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Bookings fetched successfully",
    data: result
  });
});

export const getBookingById = asyncHandler(async (req, res) => {
  const booking = await getBookingByIdForActor(req.params.id, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Booking fetched successfully",
    data: { booking }
  });
});

export const confirmBooking = asyncHandler(async (req, res) => {
  const booking = await updateBookingStatusByTherapist(
    req.params.id,
    req.user._id,
    {
      status: "confirmed",
      note: req.body?.note || "Confirmed by therapist"
    }
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: "Booking confirmed successfully",
    data: { booking }
  });
});

export const updateBookingStatus = asyncHandler(async (req, res) => {
  const booking = await updateBookingStatusByTherapist(
    req.params.id,
    req.user._id,
    {
      status: req.body.status,
      note: req.body.note
    }
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: `Booking status updated to '${booking.status}'`,
    data: { booking }
  });
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await cancelBookingByActor(
    req.params.id,
    req.user,
    req.body?.reason || ""
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: "Booking cancelled successfully",
    data: { booking }
  });
});
