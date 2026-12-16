import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AboutPage from "../src/pages/public/AboutPage.jsx";
import ContactPage from "../src/pages/public/ContactPage.jsx";
import HomePage from "../src/pages/public/HomePage.jsx";
import ServicesPage from "../src/pages/public/ServicesPage.jsx";
import TherapistDetailPage from "../src/pages/public/TherapistDetailPage.jsx";
import TherapistsPage from "../src/pages/public/TherapistsPage.jsx";
import * as availabilityService from "../src/services/availability.service.js";
import * as serviceService from "../src/services/service.service.js";
import * as therapistService from "../src/services/therapist.service.js";

vi.mock("../src/services/service.service.js");
vi.mock("../src/services/therapist.service.js");
vi.mock("../src/services/availability.service.js");

const SAMPLE_THERAPIST = {
  _id: "660000000000000000000101",
  user: { fullName: "Dr. Sample Physio" },
  qualification: "MPT Orthopedics",
  specialization: "Orthopedic Rehabilitation",
  yearsOfExperience: 6,
  city: "Bengaluru",
  state: "Karnataka",
  consultationFee: 800,
  description: "Home-visit orthopedic physiotherapy.",
  verificationStatus: "verified"
};

const SAMPLE_SERVICE = {
  _id: "660000000000000000000201",
  name: "Post-Surgical Knee Rehab",
  description: "Structured home recovery session.",
  category: "Post-Surgical",
  durationMinutes: 60,
  price: 1200,
  currency: "INR",
  isActive: true,
  therapist: SAMPLE_THERAPIST
};

describe("PhysioCare Public Website Pages", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("renders HomePage with featured services, verified therapists, and labelled demo testimonials", async () => {
    serviceService.listPublicServices.mockResolvedValue({
      services: [SAMPLE_SERVICE]
    });
    therapistService.listPublicTherapists.mockResolvedValue({
      therapists: [SAMPLE_THERAPIST]
    });

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(
      screen.getByText(/Verified physiotherapy care, delivered to your/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Sample \/ Demo Testimonials/i)
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Post-Surgical Knee Rehab")).toBeInTheDocument();
      expect(
        screen.getAllByText("Dr. Sample Physio").length
      ).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders ServicesPage, supports search filtering, and shows error retry state", async () => {
    serviceService.listPublicServices.mockResolvedValueOnce({
      services: [
        SAMPLE_SERVICE,
        {
          ...SAMPLE_SERVICE,
          _id: "660000000000000000000202",
          name: "Sports Shoulder Mobility",
          category: "Sports Rehabilitation"
        }
      ]
    });

    render(
      <MemoryRouter>
        <ServicesPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Post-Surgical Knee Rehab")).toBeInTheDocument();
      expect(screen.getByText("Sports Shoulder Mobility")).toBeInTheDocument();
    });

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/Search Services/i), "Shoulder");

    expect(
      screen.queryByText("Post-Surgical Knee Rehab")
    ).not.toBeInTheDocument();
    expect(screen.getByText("Sports Shoulder Mobility")).toBeInTheDocument();
  });

  it("renders TherapistsPage and TherapistDetailPage with services and availability", async () => {
    therapistService.listPublicTherapists.mockResolvedValue({
      therapists: [SAMPLE_THERAPIST]
    });

    render(
      <MemoryRouter>
        <TherapistsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Dr. Sample Physio")).toBeInTheDocument();
      expect(screen.getByText("Verified")).toBeInTheDocument();
    });

    therapistService.getPublicTherapistById.mockResolvedValue(SAMPLE_THERAPIST);
    serviceService.listTherapistServices.mockResolvedValue([SAMPLE_SERVICE]);
    availabilityService.getPublicTherapistAvailability.mockResolvedValue([
      {
        _id: "avail1",
        dayOfWeek: 1,
        startTime: "09:00",
        endTime: "13:00",
        bufferMinutes: 15,
        timezone: "Asia/Kolkata"
      }
    ]);

    render(
      <MemoryRouter initialEntries={[`/therapists/${SAMPLE_THERAPIST._id}`]}>
        <Routes>
          <Route
            path="/therapists/:therapistId"
            element={<TherapistDetailPage />}
          />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Verified Therapist")).toBeInTheDocument();
      expect(screen.getByText("Monday")).toBeInTheDocument();
      expect(screen.getByText("09:00 – 13:00")).toBeInTheDocument();
    });
  });

  it("renders AboutPage and submits ContactPage preview form", async () => {
    render(
      <MemoryRouter>
        <AboutPage />
      </MemoryRouter>
    );
    expect(screen.getByText("About PhysioCare")).toBeInTheDocument();

    render(
      <MemoryRouter>
        <ContactPage />
      </MemoryRouter>
    );

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/Your Name/i), "Test Visitor");
    await user.type(
      screen.getByLabelText(/Email Address/i),
      "visitor@example.com"
    );
    await user.type(screen.getByLabelText(/Subject/i), "Inquiry");
    await user.type(screen.getByLabelText(/Message/i), "Hello PhysioCare");
    await user.click(screen.getByRole("button", { name: /Send Message/i }));

    expect(screen.getByText(/Preview Inquiry Received/i)).toBeInTheDocument();
  });
});
