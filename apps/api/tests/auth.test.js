import "./helpers/testEnv.js";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../src/app.js";
import PatientProfile from "../src/models/PatientProfile.js";
import TherapistProfile from "../src/models/TherapistProfile.js";
import User from "../src/models/User.js";
import { clearTestDB, setupTestDB, teardownTestDB } from "./helpers/testDb.js";

describe("PhysioCare Auth & RBAC API", () => {
  before(async () => {
    await setupTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  after(async () => {
    await teardownTestDB();
  });

  it("registers a patient, hashes password, creates patient profile, and excludes passwordHash", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({
      fullName: "Test Patient",
      email: "patient.test@example.com",
      phone: "+1 555 010 1001",
      password: "Password123",
      role: "patient"
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.role, "patient");
    assert.equal(res.body.data.user.passwordHash, undefined);

    const savedUser = await User.findOne({ email: "patient.test@example.com" }).select(
      "+passwordHash"
    );
    assert.ok(savedUser);
    assert.notEqual(savedUser.passwordHash, "Password123");
    assert.ok(savedUser.passwordHash.startsWith("$2"));

    const profile = await PatientProfile.findOne({ user: savedUser._id });
    assert.ok(profile);
  });

  it("registers a therapist with pending verification status", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({
      fullName: "Test Therapist",
      email: "therapist.test@example.com",
      phone: "+1 555 010 1002",
      password: "Password123",
      role: "therapist"
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.role, "therapist");

    const profile = await TherapistProfile.findOne({ user: res.body.data.user.id });
    assert.ok(profile);
    assert.equal(profile.verificationStatus, "pending");
  });

  it("rejects public registration with admin role", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({
      fullName: "Unauthorized Admin",
      email: "admin.attempt@example.com",
      phone: "+1 555 010 1003",
      password: "Password123",
      role: "admin"
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it("rejects duplicate email registration with HTTP 409", async () => {
    await request(app).post("/api/v1/auth/register").send({
      fullName: "Patient One",
      email: "duplicate@example.com",
      phone: "+1 555 010 1004",
      password: "Password123",
      role: "patient"
    });

    const dupRes = await request(app).post("/api/v1/auth/register").send({
      fullName: "Patient Two",
      email: "duplicate@example.com",
      phone: "+1 555 010 1005",
      password: "Password123",
      role: "patient"
    });

    assert.equal(dupRes.status, 409);
    assert.equal(dupRes.body.success, false);
  });

  it("logs in successfully with valid credentials and fails with invalid password", async () => {
    await request(app).post("/api/v1/auth/register").send({
      fullName: "Login User",
      email: "login.user@example.com",
      phone: "+1 555 010 1006",
      password: "Password123",
      role: "patient"
    });

    const okRes = await request(app).post("/api/v1/auth/login").send({
      email: "login.user@example.com",
      password: "Password123"
    });

    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.success, true);
    assert.ok(okRes.body.data.token);
    assert.equal(okRes.body.data.user.passwordHash, undefined);

    const badRes = await request(app).post("/api/v1/auth/login").send({
      email: "login.user@example.com",
      password: "WrongPassword1"
    });

    assert.equal(badRes.status, 401);
    assert.equal(badRes.body.success, false);
  });

  it("rejects missing, invalid, or expired JWTs and returns current user for valid JWT", async () => {
    const reg = await request(app).post("/api/v1/auth/register").send({
      fullName: "JWT User",
      email: "jwt.user@example.com",
      phone: "+1 555 010 1007",
      password: "Password123",
      role: "patient"
    });

    const missingRes = await request(app).get("/api/v1/auth/me");
    assert.equal(missingRes.status, 401);

    const invalidRes = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", "Bearer invalid.token.here");
    assert.equal(invalidRes.status, 401);

    const expiredToken = jwt.sign(
      { sub: reg.body.data.user.id, role: "patient" },
      process.env.JWT_SECRET,
      { expiresIn: "-1s" }
    );
    const expiredRes = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${expiredToken}`);
    assert.equal(expiredRes.status, 401);

    const validRes = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${reg.body.data.token}`);
    assert.equal(validRes.status, 200);
    assert.equal(validRes.body.data.user.email, "jwt.user@example.com");

    const logoutRes = await request(app)
      .post("/api/v1/auth/logout")
      .set("Authorization", `Bearer ${reg.body.data.token}`);
    assert.equal(logoutRes.status, 200);
  });

  it("rejects invalid registration input and strips MongoDB injection operators", async () => {
    const invalidRes = await request(app).post("/api/v1/auth/register").send({
      fullName: "A",
      email: "not-an-email",
      phone: "123",
      password: "short",
      role: "patient"
    });

    assert.equal(invalidRes.status, 400);
    assert.equal(invalidRes.body.success, false);

    const injectionRes = await request(app).post("/api/v1/auth/login").send({
      email: { $gt: "" },
      password: "Password123"
    });
    assert.equal(injectionRes.status, 400);
    assert.equal(injectionRes.body.success, false);
  });
});
