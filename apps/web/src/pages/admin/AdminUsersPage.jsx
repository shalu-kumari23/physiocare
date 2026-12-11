import { Link } from "react-router-dom";
import { ShieldCheck, Users } from "lucide-react";
import Alert from "../../components/common/Alert.jsx";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";

export default function AdminUsersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
        <p className="text-sm text-slate-600">
          Administrative account governance scope for the current backend API.
        </p>
      </div>

      <Alert type="info" title="Backend Endpoint Scope">
        The current Phase 2/3 backend API exposes therapist account listing and
        credential verification via <code>/api/v1/admin/therapists</code>, as
        well as booking governance via <code>/api/v1/admin/bookings</code>.
        General user-listing and account suspension endpoints (
        <code>/api/v1/admin/users/:userId/status</code>) are planned for a
        subsequent backend update and have not been invented here.
      </Alert>

      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Review Therapist Accounts
            </h2>
            <p className="text-sm text-slate-600">
              Inspect registered physiotherapist accounts, contact details, and
              verification statuses.
            </p>
          </div>
        </div>
        <Link to="/admin/verifications">
          <Button size="sm">
            <ShieldCheck className="h-4 w-4" />
            Open Therapist Verifications
          </Button>
        </Link>
      </Card>
    </div>
  );
}
