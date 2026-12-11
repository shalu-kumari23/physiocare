import TherapistProfile from "../models/TherapistProfile.js";
import ApiError from "../utils/ApiError.js";

export async function getTherapistProfileByUserId(userId) {
  const profile = await TherapistProfile.findOne({ user: userId }).populate(
    "user",
    "fullName email phone role isActive"
  );

  if (!profile) {
    throw new ApiError(404, "Therapist profile not found.");
  }

  return profile;
}

export async function updateTherapistProfileByUserId(userId, updates) {
  const profile = await TherapistProfile.findOne({ user: userId });

  if (!profile) {
    throw new ApiError(404, "Therapist profile not found.");
  }

  const allowedFields = [
    "qualification",
    "specialization",
    "yearsOfExperience",
    "licenseNumber",
    "clinicAddress",
    "city",
    "state",
    "consultationFee",
    "description"
  ];

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      profile[field] = updates[field];
    }
  }

  await profile.save();
  await profile.populate("user", "fullName email phone role isActive");

  return profile;
}
