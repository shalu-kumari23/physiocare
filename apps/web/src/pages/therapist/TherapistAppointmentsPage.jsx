import { useCallback, useEffect, useState } from "react";
import { Calendar, CheckCircle2, Eye, Play, Truck, XCircle } from "lucide-react";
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
  confirmBooking,
  getBookingById,
  listMyBookings,
  updateBookingStatus
} from "../../services/booking.service.js";
import { extractApiError, formatDateTime } from "../../utils/formatters.js";

const NEXT_THERAPIST_STEP = {
  confirmed: { status: "en_route", label: "Mark En Route", icon: Truck },
  en_route: { status: "in_progress", label: "Start Visit", icon: Play },
  in_progress: {
    status: "completed",
    label: "Complete Visit",
    icon: CheckCircle2
  }
};

export default function TherapistAppointmentsPage() {
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [detailBooking, setDetailBooking] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");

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
      setError(extractApiError(err, "Failed to load appointments."));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleConfirm = async (id) => {
    setBusyId(id);
    setError("");
    setSuccess("");
    try {
      await confirmBooking(id, "Confirmed by physiotherapist");
      setSuccess("Appointment confirmed.");
      await loadBookings();
    } catch (err) {
      setError(extractApiError(err, "Failed to confirm appointment."));
    } finally {
      setBusyId("");
    }
  };

  const handleAdvanceStatus = async (id, nextStatus) => {
    setBusyId(id);
    setError("");
    setSuccess("");
    try {
      await updateBookingStatus(id, { status: nextStatus });
      setSuccess(`Booking updated to '${nextStatus.replace("_", " ")}'.`);
      await loadBookings();
    } catch (err) {
      setError(extractApiError(err, "Failed to update booking status."));
    } finally {
      setBusyId("");
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setBusyId(cancelTarget._id);
    setError("");
    setSuccess("");
    try {
      await cancelBooking(cancelTarget._id, cancelReason);
      setCancelTarget(null);
      setCancelReason("");
      setSuccess("Appointment cancelled.");
      await loadBookings();
    } catch (err) {
      setError(extractApiError(err, "Failed to cancel appointment."));
    } finally {
      setBusyId("");
    }
  };

  const handleViewDetails = async (id) => {
    try {
      const full = await getBookingById(id);
      setDetailBooking(full);
    } catch (err) {
      setError(extractApiError(err, "Could not load booking details."));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Appointment Management
          </h1>
          <p className="text-sm text-slate-600">
            Confirm booking requests and advance visit statuses along the
            care lifecycle.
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
        <Spinner label="Loading assigned appointments..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No appointments found"
          description="Assigned patient home-visit bookings will appear here."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {bookings.map((booking) => {
            const nextStep = NEXT_THERAPIST_STEP[booking.status];
            const NextIcon = nextStep?.icon;
            const canCancel =
              booking.status === "requested" || booking.status === "confirmed";

            return (
              <BookingCard
                key={booking._id}
                booking={booking}
                roleView="therapist"
                actions={
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleViewDetails(booking._id)}
                    >
                      <Eye className="h-4 w-4" />
                      Details
                    </Button>

                    {booking.status === "requested" && (
                      <Button
                        size="sm"
                        loading={busyId === booking._id}
                        onClick={() => handleConfirm(booking._id)}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Confirm
                      </Button>
                    )}

                    {nextStep && (
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={busyId === booking._id}
                        onClick={() =>
                          handleAdvanceStatus(booking._id, nextStep.status)
                        }
                      >
                        {NextIcon && <NextIcon className="h-4 w-4" />}
                        {nextStep.label}
                      </Button>
                    )}

                    {canCancel && (
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={busyId === booking._id}
                        onClick={() => setCancelTarget(booking)}
                      >
                        <XCircle className="h-4 w-4" />
                        Cancel
                      </Button>
                    )}
                  </>
                }
              />
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(detailBooking)}
        onClose={() => setDetailBooking(null)}
        title="Booking Details"
      >
        {detailBooking && (
          <div className="space-y-3 text-sm text-slate-600">
            <div className="flex items-center justify-between">
              <strong className="text-slate-900">
                {detailBooking.serviceSnapshot?.name}
              </strong>
              <Badge
                variant={
                  BOOKING_STATUS_META[detailBooking.status]?.variant || "neutral"
                }
              >
                {BOOKING_STATUS_META[detailBooking.status]?.label ||
                  detailBooking.status}
              </Badge>
            </div>
            <p>
              <strong>Patient:</strong> {detailBooking.patient?.fullName} (
              {detailBooking.patient?.phone})
            </p>
            <p>
              <strong>Appointment:</strong>{" "}
              {formatDateTime(
                detailBooking.appointmentStart,
                detailBooking.timezone
              )}
            </p>
            {detailBooking.patientNotes && (
              <p>
                <strong>Patient Notes:</strong> {detailBooking.patientNotes}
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
              Keep Appointment
            </Button>
            <Button
              variant="danger"
              loading={busyId === cancelTarget?._id}
              onClick={handleCancel}
            >
              Confirm Cancel
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-sm text-slate-600">
          <p>
            Cancel appointment with{" "}
            <strong>{cancelTarget?.patient?.fullName}</strong>?
          </p>
          <Textarea
            label="Reason (Optional)"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
