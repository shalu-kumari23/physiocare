import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BriefcaseMedical,
  Calendar,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users
} from "lucide-react";
import Alert from "../../components/common/Alert.jsx";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";
import Spinner from "../../components/common/Spinner.jsx";
import { getAdminOverview } from "../../services/admin.service.js";
import { extractApiError } from "../../utils/formatters.js";

export default function AdminOverviewPage() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await getAdminOverview();
        if (!active) return;
        setOverview(data);
      } catch (err) {
        if (active) setError(extractApiError(err, "Failed to load admin overview."));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <Spinner label="Loading admin overview..." />;

  const users = overview?.users || {};
  const verifications = overview?.verifications || {};
  const bookings = overview?.bookings || {};
  const pendingOrReview =
    (verifications.pending || 0) + (verifications.under_review || 0);
  const activeBookings =
    (bookings.requested || 0) +
    (bookings.confirmed || 0) +
    (bookings.en_route || 0) +
    (bookings.in_progress || 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Overview</h1>
          <p className="text-sm text-slate-600">
            Live platform metrics from <code>/api/v1/admin/overview</code>.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/verifications">
            <Button size="sm">Review Verifications</Button>
          </Link>
          <Link to="/admin/bookings">
            <Button size="sm" variant="outline">
              Monitor Bookings
            </Button>
          </Link>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium uppercase text-slate-500">
            <span>Total Patients</span>
            <Users className="h-4 w-4 text-sky-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {users.totalPatients ?? 0}
          </p>
          <p className="text-xs text-slate-500">Registered patient accounts</p>
        </Card>

        <Card className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium uppercase text-slate-500">
            <span>Total Therapists</span>
            <UserCheck className="h-4 w-4 text-teal-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {users.totalTherapists ?? 0}
          </p>
          <p className="text-xs text-slate-500">
            {verifications.verified ?? 0} verified
          </p>
        </Card>

        <Card className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium uppercase text-slate-500">
            <span>Pending Review</span>
            <ShieldAlert className="h-4 w-4 text-amber-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{pendingOrReview}</p>
          <Link
            to="/admin/verifications"
            className="inline-block text-xs font-semibold text-teal-600 hover:underline"
          >
            Open queue →
          </Link>
        </Card>

        <Card className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium uppercase text-slate-500">
            <span>Active Services</span>
            <BriefcaseMedical className="h-4 w-4 text-teal-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {overview?.services?.totalActive ?? 0}
          </p>
          <p className="text-xs text-slate-500">Published marketplace services</p>
        </Card>

        <Card className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium uppercase text-slate-500">
            <span>Total Bookings</span>
            <Calendar className="h-4 w-4 text-sky-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {bookings.total ?? 0}
          </p>
          <p className="text-xs text-slate-500">{activeBookings} currently active</p>
        </Card>
      </div>

      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-teal-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Booking Lifecycle Breakdown
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3 lg:grid-cols-6">
          {[
            ["Requested", bookings.requested ?? 0],
            ["Confirmed", bookings.confirmed ?? 0],
            ["En Route", bookings.en_route ?? 0],
            ["In Progress", bookings.in_progress ?? 0],
            ["Completed", bookings.completed ?? 0],
            ["Cancelled", bookings.cancelled ?? 0]
          ].map(([label, count]) => (
            <div
              key={label}
              className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center"
            >
              <p className="text-xs text-slate-500">{label}</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{count}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
