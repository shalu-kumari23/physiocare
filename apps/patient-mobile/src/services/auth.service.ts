import apiClient from "./apiClient";
import type { AuthUser } from "../types/api";

export interface AuthPayload {
  user: AuthUser;
  token: string;
}

export async function registerPatient(payload: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<AuthPayload> {
  const res = await apiClient.post("/auth/register", {
    ...payload,
    role: "patient"
  });
  return res.data.data;
}

export async function loginPatient(payload: {
  email: string;
  password: string;
}): Promise<AuthPayload> {
  const res = await apiClient.post("/auth/login", payload);
  return res.data.data;
}

export async function logoutAccount(): Promise<void> {
  try {
    await apiClient.post("/auth/logout");
  } catch {
    // Token removal on device proceeds even if server session already expired.
  }
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const res = await apiClient.get("/auth/me");
  return res.data.data.user;
}
