import Service from "../models/Service.js";
import TherapistProfile from "../models/TherapistProfile.js";
import ApiError from "../utils/ApiError.js";

const PUBLIC_THERAPIST_FIELDS =
  "user qualification specialization yearsOfExperience clinicAddress city state consultationFee description verificationStatus";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function getTherapistProfileForUser(userId) {
  const profile = await TherapistProfile.findOne({ user: userId });
  if (!profile) {
    throw new ApiError(404, "Therapist profile not found.");
  }
  return profile;
}

export async function createServiceForTherapist(userId, payload) {
  const therapist = await getTherapistProfileForUser(userId);

  if (therapist.verificationStatus !== "verified") {
    throw new ApiError(
      403,
      "Only verified physiotherapists can publish services."
    );
  }

  const service = await Service.create({
    therapist: therapist._id,
    name: payload.name,
    description: payload.description,
    category: payload.category,
    durationMinutes: payload.durationMinutes,
    price: payload.price,
    currency: payload.currency,
    isActive: payload.isActive
  });

  await service.populate({
    path: "therapist",
    select: PUBLIC_THERAPIST_FIELDS,
    populate: { path: "user", select: "fullName" }
  });

  return service;
}

export async function listPublicServices({
  category,
  therapistId,
  city,
  minPrice,
  maxPrice,
  page = 1,
  limit = 20
}) {
  const therapistFilter = { verificationStatus: "verified" };
  if (therapistId) {
    therapistFilter._id = therapistId;
  }
  if (city) {
    therapistFilter.city = { $regex: escapeRegex(city), $options: "i" };
  }

  const verifiedTherapists = await TherapistProfile.find(therapistFilter).select("_id");
  const verifiedIds = verifiedTherapists.map((t) => t._id);

  if (verifiedIds.length === 0) {
    return {
      services: [],
      pagination: { page, limit, total: 0, totalPages: 1 }
    };
  }

  const serviceFilter = {
    isActive: true,
    therapist: { $in: verifiedIds }
  };

  if (category) {
    serviceFilter.category = { $regex: escapeRegex(category), $options: "i" };
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    serviceFilter.price = {};
    if (minPrice !== undefined) serviceFilter.price.$gte = minPrice;
    if (maxPrice !== undefined) serviceFilter.price.$lte = maxPrice;
  }

  const skip = (page - 1) * limit;

  const [services, total] = await Promise.all([
    Service.find(serviceFilter)
      .populate({
        path: "therapist",
        select: PUBLIC_THERAPIST_FIELDS,
        populate: { path: "user", select: "fullName" }
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Service.countDocuments(serviceFilter)
  ]);

  return {
    services,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1
    }
  };
}

export async function getServiceById(serviceId, requester = null) {
  const service = await Service.findById(serviceId).populate({
    path: "therapist",
    select: PUBLIC_THERAPIST_FIELDS,
    populate: { path: "user", select: "fullName" }
  });

  if (!service) {
    throw new ApiError(404, "Service not found.");
  }

  const isPubliclyVisible =
    service.isActive && service.therapist?.verificationStatus === "verified";

  if (!isPubliclyVisible) {
    const isAdmin = requester?.role === "admin";
    const isOwner =
      requester?.role === "therapist" &&
      service.therapist?.user?._id?.equals(requester._id);

    if (!isAdmin && !isOwner) {
      throw new ApiError(404, "Service not found.");
    }
  }

  return service;
}

export async function listServicesByTherapist(therapistId) {
  const therapist = await TherapistProfile.findById(therapistId).select(
    "verificationStatus"
  );

  if (!therapist || therapist.verificationStatus !== "verified") {
    throw new ApiError(404, "Verified therapist not found.");
  }

  const services = await Service.find({
    therapist: therapistId,
    isActive: true
  }).sort({ createdAt: -1 });

  return services;
}

export async function listMyServicesForTherapist(userId) {
  const therapist = await getTherapistProfileForUser(userId);
  return Service.find({ therapist: therapist._id }).sort({ createdAt: -1 });
}

export async function updateServiceForTherapist(userId, serviceId, updates) {
  const therapist = await getTherapistProfileForUser(userId);
  const service = await Service.findById(serviceId);

  if (!service) {
    throw new ApiError(404, "Service not found.");
  }

  if (!service.therapist.equals(therapist._id)) {
    throw new ApiError(403, "Forbidden. You can only modify your own services.");
  }

  if (updates.isActive === true && therapist.verificationStatus !== "verified") {
    throw new ApiError(
      403,
      "Only verified physiotherapists can activate services."
    );
  }

  const allowedFields = [
    "name",
    "description",
    "category",
    "durationMinutes",
    "price",
    "currency",
    "isActive"
  ];

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      service[field] = updates[field];
    }
  }

  await service.save();

  await service.populate({
    path: "therapist",
    select: PUBLIC_THERAPIST_FIELDS,
    populate: { path: "user", select: "fullName" }
  });

  return service;
}

export async function deleteServiceForTherapist(userId, serviceId) {
  const therapist = await getTherapistProfileForUser(userId);
  const service = await Service.findById(serviceId);

  if (!service) {
    throw new ApiError(404, "Service not found.");
  }

  if (!service.therapist.equals(therapist._id)) {
    throw new ApiError(403, "Forbidden. You can only delete your own services.");
  }

  // Soft deactivate to preserve service snapshot & references for existing bookings.
  service.isActive = false;
  await service.save();

  return service;
}
