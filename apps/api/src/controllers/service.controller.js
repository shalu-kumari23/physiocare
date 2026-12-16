import {
  createServiceForTherapist,
  deleteServiceForTherapist,
  getServiceById,
  listMyServicesForTherapist,
  listPublicServices,
  listServicesByTherapist,
  updateServiceForTherapist
} from "../services/service.service.js";
import { sendSuccess } from "../utils/apiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

export const createService = asyncHandler(async (req, res) => {
  const service = await createServiceForTherapist(req.user._id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: "Service created successfully",
    data: { service }
  });
});

export const listServices = asyncHandler(async (req, res) => {
  const result = await listPublicServices(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Services fetched successfully",
    data: result
  });
});

export const getService = asyncHandler(async (req, res) => {
  const service = await getServiceById(req.params.id, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Service fetched successfully",
    data: { service }
  });
});

export const listTherapistServices = asyncHandler(async (req, res) => {
  const services = await listServicesByTherapist(req.params.therapistId);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Therapist services fetched successfully",
    data: { services }
  });
});

export const listMyServices = asyncHandler(async (req, res) => {
  const services = await listMyServicesForTherapist(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Your services fetched successfully",
    data: { services }
  });
});

export const updateService = asyncHandler(async (req, res) => {
  const service = await updateServiceForTherapist(
    req.user._id,
    req.params.id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: "Service updated successfully",
    data: { service }
  });
});

export const deleteService = asyncHandler(async (req, res) => {
  const service = await deleteServiceForTherapist(req.user._id, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Service deactivated successfully",
    data: { service }
  });
});
