import { Navigate, Route, Routes } from "react-router-dom";
import {
  BriefcaseMedical,
  Calendar,
  CalendarOff,
  CalendarPlus,
  Clock,
  LayoutDashboard,
  Search,
  ShieldCheck,
  User,
  Users
} from "lucide-react";
import { ROLES } from "../constants/domain.js";
import DashboardLayout from "../layouts/DashboardLayout.jsx";
import PublicLayout from "../layouts/PublicLayout.jsx";
import AdminBookingsPage from "../pages/admin/AdminBookingsPage.jsx";
import AdminOverviewPage from "../pages/admin/AdminOverviewPage.jsx";
import AdminUsersPage from "../pages/admin/AdminUsersPage.jsx";
import AdminVerificationsPage from "../pages/admin/AdminVerificationsPage.jsx";
import LoginPage from "../pages/auth/LoginPage.jsx";
import RegisterPage from "../pages/auth/RegisterPage.jsx";
import PatientAppointmentsPage from "../pages/patient/PatientAppointmentsPage.jsx";
import PatientBookPage from "../pages/patient/PatientBookPage.jsx";
import PatientDiscoverPage from "../pages/patient/PatientDiscoverPage.jsx";
import PatientOverviewPage from "../pages/patient/PatientOverviewPage.jsx";
import PatientProfilePage from "../pages/patient/PatientProfilePage.jsx";
import AboutPage from "../pages/public/AboutPage.jsx";
import ContactPage from "../pages/public/ContactPage.jsx";
import HomePage from "../pages/public/HomePage.jsx";
import ServicesPage from "../pages/public/ServicesPage.jsx";
import TherapistDetailPage from "../pages/public/TherapistDetailPage.jsx";
import TherapistsPage from "../pages/public/TherapistsPage.jsx";
import TherapistAppointmentsPage from "../pages/therapist/TherapistAppointmentsPage.jsx";
import TherapistAvailabilityPage from "../pages/therapist/TherapistAvailabilityPage.jsx";
import TherapistBlockedDatesPage from "../pages/therapist/TherapistBlockedDatesPage.jsx";
import TherapistOverviewPage from "../pages/therapist/TherapistOverviewPage.jsx";
import TherapistProfilePage from "../pages/therapist/TherapistProfilePage.jsx";
import TherapistServicesPage from "../pages/therapist/TherapistServicesPage.jsx";
import ProtectedRoute from "./ProtectedRoute.jsx";

const PATIENT_NAV = [
  { to: "/patient/overview", label: "Overview", icon: LayoutDashboard },
  { to: "/patient/discover", label: "Discover Services", icon: Search },
  { to: "/patient/book", label: "Book Appointment", icon: CalendarPlus },
  { to: "/patient/appointments", label: "My Appointments", icon: Calendar },
  { to: "/patient/profile", label: "Profile & Care Info", icon: User }
];

const THERAPIST_NAV = [
  { to: "/therapist/overview", label: "Overview", icon: LayoutDashboard },
  { to: "/therapist/profile", label: "Profile & Credentials", icon: User },
  { to: "/therapist/services", label: "Services", icon: BriefcaseMedical },
  { to: "/therapist/availability", label: "Availability", icon: Clock },
  { to: "/therapist/blocked-dates", label: "Blocked Dates", icon: CalendarOff },
  { to: "/therapist/appointments", label: "Appointments", icon: Calendar }
];

const ADMIN_NAV = [
  { to: "/admin/overview", label: "Overview", icon: LayoutDashboard },
  { to: "/admin/verifications", label: "Verifications", icon: ShieldCheck },
  { to: "/admin/bookings", label: "Bookings", icon: Calendar },
  { to: "/admin/users", label: "User Scope", icon: Users }
];

export default function AppRouter() {
  return (
    <Routes>
      {/* Public Website & Auth */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/therapists" element={<TherapistsPage />} />
        <Route path="/therapists/:therapistId" element={<TherapistDetailPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Patient Protected Dashboard */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.PATIENT]} />}>
        <Route
          path="/patient"
          element={<DashboardLayout title="Patient Portal" navItems={PATIENT_NAV} />}
        >
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<PatientOverviewPage />} />
          <Route path="discover" element={<PatientDiscoverPage />} />
          <Route path="book" element={<PatientBookPage />} />
          <Route path="appointments" element={<PatientAppointmentsPage />} />
          <Route path="profile" element={<PatientProfilePage />} />
        </Route>
      </Route>

      {/* Therapist Protected Dashboard */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.THERAPIST]} />}>
        <Route
          path="/therapist"
          element={
            <DashboardLayout title="Therapist Portal" navItems={THERAPIST_NAV} />
          }
        >
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<TherapistOverviewPage />} />
          <Route path="profile" element={<TherapistProfilePage />} />
          <Route path="services" element={<TherapistServicesPage />} />
          <Route path="availability" element={<TherapistAvailabilityPage />} />
          <Route path="blocked-dates" element={<TherapistBlockedDatesPage />} />
          <Route path="appointments" element={<TherapistAppointmentsPage />} />
        </Route>
      </Route>

      {/* Admin Protected Dashboard */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
        <Route
          path="/admin"
          element={<DashboardLayout title="Admin Portal" navItems={ADMIN_NAV} />}
        >
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<AdminOverviewPage />} />
          <Route path="verifications" element={<AdminVerificationsPage />} />
          <Route path="bookings" element={<AdminBookingsPage />} />
          <Route path="users" element={<AdminUsersPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
