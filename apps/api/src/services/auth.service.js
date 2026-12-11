import bcrypt from "bcrypt";
import PatientProfile from "../models/PatientProfile.js";
import TherapistProfile from "../models/TherapistProfile.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import generateToken from "../utils/generateToken.js";

const SALT_ROUNDS = 12;

function sanitizeUser(userDoc) {
  return {
    id: userDoc._id,
    fullName: userDoc.fullName,
    email: userDoc.email,
    phone: userDoc.phone,
    role: userDoc.role,
    isActive: userDoc.isActive,
    lastLoginAt: userDoc.lastLoginAt,
    createdAt: userDoc.createdAt,
    updatedAt: userDoc.updatedAt
  };
}

export async function registerUser({ fullName, email, phone, password, role }) {
  const existingEmail = await User.findOne({ email });
  if (existingEmail) {
    throw new ApiError(409, "An account with this email already exists.");
  }

  const existingPhone = await User.findOne({ phone });
  if (existingPhone) {
    throw new ApiError(409, "An account with this phone number already exists.");
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await User.create({
    fullName,
    email,
    phone,
    passwordHash,
    role
  });

  try {
    if (role === "patient") {
      await PatientProfile.create({ user: user._id });
    } else if (role === "therapist") {
      await TherapistProfile.create({
        user: user._id,
        verificationStatus: "pending"
      });
    }
  } catch (err) {
    // Clean up user record if initial role profile creation fails.
    await User.deleteOne({ _id: user._id });
    throw err;
  }

  const token = generateToken(user);

  return {
    user: sanitizeUser(user),
    token
  };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select("+passwordHash");

  if (!user) {
    throw new ApiError(401, "Invalid email or password.");
  }

  if (!user.isActive) {
    throw new ApiError(403, "Your account has been deactivated. Contact support.");
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid email or password.");
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = generateToken(user);

  return {
    user: sanitizeUser(user),
    token
  };
}

export function getAuthenticatedUserSummary(userDoc) {
  return sanitizeUser(userDoc);
}
