import "./helpers/testEnv.js";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import bcrypt from "bcrypt";
import request from "supertest";
import app from "../src/app.js";
import AdminAuditLog from "../src/models/AdminAuditLog.js";
import Booking from "../src/models/Booking.js";
import Service from "../src/models/Service.js";
import TherapistAvailability from "../src/models/TherapistAvailability.js";
import TherapistBlockedDate from "../src/models/TherapistBlockedDate.js";
import TherapistProfile from "../src/models/TherapistProfile.js";
import User from "../src/models/User.js";
import generateToken from "../src/utils/generateToken.js";
import { clearTestDB, setupTestDB, teardownTestDB } from "./helpers/testDb.js";

describe("PhysioCare Booking Engine, Lifecycle & Concurrency Prevention", () => {
  before(async () => {
    await setupTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  after(async () => {
    await teardownTestDB();
  });

  function getFutureDate(daysAhead = 14) {
    const d = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(d.getUTCDate()).padStart(2, "0");
    return {
      dateStr: `${yyyy}-${mm}-${dd}`,
      dayOfWeek: d.getUTCDay()
    };
  }

  async function seedMarketplaceFixture() {
    const patient1Reg = await request(app).post("/api/v1/auth/register").send({
      fullName: "Booking Patient One",
      email: "bp1@example.com",
      phone: "+1 555 600 1001",
      password: "Password123",
      role: "patient"
    });
    const patient2Reg = await request(app).post("/api/v1/auth/register").send({
      fullName: "Booking Patient Two",
      email: "bp2@example.com",
      phone: "+1 555 600 1002",
      password: "Password123",
      role: "patient"
    });

    const therapist1Reg = await request(app).post("/api/v1/auth/register").send({
      fullName: "Booking Therapist One",
      email: "bt1@example.com",
      phone: "+1 555 600 2001",
      password: "Password123",
      role: "therapist"
    });
    const therapist2Reg = await request(app).post("/api/v1/auth/register").send({
      fullName: "Booking Therapist Two",
      email: "bt2@example.com",
      phone: "+1 555 600 2002",
      password: "Password123",
      role: "therapist"
    });

    const therapistProfile = await TherapistProfile.findOne({
      user: therapist1Reg.body.data.user.id
    });
    therapistProfile.verificationStatus = "verified";
    therapistProfile.verifiedAt = new Date();
    await therapistProfile.save();

    const unverifiedProfile = await TherapistProfile.findOne({
      user: therapist2Reg.body.data.user.id
    });

    const service = await Service.create({
      therapist: therapistProfile._id,
      name: "Home Orthopedic Rehab",
      description: "Targeted mobility session",
      category: "Orthopedic",
      durationMinutes: 60,
      price: 1500,
      currency: "INR",
      isActive: true
    });

    const unverifiedService = await Service.create({
      therapist: unverifiedProfile._id,
      name: "Unverified Therapist Service",
      category: "Orthopedic",
      durationMinutes: 60,
      price: 1000,
      currency: "INR",
      isActive: true
    });

    const { dateStr, dayOfWeek } = getFutureDate(14);
    await TherapistAvailability.create({
      therapist: therapistProfile._id,
      dayOfWeek,
      startTime: "09:00",
      endTime: "13:00",
      slotDurationMinutes: 60,
      bufferMinutes: 15,
      timezone: "UTC",
      isActive: true
    });

    const adminHash = await bcrypt.hash("AdminPass1234", 10);
    const admin = await User.create({
      fullName: "Admin Governance",
      email: "booking.admin@example.com",
      phone: "+1 555 600 9000",
      passwordHash: adminHash,
      role: "admin"
    });

    return {
      patient1Token: patient1Reg.body.data.token,
      patient2Token: patient2Reg.body.data.token,
      therapist1Token: therapist1Reg.body.data.token,
      therapist2Token: therapist2Reg.body.data.token,
      adminToken: generateToken(admin),
      therapistProfile,
      service,
      unverifiedService,
      dateStr
    };
  }

  it("creates a booking, preserves service snapshot, enforces ownership, and completes full status lifecycle", async () => {
    const f = await seedMarketplaceFixture();
    const slotStart = `${f.dateStr}T09:00:00.000Z`;

    const createRes = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${f.patient1Token}`)
      .send({
        serviceId: f.service._id.toString(),
        appointmentStart: slotStart,
        timezone: "UTC",
        patientNotes: "Synthetic test knee mobility note"
      });

    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.data.booking.status, "requested");
    assert.equal(createRes.body.data.booking.serviceSnapshot.price, 1500);
    const bookingId = createRes.body.data.booking._id;

    // Modifying service price later must not mutate booking's serviceSnapshot.
    await Service.findByIdAndUpdate(f.service._id, { price: 2200 });

    // Patient ownership & unrelated patient rejection.
    const p1Get = await request(app)
      .get(`/api/v1/bookings/${bookingId}`)
      .set("Authorization", `Bearer ${f.patient1Token}`);
    assert.equal(p1Get.status, 200);
    assert.equal(p1Get.body.data.booking.serviceSnapshot.price, 1500);

    const p2Get = await request(app)
      .get(`/api/v1/bookings/${bookingId}`)
      .set("Authorization", `Bearer ${f.patient2Token}`);
    assert.equal(p2Get.status, 403);

    // Unrelated therapist cannot view or confirm booking.
    const t2Confirm = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/confirm`)
      .set("Authorization", `Bearer ${f.therapist2Token}`)
      .send({});
    assert.equal(t2Confirm.status, 403);

    // Patient cannot confirm their own booking.
    const p1Confirm = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/confirm`)
      .set("Authorization", `Bearer ${f.patient1Token}`)
      .send({});
    assert.equal(p1Confirm.status, 403);

    // Invalid transition requested -> completed rejected (400).
    const invalidJump = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .set("Authorization", `Bearer ${f.therapist1Token}`)
      .send({ status: "completed" });
    assert.equal(invalidJump.status, 400);

    // Valid lifecycle: requested -> confirmed -> en_route -> in_progress -> completed.
    const confirmRes = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/confirm`)
      .set("Authorization", `Bearer ${f.therapist1Token}`)
      .send({ note: "Accepted home visit" });
    assert.equal(confirmRes.status, 200);
    assert.equal(confirmRes.body.data.booking.status, "confirmed");
    assert.ok(confirmRes.body.data.booking.confirmedAt);

    const enRouteRes = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .set("Authorization", `Bearer ${f.therapist1Token}`)
      .send({ status: "en_route" });
    assert.equal(enRouteRes.status, 200);
    assert.equal(enRouteRes.body.data.booking.status, "en_route");

    // Patient cannot cancel once en_route.
    const p1CancelEnRoute = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${f.patient1Token}`)
      .send({ reason: "Changed mind" });
    assert.equal(p1CancelEnRoute.status, 400);

    const inProgressRes = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .set("Authorization", `Bearer ${f.therapist1Token}`)
      .send({ status: "in_progress" });
    assert.equal(inProgressRes.status, 200);

    const completeRes = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .set("Authorization", `Bearer ${f.therapist1Token}`)
      .send({ status: "completed" });
    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.body.data.booking.status, "completed");
    assert.ok(completeRes.body.data.booking.completedAt);

    // Completed booking cannot be cancelled.
    const cancelCompleted = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${f.adminToken}`)
      .send({ reason: "Late cancel" });
    assert.equal(cancelCompleted.status, 400);

    // Therapist and Admin can list bookings cleanly.
    const therapistList = await request(app)
      .get("/api/v1/bookings/my")
      .set("Authorization", `Bearer ${f.therapist1Token}`);
    assert.equal(therapistList.status, 200);
    assert.equal(therapistList.body.data.bookings.length, 1);

    const adminList = await request(app)
      .get("/api/v1/admin/bookings")
      .set("Authorization", `Bearer ${f.adminToken}`);
    assert.equal(adminList.status, 200);
    assert.equal(adminList.body.data.bookings.length, 1);
  });

  it("rejects bookings for invalid service, unverified therapist, outside availability, blocked dates, and past time", async () => {
    const f = await seedMarketplaceFixture();

    const invalidServiceRes = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${f.patient1Token}`)
      .send({
        serviceId: "660000000000000000000099",
        appointmentStart: `${f.dateStr}T09:00:00.000Z`
      });
    assert.equal(invalidServiceRes.status, 404);

    const unverifiedRes = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${f.patient1Token}`)
      .send({
        serviceId: f.unverifiedService._id.toString(),
        appointmentStart: `${f.dateStr}T09:00:00.000Z`
      });
    assert.equal(unverifiedRes.status, 400);

    const pastRes = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${f.patient1Token}`)
      .send({
        serviceId: f.service._id.toString(),
        appointmentStart: "2020-01-01T09:00:00.000Z"
      });
    assert.equal(pastRes.status, 400);

    // Outside 09:00-13:00 availability window.
    const outsideAvailRes = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${f.patient1Token}`)
      .send({
        serviceId: f.service._id.toString(),
        appointmentStart: `${f.dateStr}T15:00:00.000Z`
      });
    assert.equal(outsideAvailRes.status, 400);

    // Block 10:00-11:00 UTC and verify booking inside blocked period fails.
    await TherapistBlockedDate.create({
      therapist: f.therapistProfile._id,
      startDateTime: new Date(`${f.dateStr}T10:00:00.000Z`),
      endDateTime: new Date(`${f.dateStr}T11:00:00.000Z`),
      reason: "Hospital duty"
    });

    const blockedRes = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${f.patient1Token}`)
      .send({
        serviceId: f.service._id.toString(),
        appointmentStart: `${f.dateStr}T10:00:00.000Z`
      });
    assert.equal(blockedRes.status, 400);
  });

  it("prevents sequential and concurrent double booking and frees slot upon cancellation", async () => {
    const f = await seedMarketplaceFixture();
    const targetSlot = `${f.dateStr}T09:00:00.000Z`;

    // Fire 5 simultaneous booking requests for the exact same slot.
    const concurrentRequests = Array.from({ length: 5 }, (_, idx) =>
      request(app)
        .post("/api/v1/bookings")
        .set("Authorization", `Bearer ${idx % 2 === 0 ? f.patient1Token : f.patient2Token}`)
        .send({
          serviceId: f.service._id.toString(),
          appointmentStart: targetSlot,
          timezone: "UTC"
        })
    );

    const results = await Promise.all(concurrentRequests);
    const created = results.filter((r) => r.status === 201);
    const conflicts = results.filter((r) => r.status === 409);

    assert.equal(created.length, 1);
    assert.equal(conflicts.length, 4);

    // Overlapping partial slot (09:30-10:30) also rejected with 409.
    const partialOverlap = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${f.patient2Token}`)
      .send({
        serviceId: f.service._id.toString(),
        appointmentStart: `${f.dateStr}T09:30:00.000Z`,
        timezone: "UTC"
      });
    assert.equal(partialOverlap.status, 409);

    const winnerBooking = created[0].body.data.booking;
    const ownerToken =
      (await Booking.findById(winnerBooking._id)).patient.toString() ===
      winnerBooking.patient._id
        ? results.find((r) => r.status === 201) === results[0] ||
          results.findIndex((r) => r.status === 201) % 2 === 0
          ? f.patient1Token
          : f.patient2Token
        : f.patient1Token;

    // Cancel the winning booking.
    const cancelRes = await request(app)
      .patch(`/api/v1/bookings/${winnerBooking._id}/cancel`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ reason: "Rescheduling" });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.data.booking.status, "cancelled");

    // Slot is now free in /available-slots and can be booked again.
    const slotsRes = await request(app).get(
      `/api/v1/therapists/${f.therapistProfile._id}/available-slots?date=${f.dateStr}&serviceId=${f.service._id}&timezone=UTC`
    );
    assert.equal(slotsRes.status, 200);
    assert.ok(
      slotsRes.body.data.slots.some((slot) => slot.startTimeUtc === targetSlot)
    );

    const rebookRes = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${f.patient2Token}`)
      .send({
        serviceId: f.service._id.toString(),
        appointmentStart: targetSlot,
        timezone: "UTC"
      });
    assert.equal(rebookRes.status, 201);
  });

  it("logs admin audit record when admin cancels an en_route booking", async () => {
    const f = await seedMarketplaceFixture();
    const slotStart = `${f.dateStr}T11:30:00.000Z`;

    const createRes = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${f.patient1Token}`)
      .send({
        serviceId: f.service._id.toString(),
        appointmentStart: slotStart,
        timezone: "UTC"
      });
    const bookingId = createRes.body.data.booking._id;

    await request(app)
      .patch(`/api/v1/bookings/${bookingId}/confirm`)
      .set("Authorization", `Bearer ${f.therapist1Token}`)
      .send({});
    await request(app)
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .set("Authorization", `Bearer ${f.therapist1Token}`)
      .send({ status: "en_route" });

    const adminCancelRes = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${f.adminToken}`)
      .send({ reason: "Emergency weather disruption" });
    assert.equal(adminCancelRes.status, 200);
    assert.equal(adminCancelRes.body.data.booking.status, "cancelled");

    const audit = await AdminAuditLog.findOne({ targetEntityId: bookingId });
    assert.ok(audit);
    assert.equal(audit.action, "BOOKING_CANCELLED_BY_ADMIN");
  });
});
