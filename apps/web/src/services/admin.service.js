import apiClient from "./apiClient.js";

export async function getAdminOverview() {
  const res = await apiClient.get("/admin/overview");
  return res.data.data;
}

export async function listAdminTherapists(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, val]) => val !== "" && val !== undefined && val !== null)
  );
  const res = await apiClient.get("/admin/therapists", { params: cleanParams });
  return res.data.data;
}

export async function getAdminTherapistById(therapistProfileId) {
  const res = await apiClient.get(`/admin/therapists/${therapistProfileId}`);
  return res.data.data.profile;
}

export async function updateTherapistVerification(therapistProfileId, { status, notes = "" }) {
  const res = await apiClient.patch(`/admin/therapists/${therapistProfileId}/verification`, {
    status,
    notes
  });
  return res.data.data.profile;
}

export async function listAdminBookings(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, val]) => val !== "" && val !== undefined && val !== null)
  );
  const res = await apiClient.get("/admin/bookings", { params: cleanParams });
  return res.data.data;
}
