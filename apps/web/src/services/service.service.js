import apiClient from "./apiClient.js";

export async function listPublicServices(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, val]) => val !== "" && val !== undefined && val !== null)
  );
  const res = await apiClient.get("/services", { params: cleanParams });
  return res.data.data;
}

export async function getServiceById(serviceId) {
  const res = await apiClient.get(`/services/${serviceId}`);
  return res.data.data.service;
}

export async function listTherapistServices(therapistId) {
  const res = await apiClient.get(`/therapists/${therapistId}/services`);
  return res.data.data.services;
}

export async function listMyServices() {
  const res = await apiClient.get("/therapists/me/services");
  return res.data.data.services;
}

export async function createService(payload) {
  const res = await apiClient.post("/services", payload);
  return res.data.data.service;
}

export async function updateService(serviceId, payload) {
  const res = await apiClient.put(`/services/${serviceId}`, payload);
  return res.data.data.service;
}

export async function deactivateService(serviceId) {
  const res = await apiClient.delete(`/services/${serviceId}`);
  return res.data.data.service;
}

export async function fetchVerifiedTherapistsFromServices(params = {}) {
  const data = await listPublicServices({ limit: 100, ...params });
  const therapistMap = new Map();

  for (const svc of data.services || []) {
    const therapist = svc.therapist;
    if (!therapist || therapist.verificationStatus !== "verified") {
      continue;
    }

    if (!therapistMap.has(therapist._id)) {
      therapistMap.set(therapist._id, {
        ...therapist,
        services: [svc],
        minServicePrice: svc.price,
        currency: svc.currency
      });
    } else {
      const entry = therapistMap.get(therapist._id);
      entry.services.push(svc);
      if (svc.price < entry.minServicePrice) {
        entry.minServicePrice = svc.price;
      }
    }
  }

  return Array.from(therapistMap.values());
}
