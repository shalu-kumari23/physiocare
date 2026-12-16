import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BookingWizard from "../src/components/booking/BookingWizard.jsx";
import AdminOverviewPage from "../src/pages/admin/AdminOverviewPage.jsx";
import AdminVerificationsPage from "../src/pages/admin/AdminVerificationsPage.jsx";
import TherapistAvailabilityPage from "../src/pages/therapist/TherapistAvailabilityPage.jsx";
import TherapistServicesPage from "../src/pages/therapist/TherapistServicesPage.jsx";
import * as adminService from "../src/services/admin.service.js";
import * as availabilityService from "../src/services/availability.service.js";
import * as bookingService from "../src/services/booking.service.js";
import * as serviceService from "../src/services/service.service.js";
import * as therapistService from "../src/services/therapist.service.js";

vi.mock("../src/services/therapist.service.js");
vi.mock("../src/services/service.service.js");
vi.mock("../src/services/availability.service.js");
vi.mock("../src/services/booking.service.js");
vi.mock("../src/services/admin.service.js");

const THERAPIST = {
  _id: "660000000000000000000301",
  user: { fullName: "Dr. Rehab Specialist", email: "rehab@example.com" },
  qualification: "MPT",
  specialization: "Orthopedic",
  city: "Bengaluru",
  verificationStatus: "verified"
};

const SERVICE = {
  _id: "660000000000000000000401",
  name: "Home Knee Session",
  category: "Orthopedic",
  durationMinutes: 60,
  price: 1200,
  currency: "INR",
  isActive: true
};

describe("PhysioCare Dashboards & BookingWizard Integration", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("completes BookingWizard flow, refreshes slots on 409 conflict, and shows requested status", async () => {
    therapistService.listPublicTherapists.mockResolvedValue({
      therapists: [THERAPIST]
    });
    serviceService.listTherapistServices.mockResolvedValue([SERVICE]);
    availabilityService.getAvailableSlots
      .mockResolvedValueOnce({
        slots: [
          {
            startTimeUtc: "2030-06-01T09:00:00.000Z",
            endTimeUtc: "2030-06-01T10:00:00.000Z",
            startTimeLocal: "2030-06-01T09:00:00",
            endTimeLocal: "2030-06-01T10:00:00",
            dateLocal: "2030-06-01",
            timezone: "UTC"
          }
        ]
      })
      .mockResolvedValueOnce({
        slots: [
          {
            startTimeUtc: "2030-06-01T10:15:00.000Z",
            endTimeUtc: "2030-06-01T11:15:00.000Z",
            startTimeLocal: "2030-06-01T10:15:00",
            endTimeLocal: "2030-06-01T11:15:00",
            dateLocal: "2030-06-01",
            timezone: "UTC"
          }
        ]
      });

    bookingService.createBooking
      .mockRejectedValueOnce({
        response: { status: 409, data: { message: "Slot reserved" } }
      })
      .mockResolvedValueOnce({
        _id: "660000000000000000000501",
        status: "requested",
        appointmentStart: "2030-06-01T10:15:00.000Z",
        timezone: "UTC",
        serviceSnapshot: SERVICE,
        therapist: THERAPIST
      });

    render(
      <MemoryRouter>
        <BookingWizard />
      </MemoryRouter>
    );

    const user = userEvent.setup();
    await waitFor(() => {
      expect(
        screen.getByRole("option", { name: /Dr. Rehab Specialist/i })
      ).toBeInTheDocument();
    });

    await user.selectOptions(
      screen.getByLabelText(/1\. Choose Physiotherapist/i),
      THERAPIST._id
    );

    await waitFor(() => {
      expect(
        screen.getByRole("option", { name: /Home Knee Session/i })
      ).toBeInTheDocument();
    });
    await user.selectOptions(
      screen.getByLabelText(/2\. Choose Service/i),
      SERVICE._id
    );

    await user.click(
      screen.getByRole("button", { name: /Check Available Slots/i })
    );

    await waitFor(() => {
      expect(screen.getByText(/09:00 – 10:00/i)).toBeInTheDocument();
    });
    await user.click(screen.getByText(/09:00 – 10:00/i));
    await user.click(
      screen.getByRole("button", { name: /Submit Booking Request/i })
    );

    // 409 conflict refreshes slots automatically.
    await waitFor(() => {
      expect(
        screen.getByText(/slot was just reserved by another patient/i)
      ).toBeInTheDocument();
      expect(screen.getByText(/10:15 – 11:15/i)).toBeInTheDocument();
    });

    await user.click(screen.getByText(/10:15 – 11:15/i));
    await user.click(
      screen.getByRole("button", { name: /Submit Booking Request/i })
    );

    await waitFor(() => {
      expect(screen.getByText(/Booking Request Submitted/i)).toBeInTheDocument();
      expect(screen.getByText(/Status: requested/i)).toBeInTheDocument();
    });
  });

  it("blocks unverified therapist from adding services and shows saved availability via getMyAvailability", async () => {
    therapistService.getMyTherapistProfile.mockResolvedValue({
      ...THERAPIST,
      verificationStatus: "pending"
    });
    serviceService.listMyServices.mockResolvedValue([]);
    availabilityService.getMyAvailability.mockResolvedValue([
      {
        _id: "a1",
        dayOfWeek: 1,
        startTime: "09:00",
        endTime: "12:00",
        slotDurationMinutes: 60,
        bufferMinutes: 15,
        timezone: "Asia/Kolkata"
      }
    ]);

    render(
      <MemoryRouter>
        <TherapistServicesPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Verification Required/i)).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /Add New Service/i })
      ).toBeDisabled();
    });

    render(
      <MemoryRouter>
        <TherapistAvailabilityPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Monday")).toBeInTheDocument();
      expect(screen.getByText("09:00 – 12:00")).toBeInTheDocument();
    });
  });

  it("renders AdminOverviewPage from /admin/overview and requires notes when rejecting verification", async () => {
    adminService.getAdminOverview.mockResolvedValue({
      users: { totalPatients: 4, totalTherapists: 2, totalAdmins: 1 },
      verifications: { pending: 1, under_review: 0, verified: 1, rejected: 0 },
      bookings: {
        total: 3,
        requested: 1,
        confirmed: 1,
        en_route: 0,
        in_progress: 0,
        completed: 1,
        cancelled: 0
      },
      services: { totalActive: 2 }
    });

    render(
      <MemoryRouter>
        <AdminOverviewPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Total Patients")).toBeInTheDocument();
      expect(screen.getByText("4")).toBeInTheDocument();
    });

    const pendingTherapist = {
      ...THERAPIST,
      verificationStatus: "pending",
      verificationHistory: []
    };
    adminService.listAdminTherapists.mockResolvedValue({
      therapists: [pendingTherapist]
    });
    adminService.getAdminTherapistById.mockResolvedValue(pendingTherapist);

    render(
      <MemoryRouter>
        <AdminVerificationsPage />
      </MemoryRouter>
    );

    const user = userEvent.setup();
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /^Review$/i })
      ).toBeInTheDocument();
    });
    await user.click(screen.getByRole("button", { name: /^Review$/i }));

    await waitFor(() => {
      expect(
        screen.getByLabelText(/Set Verification Status/i)
      ).toBeInTheDocument();
    });

    await user.selectOptions(
      screen.getByLabelText(/Set Verification Status/i),
      "rejected"
    );
    await user.click(screen.getByRole("button", { name: /Update Status/i }));

    expect(
      screen.getByText(/Verification notes are required when rejecting/i)
    ).toBeInTheDocument();
  });
});
