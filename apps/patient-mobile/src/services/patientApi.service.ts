import apiClient from "./apiClient";
import type {
  AvailableSlotsResponse,
  AvailabilityRule,
  Booking,
  PaginationMeta,
  PatientProfile,
  PhysioService,
  PublicTherapist
} from "../types/api";

function cleanParams(params: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== "" && v !== undefined && v !== null
    )
  );
}

export async function getMyPatientProfile(): Promise<PatientProfile> {
  const res = await apiClient.get("/patients/me");
  return res.data.data.profile;
}

export async function updateMyPatientProfile(
  payload: Partial<PatientProfile>
): Promise<PatientProfile> {
  const res = await apiClient.put("/patients/me", payload);
  return res.data.data.profile;
}

export async function listPublicServices(params: {
  category?: string;
  therapistId?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
} = {}): Promise<{ services: PhysioService[]; pagination: PaginationMeta }> {
  const res = await apiClient.get("/services", { params: cleanParams(params) });
  return res.data.data;
}

export async function getPublicServiceById(serviceId: string): Promise<PhysioService> {
  const res = await apiClient.get(`/services/${serviceId}`);
  return res.data.data.service;
}

export async function listPublicTherapists(params: {
  search?: string;
  city?: string;
  specialization?: string;
  page?: number;
  limit?: number;
} = {}): Promise<{ therapists: PublicTherapist[]; pagination: PaginationMeta }> {
  const res = await apiClient.get("/therapists", { params: cleanParams(params) });
  return res.data.data;
}

export async function getPublicTherapistById(
  therapistId: string
): Promise<PublicTherapist> {
  const res = await apiClient.get(`/therapists/${therapistId}`);
  return res.data.data.therapist;
}

export async function listTherapistServices(
  therapistId: string
): Promise<PhysioService[]> {
  const res = await apiClient.get(`/therapists/${therapistId}/services`);
  return res.data.data.services;
}

export async function getPublicTherapistAvailability(
  therapistId: string
): Promise<AvailabilityRule[]> {
  const res = await apiClient.get(`/therapists/${therapistId}/availability`);
  return res.data.data.availability;
}

export async function getAvailableSlots(
  therapistId: string,
  params: { date: string; serviceId: string; timezone?: string }
): Promise<AvailableSlotsResponse> {
  const res = await apiClient.get(`/therapists/${therapistId}/available-slots`, {
    params: cleanParams(params)
  });
  return res.data.data;
}

export async function createBooking(payload: {
  serviceId: string;
  therapistId?: string;
  appointmentStart: string;
  timezone: string;
  patientNotes?: string;
}): Promise<Booking> {
  const res = await apiClient.post("/bookings", payload);
  return res.data.data.booking;
}

export async function listMyBookings(params: {
  status?: string;
  upcoming?: boolean;
  page?: number;
  limit?: number;
} = {}): Promise<{ bookings: Booking[]; pagination: PaginationMeta }> {
  const res = await apiClient.get("/bookings/my", {
    params: cleanParams(params)
  });
  return res.data.data;
}

export async function getBookingById(bookingId: string): Promise<Booking> {
  const res = await apiClient.get(`/bookings/${bookingId}`);
  return res.data.data.booking;
}

export async function cancelBooking(
  bookingId: string,
  reason = ""
): Promise<Booking> {
  const res = await apiClient.patch(`/bookings/${bookingId}/cancel`, {
    reason
  });
  return res.data.data.booking;
}
