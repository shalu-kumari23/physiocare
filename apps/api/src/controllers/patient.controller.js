import {
  getPatientProfileByUserId,
  updatePatientProfileByUserId
} from "../services/patient.service.js";
import { sendSuccess } from "../utils/apiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

export const getMyPatientProfile = asyncHandler(async (req, res) => {
  const profile = await getPatientProfileByUserId(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Patient profile fetched successfully",
    data: { profile }
  });
});

export const updateMyPatientProfile = asyncHandler(async (req, res) => {
  const profile = await updatePatientProfileByUserId(req.user._id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Patient profile updated successfully",
    data: { profile }
  });
});
