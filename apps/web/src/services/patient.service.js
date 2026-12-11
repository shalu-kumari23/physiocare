import apiClient from "./apiClient.js";

export async function getMyPatientProfile() {
  const res = await apiClient.get("/patients/me");
  return res.data.data.profile;
}

export async function updateMyPatientProfile(payload) {
  const res = await apiClient.put("/patients/me", payload);
  return res.data.data.profile;
}
