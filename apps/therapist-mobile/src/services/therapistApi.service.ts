import apiClient from "./apiClient";
import type {
  AvailabilityRule,
  BlockedDateRange,
  Booking,
  PhysioService,
  TherapistProfile
} from "../types/api";

function cleanParams(params: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== "" && v !== undefined && v !== null
    )
  );
}

export async function getMyTherapistProfile(): Promise<TherapistProfile> {
  const res = await apiClient.get("/therapists/me");
  return res.data.data.profile;
}

export async function updateMyTherapistProfile(
  payload: Partial<TherapistProfile>
): Promise<TherapistProfile> {
  const res = await apiClient.put("/therapists/me", payload);
  return res.data.data.profile;
}

export async function listMyServices(): Promise<PhysioService[]> {
  const res = await apiClient.get("/therapists/me/services");
  return res.data.data.services;
}

export async function createService(payload: {
  name: string;
  category: string;
  description?: string;
  durationMinutes: number;
  price: number;
  currency: string;
}): Promise<PhysioService> {
  const res = await apiClient.post("/services", payload);
  return res.data.data.service;
}

export async function updateService(
  serviceId: string,
  payload: Partial<{
    name: string;
    category: string;
    description: string;
    durationMinutes: number;
    price: number;
    currency: string;
    isActive: boolean;
  }>
): Promise<PhysioService> {
  const res = await apiClient.put(`/services/${serviceId}`, payload);
  return res.data.data.service;
}

export async function deactivateService(serviceId: string): Promise<PhysioService> {
  const res = await apiClient.delete(`/services/${serviceId}`);
  return res.data.data.service;
}

export async function getMyAvailability(): Promise<AvailabilityRule[]> {
  const res = await apiClient.get("/therapists/me/availability");
  return res.data.data.availability;
}

export async function createAvailability(payload: {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  bufferMinutes: number;
  timezone: string;
  isActive?: boolean;
}): Promise<AvailabilityRule> {
  const res = await apiClient.post("/therapists/me/availability", payload);
  return res.data.data.availability;
}

export async function updateAvailability(
  id: string,
  payload: Partial<{
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    slotDurationMinutes: number;
    bufferMinutes: number;
    timezone: string;
    isActive: boolean;
  }>
): Promise<AvailabilityRule> {
  const res = await apiClient.put(`/therapists/me/availability/${id}`, payload);
  return res.data.data.availability;
}

export async function deleteAvailability(id: string): Promise<AvailabilityRule> {
  const res = await apiClient.delete(`/therapists/me/availability/${id}`);
  return res.data.data.availability;
}

export async function listMyBlockedDates(): Promise<BlockedDateRange[]> {
  const res = await apiClient.get("/therapists/me/blocked-dates");
  return res.data.data.blockedDates;
}

export async function createBlockedDate(payload: {
  startDateTime: string;
  endDateTime: string;
  reason?: string;
}): Promise<BlockedDateRange> {
  const res = await apiClient.post("/therapists/me/blocked-dates", payload);
  return res.data.data.blockedDate;
}

export async function deleteBlockedDate(id: string): Promise<BlockedDateRange> {
  const res = await apiClient.delete(`/therapists/me/blocked-dates/${id}`);
  return res.data.data.blockedDate;
}

export async function listMyBookings(params: {
  status?: string;
  upcoming?: boolean;
  page?: number;
  limit?: number;
} = {}): Promise<{ bookings: Booking[]; pagination: { total: number } }> {
  const res = await apiClient.get("/bookings/my", {
    params: cleanParams(params)
  });
  return res.data.data;
}

export async function getBookingById(bookingId: string): Promise<Booking> {
  const res = await apiClient.get(`/bookings/${bookingId}`);
  return res.data.data.booking;
}

export async function confirmBooking(
  bookingId: string,
  note = "Confirmed by physiotherapist"
): Promise<Booking> {
  const res = await apiClient.patch(`/bookings/${bookingId}/confirm`, { note });
  return res.data.data.booking;
}

export async function updateBookingStatus(
  bookingId: string,
  payload: {
    status: "confirmed" | "en_route" | "in_progress" | "completed";
    note?: string;
  }
): Promise<Booking> {
  const res = await apiClient.patch(`/bookings/${bookingId}/status`, payload);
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
