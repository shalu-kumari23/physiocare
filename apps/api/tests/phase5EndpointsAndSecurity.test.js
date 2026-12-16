import "./helpers/testEnv.js";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import bcrypt from "bcrypt";
import request from "supertest";
import app from "../src/app.js";
import { validateEnv } from "../src/config/env.js";
import Service from "../src/models/Service.js";
import TherapistProfile from "../src/models/TherapistProfile.js";
import User from "../src/models/User.js";
import generateToken from "../src/utils/generateToken.js";
import { clearTestDB, setupTestDB, teardownTestDB } from "./helpers/testDb.js";

describe("PhysioCare Phase 5 Endpoints & Security Hardening", () => {
  before(async () => {
    await setupTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  after(async () => {
    await teardownTestDB();
  });

  async function registerUser({ fullName, email, phone, role }) {
    const res = await request(app).post("/api/v1/auth/register").send({
      fullName,
      email,
      phone,
      password: "Password123",
      role
    });
    return {
      user: res.body.data.user,
      token: res.body.data.token
    };
  }

  it("lists verified therapists publicly even without services, supports filters, and hides private fields", async () => {
    const tVerified = await registerUser({
      fullName: "Verified Specialist",
      email: "t.ver@example.com",
      phone: "+1 555 700 1001",
      role: "therapist"
    });
    const tPending = await registerUser({
      fullName: "Pending Specialist",
      email: "t.pend@example.com",
      phone: "+1 555 700 1002",
      role: "therapist"
    });

    const verifiedProfile = await TherapistProfile.findOneAndUpdate(
      { user: tVerified.user.id },
      {
        verificationStatus: "verified",
        verifiedAt: new Date(),
        qualification: "MPT Orthopedics",
        specialization: "Orthopedic Rehabilitation",
        city: "Bengaluru",
        state: "Karnataka",
        licenseNumber: "SECRET-LIC-999",
        yearsOfExperience: 7
      },
      { returnDocument: "after" }
    );

    const pendingProfile = await TherapistProfile.findOne({
      user: tPending.user.id
    });

    // Public list includes verified therapist (even with 0 services) and excludes pending.
    const listRes = await request(app).get(
      "/api/v1/therapists?city=Bengaluru&search=Verified"
    );
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.therapists.length, 1);

    const publicItem = listRes.body.data.therapists[0];
    assert.equal(publicItem._id, verifiedProfile._id.toString());
    assert.equal(publicItem.user.fullName, "Verified Specialist");
    assert.equal(publicItem.licenseNumber, undefined);
    assert.equal(publicItem.user.email, undefined);
    assert.equal(publicItem.user.phone, undefined);
    assert.equal(publicItem.bookingSequence, undefined);

    // Single public therapist lookup works for verified and 404s for pending.
    const detailOk = await request(app).get(
      `/api/v1/therapists/${verifiedProfile._id}`
    );
    assert.equal(detailOk.status, 200);
    assert.equal(detailOk.body.data.therapist.licenseNumber, undefined);

    const detailPending = await request(app).get(
      `/api/v1/therapists/${pendingProfile._id}`
    );
    assert.equal(detailPending.status, 404);
  });

  it("allows unverified therapists to read their own saved availability and services", async () => {
    const therapist = await registerUser({
      fullName: "Self Schedule Therapist",
      email: "t.self@example.com",
      phone: "+1 555 700 1003",
      role: "therapist"
    });
    const patient = await registerUser({
      fullName: "Patient Viewer",
      email: "p.view@example.com",
      phone: "+1 555 700 1004",
      role: "patient"
    });

    const createAvail = await request(app)
      .post("/api/v1/therapists/me/availability")
      .set("Authorization", `Bearer ${therapist.token}`)
      .send({
        dayOfWeek: 2,
        startTime: "10:00",
        endTime: "14:00",
        timezone: "Asia/Kolkata"
      });
    assert.equal(createAvail.status, 201);

    // Unverified therapist can read their own availability via /me/availability.
    const myAvail = await request(app)
      .get("/api/v1/therapists/me/availability")
      .set("Authorization", `Bearer ${therapist.token}`);
    assert.equal(myAvail.status, 200);
    assert.equal(myAvail.body.data.availability.length, 1);

    const mySvcs = await request(app)
      .get("/api/v1/therapists/me/services")
      .set("Authorization", `Bearer ${therapist.token}`);
    assert.equal(mySvcs.status, 200);
    assert.equal(mySvcs.body.data.services.length, 0);

    // Patient cannot access therapist /me/availability.
    const forbidden = await request(app)
      .get("/api/v1/therapists/me/availability")
      .set("Authorization", `Bearer ${patient.token}`);
    assert.equal(forbidden.status, 403);
  });

  it("returns accurate database counts on GET /api/v1/admin/overview for admins only", async () => {
    const patient = await registerUser({
      fullName: "Counted Patient",
      email: "p.count@example.com",
      phone: "+1 555 700 1005",
      role: "patient"
    });
    const therapist = await registerUser({
      fullName: "Counted Therapist",
      email: "t.count@example.com",
      phone: "+1 555 700 1006",
      role: "therapist"
    });

    const profile = await TherapistProfile.findOne({ user: therapist.user.id });
    profile.verificationStatus = "verified";
    await profile.save();

    await Service.create({
      therapist: profile._id,
      name: "Active Test Service",
      category: "Orthopedic",
      durationMinutes: 60,
      price: 1000,
      isActive: true
    });

    const adminHash = await bcrypt.hash("AdminPass1234", 10);
    const admin = await User.create({
      fullName: "Overview Admin",
      email: "admin.overview@example.com",
      phone: "+1 555 700 9999",
      passwordHash: adminHash,
      role: "admin"
    });
    const adminToken = generateToken(admin);

    const forbidden = await request(app)
      .get("/api/v1/admin/overview")
      .set("Authorization", `Bearer ${patient.token}`);
    assert.equal(forbidden.status, 403);

    const overviewRes = await request(app)
      .get("/api/v1/admin/overview")
      .set("Authorization", `Bearer ${adminToken}`);
    assert.equal(overviewRes.status, 200);
    assert.equal(overviewRes.body.data.users.totalPatients, 1);
    assert.equal(overviewRes.body.data.users.totalTherapists, 1);
    assert.equal(overviewRes.body.data.users.totalAdmins, 1);
    assert.equal(overviewRes.body.data.verifications.verified, 1);
    assert.equal(overviewRes.body.data.services.totalActive, 1);
  });

  it("enforces security headers, CORS allowlist, malformed JSON handling, and production env rules", async () => {
    // Helmet security header & disabled x-powered-by
    const healthRes = await request(app).get("/api/v1/health");
    assert.equal(healthRes.headers["x-content-type-options"], "nosniff");
    assert.equal(healthRes.headers["x-powered-by"], undefined);

    // Disallowed CORS origin returns 403
    const corsRes = await request(app)
      .get("/api/v1/health")
      .set("Origin", "https://malicious.example");
    assert.equal(corsRes.status, 403);

    // Malformed JSON returns 400
    const badJsonRes = await request(app)
      .post("/api/v1/auth/login")
      .set("Content-Type", "application/json")
      .send("{bad json");
    assert.equal(badJsonRes.status, 400);

    // Production environment validation requires >=32 char JWT_SECRET and disallows wildcard CORS
    assert.throws(
      () =>
        validateEnv({
          NODE_ENV: "production",
          MONGODB_URI: "mongodb+srv://user:pass@cluster.example.net/physiocare",
          JWT_SECRET: "too_short_for_prod_123",
          CLIENT_URL: "https://physiocare.example"
        }),
      /at least 32 characters in production/
    );

    assert.throws(
      () =>
        validateEnv({
          NODE_ENV: "production",
          MONGODB_URI: "mongodb+srv://user:pass@cluster.example.net/physiocare",
          JWT_SECRET: "this_is_a_very_long_production_secret_key_12345",
          CLIENT_URL: "*"
        }),
      /wildcard CLIENT_URL is not allowed/
    );
  });
});
