import "./helpers/testEnv.js";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import request from "supertest";
import app from "../src/app.js";
import Service from "../src/models/Service.js";
import TherapistProfile from "../src/models/TherapistProfile.js";
import { clearTestDB, setupTestDB, teardownTestDB } from "./helpers/testDb.js";

describe("PhysioCare Service Management APIs", () => {
  before(async () => {
    await setupTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  after(async () => {
    await teardownTestDB();
  });

  async function registerTherapist({ email, phone, verified = true }) {
    const res = await request(app).post("/api/v1/auth/register").send({
      fullName: "Therapist Test",
      email,
      phone,
      password: "Password123",
      role: "therapist"
    });
    const profile = await TherapistProfile.findOne({ user: res.body.data.user.id });
    if (verified) {
      profile.verificationStatus = "verified";
      profile.verifiedAt = new Date();
      profile.city = "Bengaluru";
      await profile.save();
    }
    return { token: res.body.data.token, profile };
  }

  it("allows verified therapist to create, update, and deactivate a service while preserving history", async () => {
    const { token, profile } = await registerTherapist({
      email: "svc.verified@example.com",
      phone: "+1 555 400 1001",
      verified: true
    });

    const createRes = await request(app)
      .post("/api/v1/services")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Post-Surgical Knee Rehab",
        description: "Home physiotherapy session for ACL and knee recovery.",
        category: "Post-Surgical",
        durationMinutes: 60,
        price: 1200,
        currency: "INR"
      });

    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.success, true);
    const serviceId = createRes.body.data.service._id;
    assert.equal(createRes.body.data.service.isActive, true);
    assert.equal(createRes.body.data.service.therapist.licenseNumber, undefined);

    // Public list returns active service for verified therapist.
    const listRes = await request(app).get("/api/v1/services");
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.services.length, 1);

    const byTherapistRes = await request(app).get(
      `/api/v1/therapists/${profile._id}/services`
    );
    assert.equal(byTherapistRes.status, 200);
    assert.equal(byTherapistRes.body.data.services.length, 1);

    // Update service price & duration.
    const updateRes = await request(app)
      .put(`/api/v1/services/${serviceId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ price: 1400, durationMinutes: 45 });

    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.service.price, 1400);
    assert.equal(updateRes.body.data.service.durationMinutes, 45);

    // Soft-delete / deactivate service.
    const deleteRes = await request(app)
      .delete(`/api/v1/services/${serviceId}`)
      .set("Authorization", `Bearer ${token}`);

    assert.equal(deleteRes.status, 200);
    assert.equal(deleteRes.body.data.service.isActive, false);

    // Deactivated service still exists in DB (preserves booking references) but hidden publicly.
    const dbRecord = await Service.findById(serviceId);
    assert.ok(dbRecord);
    assert.equal(dbRecord.isActive, false);

    const publicAfterDelete = await request(app).get(`/api/v1/services/${serviceId}`);
    assert.equal(publicAfterDelete.status, 404);
  });

  it("blocks unverified therapists from publishing services and prevents cross-therapist edits", async () => {
    const unverified = await registerTherapist({
      email: "svc.pending@example.com",
      phone: "+1 555 400 1002",
      verified: false
    });

    const unverifiedCreate = await request(app)
      .post("/api/v1/services")
      .set("Authorization", `Bearer ${unverified.token}`)
      .send({
        name: "Unverified Service",
        category: "Orthopedic",
        durationMinutes: 60,
        price: 900
      });

    assert.equal(unverifiedCreate.status, 403);

    const owner = await registerTherapist({
      email: "svc.owner@example.com",
      phone: "+1 555 400 1003",
      verified: true
    });
    const other = await registerTherapist({
      email: "svc.other@example.com",
      phone: "+1 555 400 1004",
      verified: true
    });

    const created = await request(app)
      .post("/api/v1/services")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({
        name: "Sports Injury Rehab",
        category: "Sports",
        durationMinutes: 60,
        price: 1000
      });

    const serviceId = created.body.data.service._id;

    const unauthorizedUpdate = await request(app)
      .put(`/api/v1/services/${serviceId}`)
      .set("Authorization", `Bearer ${other.token}`)
      .send({ price: 500 });
    assert.equal(unauthorizedUpdate.status, 403);

    const unauthorizedDelete = await request(app)
      .delete(`/api/v1/services/${serviceId}`)
      .set("Authorization", `Bearer ${other.token}`);
    assert.equal(unauthorizedDelete.status, 403);
  });
});
