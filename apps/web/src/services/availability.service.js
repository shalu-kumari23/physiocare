import apiClient from "./apiClient.js";

export async function createAvailability(payload) {
  const res = await apiClient.post("/therapists/me/availability", payload);
  return res.data.data.availability;
}

export async function getPublicTherapistAvailability(therapistId) {
  const res = await apiClient.get(`/therapists/${therapistId}/availability`);
  return res.data.data.availability;
}

export async function getMyAvailability() {
  const res = await apiClient.get("/therapists/me/availability");
  return res.data.data.availability;
}

export async function updateAvailability(id, payload) {
  const res = await apiClient.put(`/therapists/me/availability/${id}`, payload);
  return res.data.data.availability;
}

export async function deleteAvailability(id) {
  const res = await apiClient.delete(`/therapists/me/availability/${id}`);
  return res.data.data.availability;
}

export async function createBlockedDate(payload) {
  const res = await apiClient.post("/therapists/me/blocked-dates", payload);
  return res.data.data.blockedDate;
}

export async function listMyBlockedDates() {
  const res = await apiClient.get("/therapists/me/blocked-dates");
  return res.data.data.blockedDates;
}

export async function deleteBlockedDate(id) {
  const res = await apiClient.delete(`/therapists/me/blocked-dates/${id}`);
  return res.data.data.blockedDate;
}

export async function getAvailableSlots(therapistId, { date, serviceId, timezone }) {
  const res = await apiClient.get(`/therapists/${therapistId}/available-slots`, {
    params: {
      date,
      serviceId,
      ...(timezone ? { timezone } : {})
    }
  });
  return res.data.data;
}
