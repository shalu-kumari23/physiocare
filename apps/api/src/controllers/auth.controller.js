import {
  getAuthenticatedUserSummary,
  loginUser,
  registerUser
} from "../services/auth.service.js";
import { sendSuccess } from "../utils/apiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

export const register = asyncHandler(async (req, res) => {
  const result = await registerUser(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: "Registration successful",
    data: result
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Login successful",
    data: result
  });
});

export const logout = asyncHandler(async (_req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: "Logged out successfully",
    data: {}
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = getAuthenticatedUserSummary(req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Authenticated user fetched successfully",
    data: { user }
  });
});
