import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { AuthProvider } from "../src/context/AuthContext";
import { AppNavigator } from "../src/navigation/AppNavigator";
import * as authService from "../src/services/auth.service";
import * as therapistApi from "../src/services/therapistApi.service";
import { setSecureToken } from "../src/services/tokenStorage";
import { therapistRegisterSchema } from "../src/utils/validators";

jest.mock("../src/services/auth.service");
jest.mock("../src/services/therapistApi.service");

const mockedAuth = authService as jest.Mocked<typeof authService>;
const mockedTherapistApi = therapistApi as jest.Mocked<typeof therapistApi>;

describe("Therapist Mobile Auth, Validation & Role Protection", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await setSecureToken(null);
    mockedTherapistApi.listMyBookings.mockResolvedValue({
      bookings: [],
      pagination: { total: 0 }
    });
    mockedTherapistApi.listMyServices.mockResolvedValue([]);
  });

  test("validates therapist registration fields", () => {
    const bad = therapistRegisterSchema.safeParse({
      fullName: "X",
      email: "bad",
      phone: "1",
      password: "abc",
      confirmPassword: "def"
    });
    expect(bad.success).toBe(false);

    const good = therapistRegisterSchema.safeParse({
      fullName: "Dr. Kabir Physio",
      email: "kabir@example.com",
      phone: "+91 9876543211",
      password: "Password123",
      confirmPassword: "Password123"
    });
    expect(good.success).toBe(true);
  });

  test("blocks patient credentials from accessing therapist dashboard", async () => {
    mockedAuth.loginTherapist.mockResolvedValue({
      token: "jwt-patient-token",
      user: {
        id: "p1",
        fullName: "Patient Account",
        email: "patient@example.com",
        phone: "9999999999",
        role: "patient",
        isActive: true
      }
    });

    await render(
      <AuthProvider>
        <AppNavigator />
      </AuthProvider>
    );

    const signInBtn = await screen.findByText(/Already registered/i);
    await fireEvent.press(signInBtn);

    const emailInput = await screen.findByPlaceholderText("clinician@example.com");
    await fireEvent.changeText(emailInput, "patient@example.com");
    await fireEvent.changeText(
      screen.getByPlaceholderText("Enter your password"),
      "Password123"
    );
    await fireEvent.press(screen.getByTestId("therapist-login-submit"));

    await waitFor(() =>
      expect(
        screen.getByText(/exclusively for verified and onboarding PhysioCare physiotherapists/i)
      ).toBeTruthy()
    );
    expect(screen.queryByText(/Pending Requests/i)).toBeNull();
  });

  test("allows therapist login and renders pending verification status on dashboard", async () => {
    mockedAuth.loginTherapist.mockResolvedValue({
      token: "jwt-therapist-token",
      user: {
        id: "t1",
        fullName: "Dr. Kabir Physio",
        email: "kabir@example.com",
        phone: "9876543211",
        role: "therapist",
        isActive: true
      }
    });
    mockedTherapistApi.getMyTherapistProfile.mockResolvedValue({
      _id: "tp1",
      user: "t1",
      verificationStatus: "pending",
      yearsOfExperience: 4
    });

    await render(
      <AuthProvider>
        <AppNavigator />
      </AuthProvider>
    );

    const signInBtn = await screen.findByText(/Already registered/i);
    await fireEvent.press(signInBtn);

    const emailInput = await screen.findByPlaceholderText("clinician@example.com");
    await fireEvent.changeText(emailInput, "kabir@example.com");
    await fireEvent.changeText(
      screen.getByPlaceholderText("Enter your password"),
      "Password123"
    );
    await fireEvent.press(screen.getByTestId("therapist-login-submit"));

    await waitFor(() =>
      expect(screen.getByText("Pending Review")).toBeTruthy()
    );
  });
});
