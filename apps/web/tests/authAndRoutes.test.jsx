import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../src/context/AuthContext.jsx";
import LoginPage from "../src/pages/auth/LoginPage.jsx";
import RegisterPage from "../src/pages/auth/RegisterPage.jsx";
import ProtectedRoute from "../src/routes/ProtectedRoute.jsx";
import { TOKEN_STORAGE_KEY } from "../src/services/apiClient.js";
import * as authService from "../src/services/auth.service.js";

vi.mock("../src/services/auth.service.js");

describe("PhysioCare Auth, Session Hydration & Protected Routes", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
  });

  it("validates RegisterPage fields, enforces password confirmation, and allows only patient/therapist roles", async () => {
    authService.registerAccount.mockResolvedValue({
      token: "jwt-token-123",
      user: {
        id: "u1",
        fullName: "Test Patient",
        email: "p@example.com",
        role: "patient"
      }
    });

    render(
      <MemoryRouter initialEntries={["/register"]}>
        <AuthProvider>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/patient/overview"
              element={<div>Patient Dashboard Home</div>}
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(
      screen.queryByRole("button", { name: /Admin/i })
    ).not.toBeInTheDocument();

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/Full Name/i), "Test Patient");
    await user.type(screen.getByLabelText(/Email Address/i), "p@example.com");
    await user.type(screen.getByLabelText(/Phone Number/i), "+1 555 010 1000");
    await user.type(screen.getByLabelText(/^Password$/i), "Password123");
    await user.type(screen.getByLabelText("Confirm Password"), "Mismatch123");
    await user.click(screen.getByRole("button", { name: /Create Account/i }));

    expect(screen.getByText(/Passwords do not match/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Confirm Password"));
    await user.type(screen.getByLabelText("Confirm Password"), "Password123");
    await user.click(screen.getByRole("button", { name: /Create Account/i }));

    await waitFor(() => {
      expect(screen.getByText("Patient Dashboard Home")).toBeInTheDocument();
    });
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe("jwt-token-123");
  });

  it("handles invalid login credentials and successful LoginPage redirect", async () => {
    authService.loginAccount
      .mockRejectedValueOnce({
        response: { data: { message: "Invalid email or password." } }
      })
      .mockResolvedValueOnce({
        token: "therapist-jwt",
        user: {
          id: "u2",
          fullName: "Therapist User",
          email: "t@example.com",
          role: "therapist"
        }
      });

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/therapist/overview"
              element={<div>Therapist Dashboard Home</div>}
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/Email Address/i), "t@example.com");
    await user.type(screen.getByLabelText(/^Password$/i), "WrongPass1");
    await user.click(screen.getByRole("button", { name: /Sign In/i }));

    await waitFor(() => {
      expect(
        screen.getByText("Invalid email or password.")
      ).toBeInTheDocument();
    });

    await user.clear(screen.getByLabelText(/^Password$/i));
    await user.type(screen.getByLabelText(/^Password$/i), "CorrectPass1");
    await user.click(screen.getByRole("button", { name: /Sign In/i }));

    await waitFor(() => {
      expect(screen.getByText("Therapist Dashboard Home")).toBeInTheDocument();
    });
  });

  it("hydrates session via /auth/me on refresh, blocks cross-role routes, and clears expired session", async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, "existing-token");
    authService.fetchCurrentUser.mockResolvedValue({
      id: "p1",
      fullName: "Hydrated Patient",
      email: "hydrated@example.com",
      role: "patient"
    });

    render(
      <MemoryRouter initialEntries={["/admin/overview"]}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<div>Login Page</div>} />
            <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
              <Route path="/admin/overview" element={<div>Admin Area</div>} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={["patient"]} />}>
              <Route path="/patient/overview" element={<div>Patient Area</div>} />
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    // Patient attempting /admin/overview is redirected to /patient/overview.
    await waitFor(() => {
      expect(screen.getByText("Patient Area")).toBeInTheDocument();
    });
    expect(screen.queryByText("Admin Area")).not.toBeInTheDocument();

    // Simulating an expired-token unauthorized event logs the user out cleanly.
    act(() => {
      window.dispatchEvent(new CustomEvent("physiocare:unauthorized"));
    });

    await waitFor(() => {
      expect(screen.getByText("Login Page")).toBeInTheDocument();
    });
  });
});
