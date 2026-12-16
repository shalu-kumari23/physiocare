import apiClient from "./apiClient.js";

export async function listPublicTherapists(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(
      ([, val]) => val !== "" && val !== undefined && val !== null
    )
  );
  const res = await apiClient.get("/therapists", { params: cleanParams });
  return res.data.data;
}

export async function getPublicTherapistById(therapistId) {
  const res = await apiClient.get(`/therapists/${therapistId}`);
  return res.data.data.therapist;
}

export async function getMyTherapistProfile() {
  const res = await apiClient.get("/therapists/me");
  return res.data.data.profile;
}

export async function updateMyTherapistProfile(payload) {
  const res = await apiClient.put("/therapists/me", payload);
  return res.data.data.profile;
}
