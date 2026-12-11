import apiClient from "./apiClient.js";

export async function getMyTherapistProfile() {
  const res = await apiClient.get("/therapists/me");
  return res.data.data.profile;
}

export async function updateMyTherapistProfile(payload) {
  const res = await apiClient.put("/therapists/me", payload);
  return res.data.data.profile;
}
