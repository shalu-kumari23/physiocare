import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, ShieldAlert, ShieldCheck, Users } from "lucide-react";
import Alert from "../../components/common/Alert.jsx";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";
import Spinner from "../../components/common/Spinner.jsx";
import {
  listAdminBookings,
  listAdminTherapists
} from "../../services/admin.service.js";
import { extractApiError } from "../../utils/formatters.js";

export default function AdminOverviewPage() {
  const [therapistsData, setTherapistsData] = useState(null);
  const [bookingsData, setBookingsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [tRes, bRes] = await Promise.all([
          listAdminTherapists({ limit: 100 }),
          listAdminBookings({ limit: 100 })
        ]);
        if (!active) return;
        setTherapistsData(tRes);
        setBookingsData(bRes);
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

  const therapists = therapistsData?.therapists || [];
  const totalTherapists = therapistsData?.pagination?.total ?? therapists.length;
  const pendingCount = therapists.filter(
    (t) => t.verificationStatus === "pending" || t.verificationStatus === "under_review"
  ).length;
  const verifiedCount = therapists.filter(
    (t) => t.verificationStatus === "verified"
  ).length;

  const bookings = bookingsData?.bookings || [];
  const totalBookings = bookingsData?.pagination?.total ?? bookings.length;
  const activeBookings = bookings.filter((b) =>
    ["requested", "confirmed", "en_route", "in_progress"].includes(b.status)
  ).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Overview</h1>
          <p className="text-sm text-slate-600">
            Platform governance metrics derived directly from live Admin APIs.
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium uppercase text-slate-500">
            <span>Total Therapists</span>
            <Users className="h-4 w-4 text-teal-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{totalTherapists}</p>
          <p className="text-xs text-slate-500">Registered therapist profiles</p>
        </Card>

        <Card className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium uppercase text-slate-500">
            <span>Pending / Under Review</span>
            <ShieldAlert className="h-4 w-4 text-amber-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{pendingCount}</p>
          <Link
            to="/admin/verifications"
            className="inline-block text-xs font-semibold text-teal-600 hover:underline"
          >
            Open verification queue →
          </Link>
        </Card>

        <Card className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium uppercase text-slate-500">
            <span>Verified Therapists</span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{verifiedCount}</p>
          <p className="text-xs text-slate-500">Eligible for public listings</p>
        </Card>

        <Card className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium uppercase text-slate-500">
            <span>Total Bookings</span>
            <Calendar className="h-4 w-4 text-sky-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{totalBookings}</p>
          <p className="text-xs text-slate-500">{activeBookings} currently active</p>
        </Card>
      </div>

      <Alert type="info" title="API Metric Scope">
        Statistics above reflect live counts from{" "}
        <code>/api/v1/admin/therapists</code> and{" "}
        <code>/api/v1/admin/bookings</code>. Dedicated patient-count and user
        account management endpoints are not yet implemented in the Phase 2/3
        backend API, so no fabricated patient totals are displayed.
      </Alert>
    </div>
  );
}
