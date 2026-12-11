import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BriefcaseMedical,
  Calendar,
  Clock,
  ShieldAlert,
  ShieldCheck
} from "lucide-react";
import BookingCard from "../../components/cards/BookingCard.jsx";
import Alert from "../../components/common/Alert.jsx";
import Badge from "../../components/common/Badge.jsx";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Spinner from "../../components/common/Spinner.jsx";
import { VERIFICATION_STATUS_META } from "../../constants/domain.js";
import useAuth from "../../hooks/useAuth.js";
import { listMyBookings } from "../../services/booking.service.js";
import { listTherapistServices } from "../../services/service.service.js";
import { getMyTherapistProfile } from "../../services/therapist.service.js";
import { extractApiError } from "../../utils/formatters.js";

export default function TherapistOverviewPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [servicesCount, setServicesCount] = useState(0);
  const [upcoming, setUpcoming] = useState([]);
  const [requestedCount, setRequestedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [prof, upcomingRes, requestedRes] = await Promise.all([
          getMyTherapistProfile(),
          listMyBookings({ upcoming: true, limit: 10 }),
          listMyBookings({ status: "requested", limit: 20 })
        ]);
        if (!active) return;
        setProfile(prof);
        setUpcoming(upcomingRes.bookings || []);
        setRequestedCount(requestedRes.pagination?.total ?? 0);

        if (prof.verificationStatus === "verified") {
          const svcs = await listTherapistServices(prof._id);
          if (active) setServicesCount(svcs.length);
        }
      } catch (err) {
        if (active) setError(extractApiError(err, "Failed to load dashboard."));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <Spinner label="Loading therapist dashboard..." />;

  const vStatus = profile?.verificationStatus || "pending";
  const statusMeta = VERIFICATION_STATUS_META[vStatus] || VERIFICATION_STATUS_META.pending;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome, {user?.fullName}
          </h1>
          <p className="text-sm text-slate-600">
            Manage your clinical profile, services, schedule, and patient visits.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/therapist/availability">
            <Button variant="outline" size="sm">
              <Clock className="h-4 w-4" />
              Manage Schedule
            </Button>
          </Link>
          <Link to="/therapist/services">
            <Button size="sm">
              <BriefcaseMedical className="h-4 w-4" />
              Manage Services
            </Button>
          </Link>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {/* Verification Banner */}
      <Alert
        type={vStatus === "verified" ? "success" : vStatus === "rejected" ? "error" : "warning"}
        title={`Verification Status: ${statusMeta.label}`}
      >
        <p>{statusMeta.description}</p>
        {profile?.verificationNotes && (
          <p className="mt-1 font-medium">
            Admin Notes: {profile.verificationNotes}
          </p>
        )}
        {vStatus !== "verified" && (
          <p className="mt-1 text-xs">
            Note: Only verified physiotherapists can publish services and appear
            in the public PhysioCare marketplace.
          </p>
        )}
      </Alert>

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase text-slate-500">
              Verification
            </span>
            {vStatus === "verified" ? (
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-amber-600" />
            )}
          </div>
          <div>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
          </div>
          <Link
            to="/therapist/profile"
            className="inline-block text-xs font-semibold text-teal-600 hover:underline"
          >
            Review credentials & profile →
          </Link>
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase text-slate-500">
              Active Services
            </span>
            <BriefcaseMedical className="h-4 w-4 text-teal-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{servicesCount}</p>
          <Link
            to="/therapist/services"
            className="inline-block text-xs font-semibold text-teal-600 hover:underline"
          >
            Manage services →
          </Link>
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase text-slate-500">
              Pending Requests
            </span>
            <Calendar className="h-4 w-4 text-sky-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{requestedCount}</p>
          <Link
            to="/therapist/appointments"
            className="inline-block text-xs font-semibold text-teal-600 hover:underline"
          >
            Review appointments →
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
            to="/therapist/appointments"
            className="text-sm font-medium text-teal-600 hover:underline"
          >
            View all →
          </Link>
        </div>

        {upcoming.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="No upcoming appointments"
            description="Once verified, configure your services and weekly availability so patients can book home visits."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {upcoming.slice(0, 4).map((booking) => (
              <BookingCard
                key={booking._id}
                booking={booking}
                roleView="therapist"
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
