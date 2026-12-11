import apiClient from "./apiClient.js";

export async function createBooking(payload) {
  const res = await apiClient.post("/bookings", payload);
  return res.data.data.booking;
}

export async function listMyBookings(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, val]) => val !== "" && val !== undefined && val !== null)
  );
  const res = await apiClient.get("/bookings/my", { params: cleanParams });
  return res.data.data;
}

export async function getBookingById(bookingId) {
  const res = await apiClient.get(`/bookings/${bookingId}`);
  return res.data.data.booking;
}

export async function confirmBooking(bookingId, note = "") {
  const res = await apiClient.patch(`/bookings/${bookingId}/confirm`, { note });
  return res.data.data.booking;
}

export async function updateBookingStatus(bookingId, { status, note = "" }) {
  const res = await apiClient.patch(`/bookings/${bookingId}/status`, { status, note });
  return res.data.data.booking;
}

export async function cancelBooking(bookingId, reason = "") {
  const res = await apiClient.patch(`/bookings/${bookingId}/cancel`, { reason });
  return res.data.data.booking;
}
