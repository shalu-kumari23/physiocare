import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { verifyToken } from "../utils/generateToken.js";

export const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required. Missing bearer token.");
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, "Authentication required. Invalid bearer token.");
  }

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      throw new ApiError(401, "Authentication token expired. Please log in again.");
    }
    throw new ApiError(401, "Invalid authentication token.");
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new ApiError(401, "Account associated with this token no longer exists.");
  }

  if (!user.isActive) {
    throw new ApiError(403, "Your account has been deactivated. Contact support.");
  }

  // Always rely on the role stored in the database, never client-supplied values.
  req.user = user;
  next();
});

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next();
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next();
  }

  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.sub);
    if (user && user.isActive) {
      req.user = user;
    }
  } catch {
    // Public route proceeds anonymously when optional token is invalid or expired.
  }

  return next();
});

export default protect;
