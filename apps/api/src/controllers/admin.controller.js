import {
  getAdminOverview,
  getTherapistByIdForAdmin,
  listBookingsForAdmin,
  listTherapistsForAdmin,
  updateTherapistVerification
} from "../services/admin.service.js";
import { sendSuccess } from "../utils/apiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

export const listTherapists = asyncHandler(async (req, res) => {
  const { status, page, limit } = req.query;
  const result = await listTherapistsForAdmin({ status, page, limit });
  return sendSuccess(res, {
    statusCode: 200,
    message: "Therapists fetched successfully",
    data: result
  });
});

export const getTherapistById = asyncHandler(async (req, res) => {
  const profile = await getTherapistByIdForAdmin(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Therapist profile fetched successfully",
    data: { profile }
  });
});

export const verifyTherapist = asyncHandler(async (req, res) => {
  const profile = await updateTherapistVerification({
    therapistProfileId: req.params.id,
    adminUserId: req.user._id,
    status: req.body.status,
    notes: req.body.notes
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: `Therapist verification updated to '${profile.verificationStatus}'`,
    data: { profile }
  });
});

export const listBookings = asyncHandler(async (req, res) => {
  const result = await listBookingsForAdmin(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Platform bookings fetched successfully",
    data: result
  });
});

export const getOverview = asyncHandler(async (_req, res) => {
  const overview = await getAdminOverview();
  return sendSuccess(res, {
    statusCode: 200,
    message: "Admin overview metrics fetched successfully",
    data: overview
  });
});
