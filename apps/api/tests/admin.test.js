import "./helpers/testEnv.js";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import bcrypt from "bcrypt";
import request from "supertest";
import app from "../src/app.js";
import AdminAuditLog from "../src/models/AdminAuditLog.js";
import TherapistProfile from "../src/models/TherapistProfile.js";
import User from "../src/models/User.js";
import generateToken from "../src/utils/generateToken.js";
import { clearTestDB, setupTestDB, teardownTestDB } from "./helpers/testDb.js";

describe("PhysioCare Admin Verification & Governance APIs", () => {
  before(async () => {
    await setupTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  after(async () => {
    await teardownTestDB();
  });

  async function createAdminAndToken() {
    const passwordHash = await bcrypt.hash("AdminPass1234", 10);
    const admin = await User.create({
      fullName: "Platform Admin",
      email: "admin.test@example.com",
      phone: "+1 555 030 9000",
      passwordHash,
      role: "admin"
    });
    return { admin, token: generateToken(admin) };
  }

  it("allows admin to list, inspect, and verify therapists with audit history, while blocking non-admins", async () => {
    const { admin, token: adminToken } = await createAdminAndToken();

    const therapistReg = await request(app).post("/api/v1/auth/register").send({
      fullName: "Therapist Candidate",
      email: "candidate@example.com",
      phone: "+1 555 030 1001",
      password: "Password123",
      role: "therapist"
    });

    const therapistToken = therapistReg.body.data.token;
    const therapistProfile = await TherapistProfile.findOne({
      user: therapistReg.body.data.user.id
    });

    // Non-admin cannot access admin verification routes.
    const forbiddenList = await request(app)
      .get("/api/v1/admin/therapists")
      .set("Authorization", `Bearer ${therapistToken}`);
    assert.equal(forbiddenList.status, 403);

    const forbiddenVerify = await request(app)
      .patch(`/api/v1/admin/therapists/${therapistProfile._id}/verification`)
      .set("Authorization", `Bearer ${therapistToken}`)
      .send({ status: "verified" });
    assert.equal(forbiddenVerify.status, 403);

    // Admin cannot access patient-only or therapist-only /me profile routes.
    const adminOnPatient = await request(app)
      .get("/api/v1/patients/me")
      .set("Authorization", `Bearer ${adminToken}`);
    assert.equal(adminOnPatient.status, 403);

    // Admin lists pending therapists.
    const listRes = await request(app)
      .get("/api/v1/admin/therapists?status=pending")
      .set("Authorization", `Bearer ${adminToken}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.therapists.length, 1);

    // Admin fetches single therapist details.
    const detailRes = await request(app)
      .get(`/api/v1/admin/therapists/${therapistProfile._id}`)
      .set("Authorization", `Bearer ${adminToken}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.data.profile.verificationStatus, "pending");

    // Admin moves pending -> under_review -> verified.
    const reviewRes = await request(app)
      .patch(`/api/v1/admin/therapists/${therapistProfile._id}/verification`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "under_review", notes: "Reviewing license credentials." });
    assert.equal(reviewRes.status, 200);
    assert.equal(reviewRes.body.data.profile.verificationStatus, "under_review");

    const verifyRes = await request(app)
      .patch(`/api/v1/admin/therapists/${therapistProfile._id}/verification`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "verified", notes: "License verified." });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.body.data.profile.verificationStatus, "verified");
    assert.ok(verifyRes.body.data.profile.verifiedAt);
    assert.equal(
      verifyRes.body.data.profile.verifiedBy._id,
      admin._id.toString()
    );
    assert.equal(verifyRes.body.data.profile.verificationHistory.length, 2);

    const logs = await AdminAuditLog.find({ targetEntityId: therapistProfile._id });
    assert.equal(logs.length, 2);
  });

  it("validates verification transitions and requires notes when rejecting", async () => {
    const { token: adminToken } = await createAdminAndToken();

    const therapistReg = await request(app).post("/api/v1/auth/register").send({
      fullName: "Therapist Transition Check",
      email: "transition@example.com",
      phone: "+1 555 030 1002",
      password: "Password123",
      role: "therapist"
    });

    const profile = await TherapistProfile.findOne({
      user: therapistReg.body.data.user.id
    });

    // Reject without notes -> 400.
    const missingNotes = await request(app)
      .patch(`/api/v1/admin/therapists/${profile._id}/verification`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "rejected" });
    assert.equal(missingNotes.status, 400);

    // Invalid status value ('pending') -> 400.
    const invalidStatus = await request(app)
      .patch(`/api/v1/admin/therapists/${profile._id}/verification`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "pending" });
    assert.equal(invalidStatus.status, 400);

    // Reject with notes -> 200.
    const rejectOk = await request(app)
      .patch(`/api/v1/admin/therapists/${profile._id}/verification`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "rejected", notes: "License number could not be matched." });
    assert.equal(rejectOk.status, 200);
    assert.equal(rejectOk.body.data.profile.verificationStatus, "rejected");
    assert.equal(rejectOk.body.data.profile.verifiedAt, null);

    // Duplicate transition rejected -> rejected -> 400.
    const sameStatus = await request(app)
      .patch(`/api/v1/admin/therapists/${profile._id}/verification`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "rejected", notes: "Still rejected." });
    assert.equal(sameStatus.status, 400);
  });
});
