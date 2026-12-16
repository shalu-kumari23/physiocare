import {
  getTherapistProfileByUserId,
  getVerifiedTherapistById,
  listVerifiedTherapists,
  updateTherapistProfileByUserId
} from "../services/therapist.service.js";
import { sendSuccess } from "../utils/apiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

export const listPublicTherapists = asyncHandler(async (req, res) => {
  const result = await listVerifiedTherapists(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Verified physiotherapists fetched successfully",
    data: result
  });
});

export const getPublicTherapist = asyncHandler(async (req, res) => {
  const therapist = await getVerifiedTherapistById(req.params.therapistId);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Physiotherapist profile fetched successfully",
    data: { therapist }
  });
});

export const getMyTherapistProfile = asyncHandler(async (req, res) => {
  const profile = await getTherapistProfileByUserId(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Therapist profile fetched successfully",
    data: { profile }
  });
});

export const updateMyTherapistProfile = asyncHandler(async (req, res) => {
  const profile = await updateTherapistProfileByUserId(req.user._id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Therapist profile updated successfully",
    data: { profile }
  });
});
