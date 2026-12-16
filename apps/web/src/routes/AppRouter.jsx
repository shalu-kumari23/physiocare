import { Suspense, lazy } from "react";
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
import Spinner from "../components/common/Spinner.jsx";
import { ROLES } from "../constants/domain.js";
import DashboardLayout from "../layouts/DashboardLayout.jsx";
import PublicLayout from "../layouts/PublicLayout.jsx";
import HomePage from "../pages/public/HomePage.jsx";
import ProtectedRoute from "./ProtectedRoute.jsx";

const ServicesPage = lazy(() => import("../pages/public/ServicesPage.jsx"));
const TherapistsPage = lazy(() => import("../pages/public/TherapistsPage.jsx"));
const TherapistDetailPage = lazy(() =>
  import("../pages/public/TherapistDetailPage.jsx")
);
const AboutPage = lazy(() => import("../pages/public/AboutPage.jsx"));
const ContactPage = lazy(() => import("../pages/public/ContactPage.jsx"));
const LoginPage = lazy(() => import("../pages/auth/LoginPage.jsx"));
const RegisterPage = lazy(() => import("../pages/auth/RegisterPage.jsx"));

const PatientOverviewPage = lazy(() =>
  import("../pages/patient/PatientOverviewPage.jsx")
);
const PatientDiscoverPage = lazy(() =>
  import("../pages/patient/PatientDiscoverPage.jsx")
);
const PatientBookPage = lazy(() =>
  import("../pages/patient/PatientBookPage.jsx")
);
const PatientAppointmentsPage = lazy(() =>
  import("../pages/patient/PatientAppointmentsPage.jsx")
);
const PatientProfilePage = lazy(() =>
  import("../pages/patient/PatientProfilePage.jsx")
);

const TherapistOverviewPage = lazy(() =>
  import("../pages/therapist/TherapistOverviewPage.jsx")
);
const TherapistProfilePage = lazy(() =>
  import("../pages/therapist/TherapistProfilePage.jsx")
);
const TherapistServicesPage = lazy(() =>
  import("../pages/therapist/TherapistServicesPage.jsx")
);
const TherapistAvailabilityPage = lazy(() =>
  import("../pages/therapist/TherapistAvailabilityPage.jsx")
);
const TherapistBlockedDatesPage = lazy(() =>
  import("../pages/therapist/TherapistBlockedDatesPage.jsx")
);
const TherapistAppointmentsPage = lazy(() =>
  import("../pages/therapist/TherapistAppointmentsPage.jsx")
);

const AdminOverviewPage = lazy(() =>
  import("../pages/admin/AdminOverviewPage.jsx")
);
const AdminVerificationsPage = lazy(() =>
  import("../pages/admin/AdminVerificationsPage.jsx")
);
const AdminBookingsPage = lazy(() =>
  import("../pages/admin/AdminBookingsPage.jsx")
);
const AdminUsersPage = lazy(() => import("../pages/admin/AdminUsersPage.jsx"));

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
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Spinner label="Loading page..." />
        </div>
      }
    >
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
    </Suspense>
  );
}
