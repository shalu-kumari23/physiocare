import apiClient from "./apiClient.js";

export async function registerAccount(payload) {
  const res = await apiClient.post("/auth/register", payload);
  return res.data.data;
}

export async function loginAccount(payload) {
  const res = await apiClient.post("/auth/login", payload);
  return res.data.data;
}

export async function logoutAccount() {
  const res = await apiClient.post("/auth/logout");
  return res.data;
}

export async function fetchCurrentUser() {
  const res = await apiClient.get("/auth/me");
  return res.data.data.user;
}
