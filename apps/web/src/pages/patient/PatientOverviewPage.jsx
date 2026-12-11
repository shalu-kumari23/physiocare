import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, CalendarPlus, CheckCircle2, Search, User } from "lucide-react";
import BookingCard from "../../components/cards/BookingCard.jsx";
import Alert from "../../components/common/Alert.jsx";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Spinner from "../../components/common/Spinner.jsx";
import useAuth from "../../hooks/useAuth.js";
import { listMyBookings } from "../../services/booking.service.js";
import { getMyPatientProfile } from "../../services/patient.service.js";
import { extractApiError } from "../../utils/formatters.js";

export default function PatientOverviewPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [upcoming, setUpcoming] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoading(true);
      setError("");
      try {
        const [prof, upcomingRes, recentRes] = await Promise.all([
          getMyPatientProfile(),
          listMyBookings({ upcoming: true, limit: 5 }),
          listMyBookings({ limit: 5 })
        ]);
        if (!active) return;
        setProfile(prof);
        setUpcoming(upcomingRes.bookings || []);
        setRecent(recentRes.bookings || []);
      } catch (err) {
        if (active) setError(extractApiError(err, "Unable to load dashboard."));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <Spinner label="Loading your dashboard..." />;

  const completionChecks = [
    Boolean(profile?.dateOfBirth),
    Boolean(profile?.address),
    Boolean(profile?.city),
    Boolean(profile?.state),
    Boolean(profile?.emergencyContact?.phone)
  ];
  const completedCount = completionChecks.filter(Boolean).length;
  const completionPct = Math.round((completedCount / completionChecks.length) * 100);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.fullName}
          </h1>
          <p className="text-sm text-slate-600">
            Manage your home-visit physiotherapy appointments and care profile.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/patient/discover">
            <Button variant="outline" size="sm">
              <Search className="h-4 w-4" />
              Discover Services
            </Button>
          </Link>
          <Link to="/patient/book">
            <Button size="sm">
              <CalendarPlus className="h-4 w-4" />
              Book Appointment
            </Button>
          </Link>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {/* Summary Metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase text-slate-500">
              Profile Completion
            </span>
            <User className="h-4 w-4 text-teal-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{completionPct}%</p>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-teal-600 transition-all"
              style={{ width: `${completionPct}%` }}
            />
          </div>
          <Link
            to="/patient/profile"
            className="inline-block text-xs font-semibold text-teal-600 hover:underline"
          >
            {completionPct < 100 ? "Complete your profile →" : "Review profile →"}
          </Link>
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase text-slate-500">
              Upcoming Visits
            </span>
            <Calendar className="h-4 w-4 text-sky-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{upcoming.length}</p>
          <p className="text-xs text-slate-500">
            Scheduled appointments from today onward
          </p>
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase text-slate-500">
              Recent Bookings
            </span>
            <CheckCircle2 className="h-4 w-4 text-teal-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{recent.length}</p>
          <Link
            to="/patient/appointments"
            className="inline-block text-xs font-semibold text-teal-600 hover:underline"
          >
            View all appointments →
          </Link>
        </Card>
      </div>

      {/* Upcoming Appointments */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Upcoming Appointments
          </h2>
          <Link
            to="/patient/appointments"
            className="text-sm font-medium text-teal-600 hover:underline"
          >
            Manage all →
          </Link>
        </div>

        {upcoming.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="No upcoming appointments"
            description="Find a verified physiotherapist and book a home-visit session."
            action={
              <Link to="/patient/book">
                <Button size="sm">Book Appointment</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {upcoming.slice(0, 4).map((booking) => (
              <BookingCard key={booking._id} booking={booking} roleView="patient" />
            ))}
          </div>
        )}
      </section>

      {/* Recent Bookings */}
      {recent.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Recent Bookings</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {recent.slice(0, 4).map((booking) => (
              <BookingCard key={booking._id} booking={booking} roleView="patient" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
