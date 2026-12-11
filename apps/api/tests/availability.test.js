import "./helpers/testEnv.js";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import request from "supertest";
import app from "../src/app.js";
import Service from "../src/models/Service.js";
import TherapistProfile from "../src/models/TherapistProfile.js";
import { clearTestDB, setupTestDB, teardownTestDB } from "./helpers/testDb.js";

describe("PhysioCare Availability, Blocked Dates & Slots APIs", () => {
  before(async () => {
    await setupTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  after(async () => {
    await teardownTestDB();
  });

  function getFutureDateInUtc(daysAhead = 7) {
    const d = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(d.getUTCDate()).padStart(2, "0");
    return {
      dateStr: `${yyyy}-${mm}-${dd}`,
      dayOfWeek: d.getUTCDay()
    };
  }

  async function setupVerifiedTherapistWithService({
    email = "avail.therapist@example.com",
    phone = "+1 555 500 1001"
  } = {}) {
    const reg = await request(app).post("/api/v1/auth/register").send({
      fullName: "Availability Therapist",
      email,
      phone,
      password: "Password123",
      role: "therapist"
    });
    const profile = await TherapistProfile.findOne({ user: reg.body.data.user.id });
    profile.verificationStatus = "verified";
    profile.verifiedAt = new Date();
    await profile.save();

    const service = await Service.create({
      therapist: profile._id,
      name: "Standard Physio Session",
      category: "Orthopedic",
      durationMinutes: 60,
      price: 1000,
      currency: "INR",
      isActive: true
    });

    return { token: reg.body.data.token, profile, service };
  }

  it("creates, updates, and deletes weekly availability while rejecting overlaps and invalid ranges", async () => {
    const { token, profile } = await setupVerifiedTherapistWithService();

    // First morning window: Monday 09:00-12:00.
    const morning = await request(app)
      .post("/api/v1/therapists/me/availability")
      .set("Authorization", `Bearer ${token}`)
      .send({
        dayOfWeek: 1,
        startTime: "09:00",
        endTime: "12:00",
        slotDurationMinutes: 60,
        bufferMinutes: 15,
        timezone: "Asia/Kolkata"
      });
    assert.equal(morning.status, 201);
    const availId = morning.body.data.availability._id;

    // Second non-overlapping afternoon window on same day: 14:00-17:00.
    const afternoon = await request(app)
      .post("/api/v1/therapists/me/availability")
      .set("Authorization", `Bearer ${token}`)
      .send({
        dayOfWeek: 1,
        startTime: "14:00",
        endTime: "17:00",
        slotDurationMinutes: 60,
        bufferMinutes: 15,
        timezone: "Asia/Kolkata"
      });
    assert.equal(afternoon.status, 201);

    // Overlapping window (11:00-13:00) must return 409.
    const overlap = await request(app)
      .post("/api/v1/therapists/me/availability")
      .set("Authorization", `Bearer ${token}`)
      .send({
        dayOfWeek: 1,
        startTime: "11:00",
        endTime: "13:00",
        timezone: "Asia/Kolkata"
      });
    assert.equal(overlap.status, 409);

    // Invalid time range (endTime <= startTime) must return 400.
    const invalidRange = await request(app)
      .post("/api/v1/therapists/me/availability")
      .set("Authorization", `Bearer ${token}`)
      .send({
        dayOfWeek: 2,
        startTime: "15:00",
        endTime: "14:00",
        timezone: "UTC"
      });
    assert.equal(invalidRange.status, 400);

    // Update morning window.
    const updateRes = await request(app)
      .put(`/api/v1/therapists/me/availability/${availId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ endTime: "12:30" });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.availability.endTime, "12:30");

    // Public availability returns active windows without private info.
    const publicRes = await request(app).get(
      `/api/v1/therapists/${profile._id}/availability`
    );
    assert.equal(publicRes.status, 200);
    assert.equal(publicRes.body.data.availability.length, 2);

    // Delete availability.
    const delRes = await request(app)
      .delete(`/api/v1/therapists/me/availability/${availId}`)
      .set("Authorization", `Bearer ${token}`);
    assert.equal(delRes.status, 200);
  });

  it("handles blocked dates, buffer time, past exclusion, and timezone conversion in available slots", async () => {
    const { token, profile, service } = await setupVerifiedTherapistWithService();
    const { dateStr, dayOfWeek } = getFutureDateInUtc(10);

    // Therapist works 09:00-12:00 UTC (with 60m service & 15m buffer -> 09:00-10:00 and 10:15-11:15).
    const availRes = await request(app)
      .post("/api/v1/therapists/me/availability")
      .set("Authorization", `Bearer ${token}`)
      .send({
        dayOfWeek,
        startTime: "09:00",
        endTime: "12:00",
        slotDurationMinutes: 60,
        bufferMinutes: 15,
        timezone: "UTC"
      });
    assert.equal(availRes.status, 201);

    // Check slots in Asia/Kolkata (+05:30): 09:00 UTC == 14:30 IST, 10:15 UTC == 15:45 IST.
    const slotsRes = await request(app).get(
      `/api/v1/therapists/${profile._id}/available-slots?date=${dateStr}&serviceId=${service._id}&timezone=Asia/Kolkata`
    );
    assert.equal(slotsRes.status, 200);
    assert.equal(slotsRes.body.data.slots.length, 2);
    assert.equal(slotsRes.body.data.slots[0].startTimeLocal, `${dateStr}T14:30:00`);
    assert.equal(slotsRes.body.data.slots[1].startTimeLocal, `${dateStr}T15:45:00`);

    // Block the first slot (09:00-10:00 UTC).
    const blockRes = await request(app)
      .post("/api/v1/therapists/me/blocked-dates")
      .set("Authorization", `Bearer ${token}`)
      .send({
        startDateTime: `${dateStr}T09:00:00.000Z`,
        endDateTime: `${dateStr}T10:00:00.000Z`,
        reason: "Personal leave"
      });
    assert.equal(blockRes.status, 201);

    const listBlocked = await request(app)
      .get("/api/v1/therapists/me/blocked-dates")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(listBlocked.status, 200);
    assert.equal(listBlocked.body.data.blockedDates.length, 1);

    const slotsAfterBlock = await request(app).get(
      `/api/v1/therapists/${profile._id}/available-slots?date=${dateStr}&serviceId=${service._id}&timezone=UTC`
    );
    assert.equal(slotsAfterBlock.status, 200);
    assert.equal(slotsAfterBlock.body.data.slots.length, 1);
    assert.equal(
      slotsAfterBlock.body.data.slots[0].startTimeUtc,
      `${dateStr}T10:15:00.000Z`
    );

    // Past date returns zero slots.
    const pastSlots = await request(app).get(
      `/api/v1/therapists/${profile._id}/available-slots?date=2020-01-01&serviceId=${service._id}&timezone=UTC`
    );
    assert.equal(pastSlots.status, 200);
    assert.equal(pastSlots.body.data.slots.length, 0);

    // Delete blocked date.
    const delBlock = await request(app)
      .delete(`/api/v1/therapists/me/blocked-dates/${blockRes.body.data.blockedDate._id}`)
      .set("Authorization", `Bearer ${token}`);
    assert.equal(delBlock.status, 200);
  });
});
