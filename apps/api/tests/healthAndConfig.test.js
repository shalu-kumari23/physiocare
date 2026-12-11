import "./helpers/testEnv.js";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import request from "supertest";
import app from "../src/app.js";
import { connectDB } from "../src/config/db.js";
import { validateEnv } from "../src/config/env.js";
import { setupTestDB, teardownTestDB } from "./helpers/testDb.js";

describe("PhysioCare Health, Env Validation & DB Connection Handling", () => {
  before(async () => {
    await setupTestDB();
  });

  after(async () => {
    await teardownTestDB();
  });

  it("returns healthy API status with connected database state", async () => {
    const res = await request(app).get("/api/v1/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.service, "physiocare-api");
    assert.equal(res.body.data.database, "connected");
  });

  it("validates required environment variables safely", () => {
    assert.throws(
      () =>
        validateEnv({
          NODE_ENV: "development",
          JWT_SECRET: "short"
        }),
      /Invalid environment configuration/
    );

    assert.throws(
      () =>
        validateEnv({
          NODE_ENV: "development",
          JWT_SECRET: "a_valid_long_jwt_secret_123456"
        }),
      /MONGODB_URI is required/
    );
  });

  it("throws safely when connecting with an empty database URI", async () => {
    await assert.rejects(
      () => connectDB("", { exitOnFailure: false }),
      /MONGODB_URI is not configured/
    );
  });
});
