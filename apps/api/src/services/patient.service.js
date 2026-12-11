import PatientProfile from "../models/PatientProfile.js";
import ApiError from "../utils/ApiError.js";

export async function getPatientProfileByUserId(userId) {
  const profile = await PatientProfile.findOne({ user: userId }).populate(
    "user",
    "fullName email phone role isActive"
  );

  if (!profile) {
    throw new ApiError(404, "Patient profile not found.");
  }

  return profile;
}

export async function updatePatientProfileByUserId(userId, updates) {
  const profile = await PatientProfile.findOne({ user: userId });

  if (!profile) {
    throw new ApiError(404, "Patient profile not found.");
  }

  const allowedFields = [
    "dateOfBirth",
    "gender",
    "address",
    "city",
    "state",
    "emergencyContact",
    "medicalHistory"
  ];

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      if (field === "emergencyContact" && updates.emergencyContact) {
        profile.emergencyContact = {
          name: updates.emergencyContact.name ?? profile.emergencyContact?.name ?? "",
          relationship:
            updates.emergencyContact.relationship ??
            profile.emergencyContact?.relationship ??
            "",
          phone: updates.emergencyContact.phone ?? profile.emergencyContact?.phone ?? ""
        };
      } else {
        profile[field] = updates[field];
      }
    }
  }

  await profile.save();
  await profile.populate("user", "fullName email phone role isActive");

  return profile;
}
