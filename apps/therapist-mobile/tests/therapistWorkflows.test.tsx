import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { AuthContext, type AuthContextValue } from "../src/context/AuthContext";
import { AvailabilityScreen } from "../src/screens/availability/AvailabilityScreen";
import { BookingsScreen } from "../src/screens/bookings/BookingsScreen";
import { EditTherapistProfileScreen } from "../src/screens/profile/EditTherapistProfileScreen";
import { ServicesScreen } from "../src/screens/services/ServicesScreen";
import { VisitDetailScreen } from "../src/screens/visits/VisitDetailScreen";
import * as therapistApi from "../src/services/therapistApi.service";
import type { TherapistProfile } from "../src/types/api";

jest.mock("../src/services/therapistApi.service");
const mockedApi = therapistApi as jest.Mocked<typeof therapistApi>;

function makeAuth(verificationStatus: TherapistProfile["verificationStatus"]): AuthContextValue {
  return {
    user: {
      id: "t1",
      fullName: "Dr. Kabir Physio",
      email: "kabir@example.com",
      phone: "+91 9876543211",
      role: "therapist",
      isActive: true
    },
    profile: {
      _id: "tp1",
      user: "t1",
      qualification: "MPT",
      specialization: "Sports Rehab",
      yearsOfExperience: 5,
      city: "Bengaluru",
      state: "Karnataka",
      consultationFee: 900,
      verificationStatus
    },
    loading: false,
    sessionMessage: "",
    clearSessionMessage: jest.fn(),
    login: jest.fn(),
    register: jest.fn(),
    logout: jest.fn(),
    refreshProfile: jest.fn(),
    setProfileState: jest.fn()
  };
}

const Stack = createNativeStackNavigator();
const PlaceholderScreen = () => null;

