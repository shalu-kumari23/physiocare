import { useCallback, useEffect, useState } from "react";
import { Calendar, Eye, XCircle } from "lucide-react";
import Alert from "../../components/common/Alert.jsx";
import Badge from "../../components/common/Badge.jsx";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Modal from "../../components/common/Modal.jsx";
import Select from "../../components/common/Select.jsx";
import Spinner from "../../components/common/Spinner.jsx";
import Textarea from "../../components/common/Textarea.jsx";
import { BOOKING_STATUS_META } from "../../constants/domain.js";
import { listAdminBookings } from "../../services/admin.service.js";
import { cancelBooking, getBookingById } from "../../services/booking.service.js";
import {
  extractApiError,
  formatCurrency,
  formatDateTime
} from "../../utils/formatters.js";

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [detailBooking, setDetailBooking] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await listAdminBookings({
        status: statusFilter || undefined,
        limit: 50
      });
      setBookings(data.bookings || []);
    } catch (err) {
      setError(extractApiError(err, "Failed to load platform bookings."));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleOpenDetail = async (id) => {
    try {
      const full = await getBookingById(id);
      setDetailBooking(full);
    } catch (err) {
      setError(extractApiError(err, "Unable to fetch booking details."));
    }
  };

  const handleAdminCancel = async () => {
    if (!cancelTarget) return;
    if (cancelTarget.status === "en_route" && !cancelReason.trim()) {
      setError("A reason is required to cancel an en_route booking.");
      return;
    }

    setCancelling(true);
    setError("");
    setSuccess("");
    try {
      await cancelBooking(cancelTarget._id, cancelReason.trim());
      setCancelTarget(null);
      setCancelReason("");
      setSuccess("Booking cancelled and logged in AdminAuditLog.");
      await loadBookings();
    } catch (err) {
      setError(extractApiError(err, "Failed to cancel booking."));
    } finally {
      setCancelling(false);
    }
  };

  const canAdminCancel = (status) =>
    status === "requested" || status === "confirmed" || status === "en_route";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Booking Management
          </h1>
          <p className="text-sm text-slate-600">
            Monitor platform appointments and handle exceptional administrative
            cancellations.
          </p>
        </div>

        <div className="w-52">
          <Select
            label="Filter by Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {Object.entries(BOOKING_STATUS_META).map(([key, meta]) => (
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
        <Spinner label="Loading platform bookings..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No bookings found"
          description="No appointments match the selected filter."
        />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Service</th>
                  <th className="px-5 py-3.5">Patient</th>
                  <th className="px-5 py-3.5">Therapist</th>
                  <th className="px-5 py-3.5">Scheduled</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {bookings.map((b) => {
                  const meta = BOOKING_STATUS_META[b.status] || {
                    label: b.status,
                    variant: "neutral"
                  };
                  return (
                    <tr key={b._id} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {b.serviceSnapshot?.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatCurrency(
                            b.serviceSnapshot?.price,
                            b.serviceSnapshot?.currency
                          )}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {b.patient?.fullName}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {b.therapist?.user?.fullName}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600">
                        {formatDateTime(b.appointmentStart, b.timezone)}
                      </td>
                      <td className="px-5 py-4">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenDetail(b._id)}
                          >
                            <Eye className="h-4 w-4" />
                            Details
                          </Button>
                          {canAdminCancel(b.status) && (
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => setCancelTarget(b)}
                            >
                              <XCircle className="h-4 w-4" />
                              Cancel
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        isOpen={Boolean(detailBooking)}
        onClose={() => setDetailBooking(null)}
        title="Admin Booking Inspection"
      >
        {detailBooking && (
          <div className="space-y-3 text-sm text-slate-600">
            <p>
              <strong>Booking ID:</strong>{" "}
              <span className="font-mono text-xs">{detailBooking._id}</span>
            </p>
            <p>
              <strong>Service:</strong> {detailBooking.serviceSnapshot?.name}
            </p>
            <p>
              <strong>Patient:</strong> {detailBooking.patient?.fullName} (
              {detailBooking.patient?.email})
            </p>
            <p>
              <strong>Therapist:</strong>{" "}
              {detailBooking.therapist?.user?.fullName}
            </p>
            <p>
              <strong>Appointment:</strong>{" "}
              {formatDateTime(
                detailBooking.appointmentStart,
                detailBooking.timezone
              )}
            </p>
            {detailBooking.cancellationReason && (
              <p className="text-rose-700">
                <strong>Cancellation Reason:</strong>{" "}
                {detailBooking.cancellationReason}
              </p>
            )}
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => {
          setCancelTarget(null);
          setCancelReason("");
        }}
        title="Administrative Cancellation"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setCancelTarget(null);
                setCancelReason("");
              }}
            >
              Close
            </Button>
            <Button
              variant="danger"
              loading={cancelling}
              onClick={handleAdminCancel}
            >
              Confirm Admin Cancel
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-sm text-slate-600">
          <p>
            Cancel booking <strong>{cancelTarget?.serviceSnapshot?.name}</strong>{" "}
            (current status: <strong>{cancelTarget?.status}</strong>). This
            action is recorded in the admin audit log.
          </p>
          <Textarea
            label={
              cancelTarget?.status === "en_route"
                ? "Cancellation Reason (Required for en_route override)"
                : "Cancellation Reason (Optional)"
            }
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
