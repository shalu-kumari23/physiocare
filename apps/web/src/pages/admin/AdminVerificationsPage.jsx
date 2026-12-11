import { useCallback, useEffect, useState } from "react";
import { Eye, ShieldCheck } from "lucide-react";
import Alert from "../../components/common/Alert.jsx";
import Badge from "../../components/common/Badge.jsx";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Modal from "../../components/common/Modal.jsx";
import Select from "../../components/common/Select.jsx";
import Spinner from "../../components/common/Spinner.jsx";
import Textarea from "../../components/common/Textarea.jsx";
import { VERIFICATION_STATUS_META } from "../../constants/domain.js";
import {
  getAdminTherapistById,
  listAdminTherapists,
  updateTherapistVerification
} from "../../services/admin.service.js";
import { extractApiError, formatDateTime } from "../../utils/formatters.js";

export default function AdminVerificationsPage() {
  const [therapists, setTherapists] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedProfile, setSelectedProfile] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [targetStatus, setTargetStatus] = useState("verified");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");

  const loadTherapists = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await listAdminTherapists({
        status: statusFilter || undefined,
        limit: 50
      });
      setTherapists(data.therapists || []);
    } catch (err) {
      setError(extractApiError(err, "Failed to load therapist profiles."));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadTherapists();
  }, [loadTherapists]);

  const handleOpenReview = async (id) => {
    setDetailLoading(true);
    setModalError("");
    setNotes("");
    setSelectedProfile({ _id: id });
    try {
      const profile = await getAdminTherapistById(id);
      setSelectedProfile(profile);
      setTargetStatus(
        profile.verificationStatus === "pending" ? "verified" : "verified"
      );
    } catch (err) {
      setError(extractApiError(err, "Failed to load therapist details."));
      setSelectedProfile(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleUpdateVerification = async (e) => {
    e.preventDefault();
    if (!selectedProfile) return;
    setModalError("");
    setSuccess("");

    if (targetStatus === "rejected" && !notes.trim()) {
      setModalError("Verification notes are required when rejecting a therapist.");
      return;
    }

    setSubmitting(true);
    try {
      const updated = await updateTherapistVerification(selectedProfile._id, {
        status: targetStatus,
        notes: notes.trim()
      });
      setSelectedProfile(updated);
      setSuccess(
        `Verification status updated to '${updated.verificationStatus}'.`
      );
      await loadTherapists();
    } catch (err) {
      setModalError(
        extractApiError(err, "Failed to update verification status.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Therapist Verification Queue
          </h1>
          <p className="text-sm text-slate-600">
            Review clinical qualifications and approve or reject physiotherapist
            verification.
          </p>
        </div>

        <div className="w-52">
          <Select
            label="Verification Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {Object.entries(VERIFICATION_STATUS_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      {loading ? (
        <Spinner label="Loading therapist verification list..." />
      ) : therapists.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No therapist profiles found"
          description="No therapist registrations match the current status filter."
        />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Therapist</th>
                  <th className="px-5 py-3.5">Qualification & Specialty</th>
                  <th className="px-5 py-3.5">City</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {therapists.map((item) => {
                  const meta =
                    VERIFICATION_STATUS_META[item.verificationStatus] ||
                    VERIFICATION_STATUS_META.pending;
                  return (
                    <tr key={item._id} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {item.user?.fullName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.user?.email}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-slate-900">
                          {item.qualification || "—"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.specialization || "Not specified"}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {item.city || "—"}
                      </td>
                      <td className="px-5 py-4">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenReview(item._id)}
                        >
                          <Eye className="h-4 w-4" />
                          Review
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Review & Verification Modal */}
      <Modal
        isOpen={Boolean(selectedProfile)}
        onClose={() => setSelectedProfile(null)}
        title="Review Therapist Credentials"
      >
        {detailLoading ? (
          <Spinner label="Loading therapist credentials..." />
        ) : selectedProfile ? (
          <div className="space-y-5 text-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {selectedProfile.user?.fullName}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedProfile.user?.email} · {selectedProfile.user?.phone}
                </p>
              </div>
              <Badge
                variant={
                  VERIFICATION_STATUS_META[selectedProfile.verificationStatus]
                    ?.variant || "neutral"
                }
              >
                {VERIFICATION_STATUS_META[selectedProfile.verificationStatus]
                  ?.label || selectedProfile.verificationStatus}
              </Badge>
            </div>

            <div className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">Qualification</p>
                <p className="font-medium text-slate-900">
                  {selectedProfile.qualification || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Specialization</p>
                <p className="font-medium text-slate-900">
                  {selectedProfile.specialization || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">License Number</p>
                <p className="font-medium text-slate-900">
                  {selectedProfile.licenseNumber || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Experience</p>
                <p className="font-medium text-slate-900">
                  {selectedProfile.yearsOfExperience ?? 0} years
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">Clinic Location</p>
                <p className="font-medium text-slate-900">
                  {[
                    selectedProfile.clinicAddress,
                    selectedProfile.city,
                    selectedProfile.state
                  ]
                    .filter(Boolean)
                    .join(", ") || "—"}
                </p>
              </div>
            </div>

            {selectedProfile.verificationHistory?.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Verification History
                </p>
                <ul className="space-y-1 text-xs text-slate-600">
                  {selectedProfile.verificationHistory.map((h, i) => (
                    <li key={i} className="flex justify-between gap-2">
                      <span>
                        <strong className="capitalize">
                          {h.status.replace("_", " ")}
                        </strong>
                        {h.notes ? ` — ${h.notes}` : ""}
                      </span>
                      <span className="text-slate-400">
                        {formatDateTime(h.changedAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {modalError && <Alert type="error">{modalError}</Alert>}

            <form
              onSubmit={handleUpdateVerification}
              className="space-y-4 border-t border-slate-100 pt-4"
            >
              <Select
                label="Set Verification Status"
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value)}
              >
                <option value="under_review">Under Review</option>
                <option value="verified">Verified (Approve)</option>
                <option value="rejected">Rejected</option>
              </Select>

              <Textarea
                label={
                  targetStatus === "rejected"
                    ? "Verification Notes (Required for Rejection)"
                    : "Verification Notes (Optional)"
                }
                placeholder="Provide review notes or reason for decision..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />

              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setSelectedProfile(null)}
                >
                  Close
                </Button>
                <Button type="submit" loading={submitting}>
                  Update Status
                </Button>
              </div>
            </form>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