async function renderScreen(
  component: React.ComponentType<any>,
  authValue: AuthContextValue,
  initialParams?: any
) {
  return render(
    <AuthContext.Provider value={authValue}>
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen
            name="TestScreen"
            component={component}
            initialParams={initialParams}
          />
          <Stack.Screen name="VisitDetail" component={PlaceholderScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </AuthContext.Provider>
  );
}

describe("Therapist Workflows: Services, Availability, Booking Lifecycle & Profile", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("locks service publishing when therapist is unverified", async () => {
    mockedApi.listMyServices.mockResolvedValue([]);
    await renderScreen(ServicesScreen, makeAuth("pending"));

    await waitFor(() =>
      expect(screen.getByText(/Publishing services is locked/i)).toBeTruthy()
    );
    expect(screen.queryByText("Add")).toBeNull();
  });

  test("allows verified therapist to create a service", async () => {
    mockedApi.listMyServices.mockResolvedValue([]);
    mockedApi.createService.mockResolvedValue({
      _id: "svc1",
      therapist: "tp1",
      name: "Shoulder Mobility Session",
      category: "Orthopedic",
      durationMinutes: 60,
      price: 1200,
      currency: "INR",
      isActive: true
    });

    await renderScreen(ServicesScreen, makeAuth("verified"));

    const addBtn = await screen.findByText("Add");
    await fireEvent.press(addBtn);

    await fireEvent.changeText(
      screen.getByPlaceholderText("e.g., Post-ACL Home Rehabilitation"),
      "Shoulder Mobility Session"
    );
    await fireEvent.changeText(screen.getByPlaceholderText("1200"), "1200");
    await fireEvent.press(screen.getByTestId("save-service-button"));

    await waitFor(() =>
      expect(mockedApi.createService).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Shoulder Mobility Session",
          price: 1200,
          durationMinutes: 60
        })
      )
    );
  });

  test("validates invalid time ranges and saves weekly availability", async () => {
    mockedApi.getMyAvailability.mockResolvedValue([]);
    mockedApi.listMyBlockedDates.mockResolvedValue([]);
    mockedApi.createAvailability.mockResolvedValue({
      _id: "av1",
      therapist: "tp1",
      dayOfWeek: 1,
      startTime: "09:00",
      endTime: "13:00",
      slotDurationMinutes: 60,
      bufferMinutes: 15,
      timezone: "Asia/Kolkata",
      isActive: true
    });

    await renderScreen(AvailabilityScreen, makeAuth("verified"));

    const saveBtn = await screen.findByTestId("save-availability-button");

    await fireEvent.changeText(screen.getByPlaceholderText("17:00"), "08:00");
    await fireEvent.press(saveBtn);

    await waitFor(() =>
      expect(
        screen.getByText(/End time must be strictly after start time/i)
      ).toBeTruthy()
    );
    expect(mockedApi.createAvailability).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByPlaceholderText("17:00"), "13:00");
    await fireEvent.press(saveBtn);

    await waitFor(() =>
      expect(mockedApi.createAvailability).toHaveBeenCalledWith(
        expect.objectContaining({
          startTime: "09:00",
          endTime: "13:00"
        })
      )
    );
  });

  test("confirms requested booking and transitions lifecycle steps", async () => {
    mockedApi.listMyBookings.mockResolvedValue({
      bookings: [
        {
          _id: "b1",
          patient: { _id: "p1", fullName: "Asha Patient", phone: "9876543210" },
          therapist: "tp1",
          service: "svc1",
          serviceSnapshot: {
            name: "Orthopedic Knee Rehab",
            category: "Orthopedic",
            durationMinutes: 60,
            price: 1200,
            currency: "INR"
          },
          appointmentStart: "2026-12-22T05:00:00.000Z",
          appointmentEnd: "2026-12-22T06:00:00.000Z",
          timezone: "Asia/Kolkata",
          status: "requested"
        }
      ],
      pagination: { total: 1 }
    });
    mockedApi.confirmBooking.mockResolvedValue({} as any);

    await renderScreen(BookingsScreen, makeAuth("verified"));
    const confirmBtn = await screen.findByText("Confirm");
    await fireEvent.press(confirmBtn);
    await waitFor(() =>
      expect(mockedApi.confirmBooking).toHaveBeenCalledWith(
        "b1",
        "Confirmed by physiotherapist"
      )
    );

    mockedApi.getBookingById.mockResolvedValue({
      _id: "b2",
      patient: { _id: "p1", fullName: "Asha Patient", phone: "9876543210" },
      therapist: "tp1",
      service: "svc1",
      serviceSnapshot: {
        name: "Orthopedic Knee Rehab",
        category: "Orthopedic",
        durationMinutes: 60,
        price: 1200,
        currency: "INR"
      },
      appointmentStart: "2026-12-22T05:00:00.000Z",
      appointmentEnd: "2026-12-22T06:00:00.000Z",
      timezone: "Asia/Kolkata",
      status: "confirmed",
      statusHistory: []
    });
    mockedApi.updateBookingStatus.mockResolvedValue({
      _id: "b2",
      patient: { _id: "p1", fullName: "Asha Patient" },
      therapist: "tp1",
      service: "svc1",
      serviceSnapshot: {
        name: "Orthopedic Knee Rehab",
        category: "Orthopedic",
        durationMinutes: 60,
        price: 1200,
        currency: "INR"
      },
      appointmentStart: "2026-12-22T05:00:00.000Z",
      appointmentEnd: "2026-12-22T06:00:00.000Z",
      timezone: "Asia/Kolkata",
      status: "en_route",
      statusHistory: []
    });

    await renderScreen(VisitDetailScreen, makeAuth("verified"), { bookingId: "b2" });
    const advanceBtn = await screen.findByTestId("visit-advance-button");
    await fireEvent.press(advanceBtn);

    await waitFor(() =>
      expect(mockedApi.updateBookingStatus).toHaveBeenCalledWith("b2", {
        status: "en_route"
      })
    );
  });

  test("updates therapist profile credentials via PUT /therapists/me", async () => {
    mockedApi.updateMyTherapistProfile.mockResolvedValue({
      _id: "tp1",
      user: "t1",
      qualification: "MPT Ortho",
      specialization: "Sports Rehab",
      yearsOfExperience: 5,
      city: "Hyderabad",
      state: "Telangana",
      consultationFee: 900,
      verificationStatus: "verified"
    });

    await renderScreen(EditTherapistProfileScreen, makeAuth("verified"));

    await fireEvent.changeText(screen.getByLabelText("City"), "Hyderabad");
    await fireEvent.press(screen.getByTestId("save-therapist-profile-button"));

    await waitFor(() =>
      expect(mockedApi.updateMyTherapistProfile).toHaveBeenCalledWith(
        expect.objectContaining({ city: "Hyderabad" })
      )
    );
  });
});
