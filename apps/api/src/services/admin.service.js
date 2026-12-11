import AdminAuditLog from "../models/AdminAuditLog.js";
import Booking from "../models/Booking.js";
import TherapistProfile from "../models/TherapistProfile.js";
import ApiError from "../utils/ApiError.js";

const ALLOWED_TRANSITIONS = {
  pending: ["under_review", "verified", "rejected"],
  under_review: ["verified", "rejected"],
  rejected: ["under_review", "verified"],
  verified: ["under_review", "rejected"]
};

export async function listTherapistsForAdmin({ status, page = 1, limit = 20 }) {
  const filter = {};
  if (status) {
    filter.verificationStatus = status;
  }

  const skip = (page - 1) * limit;

  const [therapists, total] = await Promise.all([
    TherapistProfile.find(filter)
      .populate("user", "fullName email phone role isActive createdAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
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

export async function getTherapistByIdForAdmin(therapistProfileId) {
  const profile = await TherapistProfile.findById(therapistProfileId)
    .populate("user", "fullName email phone role isActive lastLoginAt createdAt")
    .populate("verifiedBy", "fullName email");

  if (!profile) {
    throw new ApiError(404, "Therapist profile not found.");
  }

  return profile;
}

export async function updateTherapistVerification({
  therapistProfileId,
  adminUserId,
  status,
  notes = ""
}) {
  const profile = await TherapistProfile.findById(therapistProfileId);

  if (!profile) {
    throw new ApiError(404, "Therapist profile not found.");
  }

  const currentStatus = profile.verificationStatus;

  if (currentStatus === status) {
    throw new ApiError(
      400,
      `Therapist profile is already in '${currentStatus}' status.`
    );
  }

  const allowedNext = ALLOWED_TRANSITIONS[currentStatus] || [];
  if (!allowedNext.includes(status)) {
    throw new ApiError(
      400,
      `Invalid status transition from '${currentStatus}' to '${status}'.`
    );
  }

  const now = new Date();
  profile.verificationStatus = status;
  profile.verificationNotes = notes;

  if (status === "verified") {
    profile.verifiedAt = now;
    profile.verifiedBy = adminUserId;
  } else {
    profile.verifiedAt = null;
    profile.verifiedBy = null;
  }

  profile.verificationHistory.push({
    status,
    notes,
    changedBy: adminUserId,
    changedAt: now
  });

  await profile.save();

  await AdminAuditLog.create({
    adminUser: adminUserId,
    action: `THERAPIST_VERIFICATION_${status.toUpperCase()}`,
    targetEntityType: "therapist_profile",
    targetEntityId: profile._id,
    details: {
      previousStatus: currentStatus,
      newStatus: status,
      notes
    }
  });

  await profile.populate("user", "fullName email phone role isActive");
  await profile.populate("verifiedBy", "fullName email");

  return profile;
}

export async function listBookingsForAdmin({ status, therapistId, page = 1, limit = 20 }) {
  const filter = {};
  if (status) filter.status = status;
  if (therapistId) filter.therapist = therapistId;

  const skip = (page - 1) * limit;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate("patient", "fullName email phone")
      .populate({
        path: "therapist",
        select: "user qualification specialization city state verificationStatus",
        populate: { path: "user", select: "fullName email" }
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter)
  ]);

  return {
    bookings,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1
    }
  };
}
