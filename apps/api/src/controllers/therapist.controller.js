import {
  getTherapistProfileByUserId,
  updateTherapistProfileByUserId
} from "../services/therapist.service.js";
import { sendSuccess } from "../utils/apiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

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
