import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { AuthContext, type AuthContextValue } from "../src/context/AuthContext";
import { ExploreScreen } from "../src/screens/discovery/ExploreScreen";
import { BookingFlowScreen } from "../src/screens/booking/BookingFlowScreen";
import { AppointmentsScreen } from "../src/screens/appointments/AppointmentsScreen";
import { EditProfileScreen } from "../src/screens/profile/EditProfileScreen";
import * as patientApi from "../src/services/patientApi.service";

jest.mock("../src/services/patientApi.service");
const mockedApi = patientApi as jest.Mocked<typeof patientApi>;

const mockAuthValue: AuthContextValue = {
  user: {
    id: "p1",
    fullName: "Asha Patient",
    email: "asha@example.com",
    phone: "+91 9876543210",
    role: "patient",
    isActive: true
  },
  profile: {
    _id: "prof1",
    user: "p1",
    address: "100 Indiranagar Main Rd",
    city: "Bengaluru",
    state: "Karnataka"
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

const Stack = createNativeStackNavigator();
const PlaceholderScreen = () => null;

async function renderInNav(component: React.ComponentType<any>, initialParams?: any) {
  return render(
    <AuthContext.Provider value={mockAuthValue}>
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen
            name="TestScreen"
            component={component}
            initialParams={initialParams}
          />
          <Stack.Screen name="BookingDetail" component={PlaceholderScreen} />
          <Stack.Screen name="LocationManager" component={PlaceholderScreen} />
          <Stack.Screen name="TherapistDetail" component={PlaceholderScreen} />
          <Stack.Screen name="BookingFlow" component={PlaceholderScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </AuthContext.Provider>
  );
}

describe("Patient Workflows: Discovery, Booking Conflict, Appointments & Profile", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("renders verified services & therapists in ExploreScreen", async () => {
    mockedApi.listPublicServices.mockResolvedValue({
      services: [
        {
          _id: "svc1",
          name: "Orthopedic Knee Rehab",
          category: "Orthopedic",
          durationMinutes: 60,
          price: 1200,
          currency: "INR",
          isActive: true,
          therapist: {
            _id: "th1",
            user: { _id: "tu1", fullName: "Dr. Meera Physio" },
            qualification: "MPT Ortho",
            city: "Bengaluru",
            verificationStatus: "verified"
          }
        }
      ],
      pagination: { page: 1, limit: 50, total: 1, totalPages: 1 }
    });
    mockedApi.listPublicTherapists.mockResolvedValue({
      therapists: [
        {
          _id: "th1",
          user: { _id: "tu1", fullName: "Dr. Meera Physio" },
          specialization: "Orthopedic",
          qualification: "MPT Ortho",
          yearsOfExperience: 6,
          city: "Bengaluru",
          consultationFee: 800,
          verificationStatus: "verified"
        }
      ],
      pagination: { page: 1, limit: 50, total: 1, totalPages: 1 }
    });

    await renderInNav(ExploreScreen);

    await waitFor(() =>
      expect(screen.getByText("Orthopedic Knee Rehab")).toBeTruthy()
    );

    await fireEvent.press(screen.getByText("Therapists (1)"));
    await waitFor(() =>
      expect(screen.getByText("Dr. Meera Physio")).toBeTruthy()
    );
  });

  test("handles HTTP 409 slot conflict by refreshing available slots", async () => {
    mockedApi.listPublicTherapists.mockResolvedValue({
      therapists: [
        {
          _id: "th1",
          user: { _id: "tu1", fullName: "Dr. Meera Physio" },
          verificationStatus: "verified"
        }
      ],
      pagination: { page: 1, limit: 50, total: 1, totalPages: 1 }
    });
    mockedApi.listTherapistServices.mockResolvedValue([
      {
        _id: "svc1",
        therapist: "th1",
        name: "Orthopedic Knee Rehab",
        category: "Orthopedic",
        durationMinutes: 60,
        price: 1200,
        currency: "INR",
        isActive: true
      }
    ]);
    mockedApi.getAvailableSlots
      .mockResolvedValueOnce({
        therapistId: "th1",
        serviceId: "svc1",
        date: "2026-12-20",
        timezone: "Asia/Kolkata",
        durationMinutes: 60,
        slots: [
          {
            startTimeUtc: "2026-12-20T04:30:00.000Z",
            endTimeUtc: "2026-12-20T05:30:00.000Z",
            startTimeLocal: "2026-12-20 10:00",
            endTimeLocal: "2026-12-20 11:00",
            dateLocal: "2026-12-20",
            timezone: "Asia/Kolkata"
          }
        ]
      })
      .mockResolvedValueOnce({
        therapistId: "th1",
        serviceId: "svc1",
        date: "2026-12-20",
        timezone: "Asia/Kolkata",
        durationMinutes: 60,
        slots: [
          {
            startTimeUtc: "2026-12-20T06:00:00.000Z",
            endTimeUtc: "2026-12-20T07:00:00.000Z",
            startTimeLocal: "2026-12-20 11:30",
            endTimeLocal: "2026-12-20 12:30",
            dateLocal: "2026-12-20",
            timezone: "Asia/Kolkata"
          }
        ]
      });

    mockedApi.createBooking.mockRejectedValueOnce({
      response: { status: 409, data: { message: "Slot already booked" } }
    });

    await renderInNav(BookingFlowScreen, {
      therapistId: "th1",
      serviceId: "svc1"
    });

    const firstSlot = await screen.findByText("10:00");
    await fireEvent.press(firstSlot);
    await fireEvent.press(screen.getByTestId("confirm-booking-button"));

    await waitFor(() =>
      expect(
        screen.getByText(/just reserved by another patient/i)
      ).toBeTruthy()
    );
    await waitFor(() => expect(screen.getByText("11:30")).toBeTruthy());
  });

  test("displays appointment history and supports cancellation", async () => {
    mockedApi.listMyBookings.mockResolvedValue({
      bookings: [
        {
          _id: "b1",
          patient: "p1",
          therapist: {
            _id: "th1",
            user: { _id: "tu1", fullName: "Dr. Meera Physio" },
            verificationStatus: "verified"
          },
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
      pagination: { page: 1, limit: 50, total: 1, totalPages: 1 }
    });
    mockedApi.cancelBooking.mockResolvedValue({
      _id: "b1",
      status: "cancelled"
    } as any);

    await renderInNav(AppointmentsScreen);

    await waitFor(() =>
      expect(screen.getByText("Orthopedic Knee Rehab")).toBeTruthy()
    );
    await fireEvent.press(screen.getByText("Cancel"));
    await waitFor(() =>
      expect(screen.getByText("Cancel Appointment")).toBeTruthy()
    );
    await fireEvent.press(screen.getByText("Confirm Cancel"));

    await waitFor(() =>
      expect(mockedApi.cancelBooking).toHaveBeenCalledWith("b1", "")
    );
  });

  test("updates patient profile fields via PUT /patients/me", async () => {
    mockedApi.updateMyPatientProfile.mockResolvedValue({
      ...mockAuthValue.profile!,
      city: "Pune"
    });

    await renderInNav(EditProfileScreen);

    await fireEvent.changeText(screen.getByLabelText("City"), "Pune");
    await fireEvent.press(screen.getByTestId("save-patient-profile-button"));

    await waitFor(() =>
      expect(mockedApi.updateMyPatientProfile).toHaveBeenCalledWith(
        expect.objectContaining({ city: "Pune" })
      )
    );
  });
});
