import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  CheckCircle2,
  Clock,
  RefreshCw,
  Stethoscope,
  UserCheck
} from "lucide-react";
import { COMMON_TIMEZONES } from "../../constants/domain.js";
import { getAvailableSlots } from "../../services/availability.service.js";
import { createBooking } from "../../services/booking.service.js";
import { listTherapistServices } from "../../services/service.service.js";
import { listPublicTherapists } from "../../services/therapist.service.js";
import {
  extractApiError,
  formatCurrency,
  formatDateTime,
  getBrowserTimezone,
  getTodayDateInput
} from "../../utils/formatters.js";
import Alert from "../common/Alert.jsx";
import Badge from "../common/Badge.jsx";
import Button from "../common/Button.jsx";
import Card from "../common/Card.jsx";
import Input from "../common/Input.jsx";
import Select from "../common/Select.jsx";
import Spinner from "../common/Spinner.jsx";
import Textarea from "../common/Textarea.jsx";

export default function BookingWizard({
  initialTherapistId = "",
  initialServiceId = ""
}) {
  const browserTz = useMemo(() => getBrowserTimezone(), []);
  const timezoneOptions = useMemo(() => {
    return Array.from(new Set([browserTz, ...COMMON_TIMEZONES]));
  }, [browserTz]);

  const [therapists, setTherapists] = useState([]);
  const [loadingTherapists, setLoadingTherapists] = useState(true);
  const [selectedTherapistId, setSelectedTherapistId] = useState(initialTherapistId);

  const [services, setServices] = useState([]);
  const [loadingServices, setLoadingServices] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState(initialServiceId);

  const [date, setDate] = useState(getTodayDateInput());
  const [timezone, setTimezone] = useState(browserTz);

  const [slots, setSlots] = useState([]);
  const [slotsLoaded, setSlotsLoaded] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);

  const [patientNotes, setPatientNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdBooking, setCreatedBooking] = useState(null);

  // Step 1: Load verified therapists
  useEffect(() => {
    let active = true;
    async function loadTherapists() {
      setLoadingTherapists(true);
      try {
        const data = await listPublicTherapists({ limit: 100 });
        if (!active) return;
        setTherapists(data.therapists || []);
      } catch (err) {
        if (active) {
          setError(extractApiError(err, "Failed to load verified therapists."));
        }
      } finally {
        if (active) setLoadingTherapists(false);
      }
    }
    loadTherapists();
    return () => {
      active = false;
    };
  }, []);

  // Step 2: Load active services when therapist is selected
  useEffect(() => {
    if (!selectedTherapistId) {
      setServices([]);
      setSelectedServiceId("");
      return;
    }

    let active = true;
    async function loadServices() {
      setLoadingServices(true);
      setError("");
      try {
        const list = await listTherapistServices(selectedTherapistId);
        if (!active) return;
        setServices(list);
        if (initialServiceId && list.some((s) => s._id === initialServiceId)) {
          setSelectedServiceId(initialServiceId);
        } else if (!list.some((s) => s._id === selectedServiceId)) {
          setSelectedServiceId("");
        }
      } catch (err) {
        if (active) {
          setServices([]);
          setError(extractApiError(err, "Failed to load services for this therapist."));
        }
      } finally {
        if (active) setLoadingServices(false);
      }
    }
    loadServices();
    return () => {
      active = false;
    };
  }, [selectedTherapistId, initialServiceId]);

  const selectedTherapist = useMemo(
    () => therapists.find((t) => t._id === selectedTherapistId) || null,
    [therapists, selectedTherapistId]
  );

  const selectedService = useMemo(
    () => services.find((s) => s._id === selectedServiceId) || null,
    [services, selectedServiceId]
  );

  // Step 4: Fetch available slots from backend
  const fetchSlots = useCallback(
    async ({ preserveError = false } = {}) => {
      if (!selectedTherapistId || !selectedServiceId || !date) {
        return;
      }
      setLoadingSlots(true);
      if (!preserveError) {
        setError("");
      }
      setSelectedSlot(null);
      try {
        const data = await getAvailableSlots(selectedTherapistId, {
          date,
          serviceId: selectedServiceId,
          timezone
        });
        setSlots(data.slots || []);
        setSlotsLoaded(true);
      } catch (err) {
        setSlots([]);
        setSlotsLoaded(true);
        setError(extractApiError(err, "Unable to fetch available slots."));
      } finally {
        setLoadingSlots(false);
      }
    },
    [selectedTherapistId, selectedServiceId, date, timezone]
  );

  // Reset slot selection whenever inputs change
  useEffect(() => {
    setSlots([]);
    setSlotsLoaded(false);
    setSelectedSlot(null);
  }, [selectedTherapistId, selectedServiceId, date, timezone]);

  // Step 7: Submit booking request
  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    if (!selectedSlot || !selectedService) return;

    setSubmitting(true);
    setError("");
    try {
      const booking = await createBooking({
        serviceId: selectedService._id,
        therapistId: selectedTherapistId,
        appointmentStart: selectedSlot.startTimeUtc,
        timezone,
        patientNotes
      });
      setCreatedBooking(booking);
    } catch (err) {
      const status = err?.response?.status;
      if (status === 409) {
        await fetchSlots({ preserveError: true });
        setError(
          "This slot was just reserved by another patient. We have refreshed available slots—please choose another time."
        );
      } else {
        setError(extractApiError(err, "Could not submit booking request."));
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Step 8: Booking Request Confirmation View
  if (createdBooking) {
    return (
      <Card className="space-y-6 border-teal-200">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">
                Booking Request Submitted
              </h2>
              <Badge variant="warning">Status: {createdBooking.status}</Badge>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Your appointment request has been recorded and is awaiting
              confirmation from the physiotherapist.
            </p>
          </div>
        </div>

        <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase text-slate-400">Service</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {createdBooking.serviceSnapshot?.name}
            </p>
            <p className="text-xs text-slate-500">
              {createdBooking.serviceSnapshot?.durationMinutes} mins ·{" "}
              {formatCurrency(
                createdBooking.serviceSnapshot?.price,
                createdBooking.serviceSnapshot?.currency
              )}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-slate-400">
              Physiotherapist
            </p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {createdBooking.therapist?.user?.fullName || "Assigned Therapist"}
            </p>
            <p className="text-xs text-slate-500">
              {createdBooking.therapist?.specialization}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-slate-400">
              Scheduled Time
            </p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {formatDateTime(createdBooking.appointmentStart, createdBooking.timezone)}
            </p>
            <p className="text-xs text-slate-500">
              Timezone: {createdBooking.timezone}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-slate-400">
              Booking Reference
            </p>
            <p className="mt-0.5 font-mono text-xs text-slate-700">
              {createdBooking._id}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link to="/patient/appointments">
            <Button>View My Appointments</Button>
          </Link>
          <Button
            variant="outline"
            onClick={() => {
              setCreatedBooking(null);
              setSelectedSlot(null);
              setPatientNotes("");
              fetchSlots();
            }}
          >
            Book Another Session
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmitBooking} className="space-y-6">
      {error && (
        <Alert type="error" title="Booking notice">
          {error}
        </Alert>
      )}

      {/* Step 1 & Step 2 */}
      <Card className="space-y-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-teal-700">
          <UserCheck className="h-4 w-4" />
          <span>Step 1 & 2 — Select Verified Therapist & Service</span>
        </div>

        {loadingTherapists ? (
          <Spinner label="Loading verified therapists..." />
        ) : therapists.length === 0 ? (
          <Alert type="warning">
            No verified physiotherapists with active services are currently
            available.
          </Alert>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <Select
              label="1. Choose Physiotherapist"
              value={selectedTherapistId}
              onChange={(e) => {
                setSelectedTherapistId(e.target.value);
                setSelectedServiceId("");
              }}
            >
              <option value="">-- Select a verified therapist --</option>
              {therapists.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.user?.fullName} — {t.specialization || "Physiotherapy"}
                  {t.city ? ` (${t.city})` : ""}
                </option>
              ))}
            </Select>

            <div>
              {loadingServices ? (
                <p className="pt-7 text-sm text-slate-500">Loading services...</p>
              ) : (
                <Select
                  label="2. Choose Service"
                  value={selectedServiceId}
                  disabled={!selectedTherapistId || services.length === 0}
                  onChange={(e) => setSelectedServiceId(e.target.value)}
                >
                  <option value="">-- Select a service --</option>
                  {services.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({s.durationMinutes} mins —{" "}
                      {formatCurrency(s.price, s.currency)})
                    </option>
                  ))}
                </Select>
              )}
            </div>
          </div>
        )}
      </Card>

      {/* Step 3 & Step 4 */}
      <Card className="space-y-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-teal-700">
          <Calendar className="h-4 w-4" />
          <span>Step 3 & 4 — Choose Date, Timezone & Fetch Available Slots</span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Input
            label="3. Appointment Date"
            type="date"
            min={getTodayDateInput()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />

          <Select
            label="Timezone"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
          >
            {timezoneOptions.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </Select>

          <div className="flex items-end">
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              loading={loadingSlots}
              disabled={!selectedTherapistId || !selectedServiceId || !date}
              onClick={fetchSlots}
            >
              <RefreshCw className="h-4 w-4" />
              Check Available Slots
            </Button>
          </div>
        </div>

        {/* Step 5: Slot selection */}
        {slotsLoaded && (
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <p className="text-sm font-medium text-slate-700">
              5. Select an Available Time Slot ({timezone})
            </p>
            {slots.length === 0 ? (
              <Alert type="info">
                No open appointment slots are available on {date} for this
                service. Try selecting another date.
              </Alert>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                {slots.map((slot) => {
                  const isSelected =
                    selectedSlot?.startTimeUtc === slot.startTimeUtc;
                  const timeLabel = slot.startTimeLocal?.slice(11, 16);
                  const endLabel = slot.endTimeLocal?.slice(11, 16);
                  return (
                    <button
                      key={slot.startTimeUtc}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`flex flex-col items-center rounded-xl border px-3 py-2.5 text-sm transition ${
                        isSelected
                          ? "border-teal-600 bg-teal-50 font-semibold text-teal-800 ring-1 ring-teal-600"
                          : "border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-slate-50"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-teal-600" />
                        {timeLabel} – {endLabel}
                      </span>
                      <span className="mt-0.5 text-[11px] text-slate-500">
                        {slot.dateLocal}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Step 6 & Step 7 */}
      {selectedSlot && selectedService && selectedTherapist && (
        <Card className="space-y-5 border-teal-200 bg-teal-50/30">
          <div className="flex items-center gap-2 text-sm font-semibold text-teal-800">
            <Stethoscope className="h-4 w-4" />
            <span>Step 6 & 7 — Review Details & Submit Request</span>
          </div>

          <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500">Therapist</p>
              <p className="font-semibold text-slate-900">
                {selectedTherapist.user?.fullName}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Service & Price</p>
              <p className="font-semibold text-slate-900">
                {selectedService.name} ·{" "}
                {formatCurrency(selectedService.price, selectedService.currency)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Selected Slot ({timezone})</p>
              <p className="font-semibold text-slate-900">
                {formatDateTime(selectedSlot.startTimeUtc, timezone)}
              </p>
            </div>
          </div>

          <Textarea
            label="Optional Patient Notes for the Physiotherapist"
            placeholder="Describe mobility goals or home-visit instructions (avoid sharing sensitive identifiers unless needed)..."
            value={patientNotes}
            onChange={(e) => setPatientNotes(e.target.value)}
            maxLength={1000}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Submitting creates a <strong>requested</strong> appointment. Your
              physiotherapist will confirm the visit.
            </p>
            <Button type="submit" loading={submitting} size="lg">
              Submit Booking Request
            </Button>
          </div>
        </Card>
      )}
    </form>
  );
}
