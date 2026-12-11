import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Eye, XCircle } from "lucide-react";
import BookingCard from "../../components/cards/BookingCard.jsx";
import Alert from "../../components/common/Alert.jsx";
import Badge from "../../components/common/Badge.jsx";
import Button from "../../components/common/Button.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Modal from "../../components/common/Modal.jsx";
import Select from "../../components/common/Select.jsx";
import Spinner from "../../components/common/Spinner.jsx";
import Textarea from "../../components/common/Textarea.jsx";
import { BOOKING_STATUS_META } from "../../constants/domain.js";
import {
  cancelBooking,
  getBookingById,
  listMyBookings
} from "../../services/booking.service.js";
import {
  extractApiError,
  formatCurrency,
  formatDateTime
} from "../../utils/formatters.js";

export default function PatientAppointmentsPage() {
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [detailBooking, setDetailBooking] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await listMyBookings({
        status: statusFilter || undefined,
        limit: 50
      });
      setBookings(data.bookings || []);
    } catch (err) {
      setError(extractApiError(err, "Failed to load your appointments."));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleOpenDetail = async (id) => {
    setDetailLoading(true);
    setDetailBooking({ _id: id });
    try {
      const booking = await getBookingById(id);
      setDetailBooking(booking);
    } catch (err) {
      setError(extractApiError(err, "Could not load booking details."));
      setDetailBooking(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    setError("");
    try {
      await cancelBooking(cancelTarget._id, cancelReason);
      setCancelTarget(null);
      setCancelReason("");
      await loadBookings();
    } catch (err) {
      setError(extractApiError(err, "Failed to cancel booking."));
    } finally {
      setCancelling(false);
    }
  };

  const canPatientCancel = (status) =>
    status === "requested" || status === "confirmed";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Appointments</h1>
          <p className="text-sm text-slate-600">
            Track status updates and manage your home-visit physiotherapy
            bookings.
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

      {loading ? (
        <Spinner label="Loading your bookings..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No appointments found"
          description={
            statusFilter
              ? `You have no bookings with status '${statusFilter}'.`
              : "You haven't requested any physiotherapy appointments yet."
          }
          action={
            <Link to="/patient/book">
              <Button size="sm">Book an Appointment</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {bookings.map((booking) => (
            <BookingCard
              key={booking._id}
              booking={booking}
              roleView="patient"
              actions={
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleOpenDetail(booking._id)}
                  >
                    <Eye className="h-4 w-4" />
                    Details
                  </Button>
                  {canPatientCancel(booking.status) && (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => setCancelTarget(booking)}
                    >
                      <XCircle className="h-4 w-4" />
                      Cancel
                    </Button>
                  )}
                </>
              }
            />
          ))}
        </div>
      )}

      {/* Detail Modal */}
      <Modal
        isOpen={Boolean(detailBooking)}
        onClose={() => setDetailBooking(null)}
        title="Appointment Details"
      >
        {detailLoading ? (
          <Spinner label="Loading details..." />
        ) : detailBooking ? (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900">
                {detailBooking.serviceSnapshot?.name}
              </span>
              <Badge
                variant={
                  BOOKING_STATUS_META[detailBooking.status]?.variant || "neutral"
                }
              >
                {BOOKING_STATUS_META[detailBooking.status]?.label ||
                  detailBooking.status}
              </Badge>
            </div>
            <div className="space-y-1 text-slate-600">
              <p>
                <strong>Therapist:</strong>{" "}
                {detailBooking.therapist?.user?.fullName}
              </p>
              <p>
                <strong>Scheduled:</strong>{" "}
                {formatDateTime(
                  detailBooking.appointmentStart,
                  detailBooking.timezone
                )}
              </p>
              <p>
                <strong>Duration:</strong>{" "}
                {detailBooking.serviceSnapshot?.durationMinutes} mins
              </p>
              <p>
                <strong>Price Snapshot:</strong>{" "}
                {formatCurrency(
                  detailBooking.serviceSnapshot?.price,
                  detailBooking.serviceSnapshot?.currency
                )}
              </p>
              {detailBooking.patientNotes && (
                <p>
                  <strong>Notes:</strong> {detailBooking.patientNotes}
                </p>
              )}
              {detailBooking.cancellationReason && (
                <p className="text-rose-700">
                  <strong>Cancellation Reason:</strong>{" "}
                  {detailBooking.cancellationReason}
                </p>
              )}
            </div>

            {detailBooking.statusHistory?.length > 0 && (
              <div className="border-t border-slate-100 pt-3">
                <p className="mb-2 text-xs font-semibold uppercase text-slate-500">
                  Status Timeline
                </p>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  {detailBooking.statusHistory.map((item, idx) => (
                    <li key={idx} className="flex justify-between gap-2">
                      <span className="font-medium capitalize">
                        {item.status.replace("_", " ")}
                        {item.note ? ` — ${item.note}` : ""}
                      </span>
                      <span className="text-slate-400">
                        {formatDateTime(item.changedAt, detailBooking.timezone)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : null}
      </Modal>

      {/* Cancel Confirmation Modal */}
      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => {
          setCancelTarget(null);
          setCancelReason("");
        }}
        title="Cancel Appointment"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setCancelTarget(null);
                setCancelReason("");
              }}
            >
              Keep Booking
            </Button>
            <Button
              variant="danger"
              loading={cancelling}
              onClick={handleConfirmCancel}
            >
              Confirm Cancellation
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-sm text-slate-600">
          <p>
            Are you sure you want to cancel your{" "}
            <strong>{cancelTarget?.serviceSnapshot?.name}</strong> request? The
            slot will immediately become available for other patients.
          </p>
          <Textarea
            label="Cancellation Reason (Optional)"
            placeholder="Let your physiotherapist know why you're cancelling..."
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
