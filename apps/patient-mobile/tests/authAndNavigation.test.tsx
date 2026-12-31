import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { AppNavigator } from "../src/navigation/AppNavigator";
import * as authService from "../src/services/auth.service";
import * as patientApi from "../src/services/patientApi.service";
import { setSecureToken } from "../src/services/tokenStorage";
import { AuthProvider } from "../src/context/AuthContext";
import { patientRegisterSchema } from "../src/utils/validators";

jest.mock("../src/services/auth.service");
jest.mock("../src/services/patientApi.service");

const mockedAuth = authService as jest.Mocked<typeof authService>;
const mockedPatientApi = patientApi as jest.Mocked<typeof patientApi>;

describe("Patient Mobile Auth, Validation & Protected Navigation", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await setSecureToken(null);
    mockedPatientApi.listPublicTherapists.mockResolvedValue({
      therapists: [],
      pagination: { page: 1, limit: 4, total: 0, totalPages: 1 }
    });
    mockedPatientApi.listMyBookings.mockResolvedValue({
      bookings: [],
      pagination: { page: 1, limit: 2, total: 0, totalPages: 1 }
    });
  });

  test("validates patient registration fields accurately", () => {
    const bad = patientRegisterSchema.safeParse({
      fullName: "A",
      email: "bad-email",
      phone: "12",
      password: "short",
      confirmPassword: "other"
    });
    expect(bad.success).toBe(false);

    const good = patientRegisterSchema.safeParse({
      fullName: "Asha Patient",
      email: "asha@example.com",
      phone: "+91 9876543210",
      password: "Password123",
      confirmPassword: "Password123"
    });
    expect(good.success).toBe(true);
  });

  test("rejects therapist credentials in patient app login and protects navigation", async () => {
    mockedAuth.loginPatient.mockResolvedValue({
      token: "jwt-therapist-token",
      user: {
        id: "u1",
        fullName: "Clinician Account",
        email: "doc@example.com",
        phone: "9999999999",
        role: "therapist",
        isActive: true
      }
    });

    await render(
      <AuthProvider>
        <AppNavigator />
      </AuthProvider>
    );

    const signInNavBtn = await screen.findByText(/Already have an account/i);
    await fireEvent.press(signInNavBtn);

    const emailInput = await screen.findByPlaceholderText("patient@example.com");
    await fireEvent.changeText(emailInput, "doc@example.com");
    await fireEvent.changeText(
      screen.getByPlaceholderText("Enter your password"),
      "Password123"
    );
    await fireEvent.press(screen.getByTestId("login-submit-button"));

    await waitFor(() =>
      expect(
        screen.getByText(/exclusively for PhysioCare patients/i)
      ).toBeTruthy()
    );
    expect(screen.queryByText(/Book verified physiotherapy care/i)).toBeNull();
  });

  test("allows patient login and opens protected Home tab", async () => {
    mockedAuth.loginPatient.mockResolvedValue({
      token: "jwt-patient-token",
      user: {
        id: "p1",
        fullName: "Asha Patient",
        email: "asha@example.com",
        phone: "9876543210",
        role: "patient",
        isActive: true
      }
    });
    mockedPatientApi.getMyPatientProfile.mockResolvedValue({
      _id: "prof1",
      user: "p1",
      city: "Bengaluru",
      state: "Karnataka"
    });

    await render(
      <AuthProvider>
        <AppNavigator />
      </AuthProvider>
    );

    const signInNavBtn = await screen.findByText(/Already have an account/i);
    await fireEvent.press(signInNavBtn);

    const emailInput = await screen.findByPlaceholderText("patient@example.com");
    await fireEvent.changeText(emailInput, "asha@example.com");
    await fireEvent.changeText(
      screen.getByPlaceholderText("Enter your password"),
      "Password123"
    );
    await fireEvent.press(screen.getByTestId("login-submit-button"));

    await waitFor(() =>
      expect(screen.getByText(/Book verified physiotherapy care/i)).toBeTruthy()
    );
  });
});
