import "./helpers/testEnv.js";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import request from "supertest";
import app from "../src/app.js";
import { clearTestDB, setupTestDB, teardownTestDB } from "./helpers/testDb.js";

describe("PhysioCare Patient & Therapist Profile APIs + RBAC", () => {
  before(async () => {
    await setupTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  after(async () => {
    await teardownTestDB();
  });

  it("enforces patient ownership and blocks cross-role profile access", async () => {
    const patientOne = await request(app).post("/api/v1/auth/register").send({
      fullName: "Patient One",
      email: "p1@example.com",
      phone: "+1 555 020 1001",
      password: "Password123",
      role: "patient"
    });

    const patientTwo = await request(app).post("/api/v1/auth/register").send({
      fullName: "Patient Two",
      email: "p2@example.com",
      phone: "+1 555 020 1002",
      password: "Password123",
      role: "patient"
    });

    const therapist = await request(app).post("/api/v1/auth/register").send({
      fullName: "Therapist One",
      email: "t1@example.com",
      phone: "+1 555 020 1003",
      password: "Password123",
      role: "therapist"
    });

    const updateRes = await request(app)
      .put("/api/v1/patients/me")
      .set("Authorization", `Bearer ${patientOne.body.data.token}`)
      .send({
        address: "123 Sample Street",
        city: "Sample City",
        state: "Sample State",
        gender: "prefer_not_to_say",
        emergencyContact: {
          name: "Emergency Contact",
          relationship: "Sibling",
          phone: "+1 555 020 9999"
        },
        medicalHistory: "Synthetic test care note"
      });

    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.profile.city, "Sample City");
    assert.equal(updateRes.body.data.profile.medicalHistory, "Synthetic test care note");

    // Patient Two only sees their own untouched profile.
    const p2GetRes = await request(app)
      .get("/api/v1/patients/me")
      .set("Authorization", `Bearer ${patientTwo.body.data.token}`);
    assert.equal(p2GetRes.status, 200);
    assert.equal(p2GetRes.body.data.profile.city, "");
    assert.equal(p2GetRes.body.data.profile.medicalHistory, "");

    // Patient cannot access therapist or admin endpoints.
    const patientOnTherapist = await request(app)
      .get("/api/v1/therapists/me")
      .set("Authorization", `Bearer ${patientOne.body.data.token}`);
    assert.equal(patientOnTherapist.status, 403);

    const patientOnAdmin = await request(app)
      .get("/api/v1/admin/therapists")
      .set("Authorization", `Bearer ${patientOne.body.data.token}`);
    assert.equal(patientOnAdmin.status, 403);

    // Therapist cannot access patient endpoints.
    const therapistOnPatient = await request(app)
      .get("/api/v1/patients/me")
      .set("Authorization", `Bearer ${therapist.body.data.token}`);
    assert.equal(therapistOnPatient.status, 403);
  });

  it("allows therapist to update profile fields while preventing self-verification", async () => {
    const therapist = await request(app).post("/api/v1/auth/register").send({
      fullName: "Therapist Profile User",
      email: "therapist.profile@example.com",
      phone: "+1 555 020 1004",
      password: "Password123",
      role: "therapist"
    });

    const token = therapist.body.data.token;

    const updateRes = await request(app)
      .put("/api/v1/therapists/me")
      .set("Authorization", `Bearer ${token}`)
      .send({
        qualification: "MPT Orthopedics",
        specialization: "Orthopedic Rehabilitation",
        yearsOfExperience: 5,
        licenseNumber: "TEST-LIC-001",
        clinicAddress: "45 Clinic Avenue",
        city: "Sample City",
        state: "Sample State",
        consultationFee: 800,
        description: "Home-visit orthopedic physiotherapy specialist."
      });

    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.profile.qualification, "MPT Orthopedics");
    assert.equal(updateRes.body.data.profile.verificationStatus, "pending");

    // Attempt to self-verify must fail validation and leave status pending.
    const selfVerifyRes = await request(app)
      .put("/api/v1/therapists/me")
      .set("Authorization", `Bearer ${token}`)
      .send({
        verificationStatus: "verified"
      });

    assert.equal(selfVerifyRes.status, 400);

    const checkRes = await request(app)
      .get("/api/v1/therapists/me")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(checkRes.status, 200);
    assert.equal(checkRes.body.data.profile.verificationStatus, "pending");
  });
});
