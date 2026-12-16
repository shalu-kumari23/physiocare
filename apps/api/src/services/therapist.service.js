import TherapistProfile from "../models/TherapistProfile.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";

const PUBLIC_THERAPIST_FIELDS =
  "user qualification specialization yearsOfExperience clinicAddress city state consultationFee description verificationStatus verifiedAt";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listVerifiedTherapists({
  search,
  city,
  specialization,
  page = 1,
  limit = 20
}) {
  const filter = { verificationStatus: "verified" };

  if (city) {
    filter.city = { $regex: escapeRegex(city), $options: "i" };
  }

  if (specialization) {
    filter.specialization = {
      $regex: escapeRegex(specialization),
      $options: "i"
    };
  }

  if (search) {
    const safeSearch = escapeRegex(search);
    const matchingUsers = await User.find({
      role: "therapist",
      isActive: true,
      fullName: { $regex: safeSearch, $options: "i" }
    })
      .select("_id")
      .lean();
    const userIds = matchingUsers.map((u) => u._id);

    filter.$or = [
      { specialization: { $regex: safeSearch, $options: "i" } },
      { qualification: { $regex: safeSearch, $options: "i" } },
      ...(userIds.length > 0 ? [{ user: { $in: userIds } }] : [])
    ];
  }

  const skip = (page - 1) * limit;

  const [therapists, total] = await Promise.all([
    TherapistProfile.find(filter)
      .select(PUBLIC_THERAPIST_FIELDS)
      .populate("user", "fullName")
      .sort({ verifiedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    TherapistProfile.countDocuments(filter)
  ]);

  return {
    therapists,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1
    }
  };
}

export async function getVerifiedTherapistById(therapistId) {
  const profile = await TherapistProfile.findOne({
    _id: therapistId,
    verificationStatus: "verified"
  })
    .select(PUBLIC_THERAPIST_FIELDS)
    .populate("user", "fullName")
    .lean();

  if (!profile) {
    throw new ApiError(404, "Verified therapist not found.");
  }

  return profile;
}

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
