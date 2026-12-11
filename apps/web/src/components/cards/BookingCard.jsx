import { Calendar, Clock, FileText, User } from "lucide-react";
import { BOOKING_STATUS_META } from "../../constants/domain.js";
import { formatCurrency, formatDateTime } from "../../utils/formatters.js";
import Badge from "../common/Badge.jsx";
import Card from "../common/Card.jsx";

export default function BookingCard({ booking, roleView = "patient", actions }) {
  const statusMeta = BOOKING_STATUS_META[booking.status] || {
    label: booking.status,
    variant: "neutral"
  };

  const counterpartyLabel =
    roleView === "patient"
      ? booking.therapist?.user?.fullName || "Physiotherapist"
      : booking.patient?.fullName || "Patient";

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-slate-900">
              {booking.serviceSnapshot?.name || "Physiotherapy Session"}
            </h3>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            {booking.serviceSnapshot?.category} ·{" "}
            {booking.serviceSnapshot?.durationMinutes} mins
          </p>
        </div>

        <span className="text-base font-bold text-slate-900">
          {formatCurrency(
            booking.serviceSnapshot?.price,
            booking.serviceSnapshot?.currency
          )}
        </span>
      </div>

      <div className="grid gap-2 border-y border-slate-100 py-3 text-sm text-slate-600 sm:grid-cols-2">
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-teal-600" />
          <span>
            {roleView === "patient" ? "Therapist: " : "Patient: "}
            <strong className="font-medium text-slate-900">
              {counterpartyLabel}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-sky-600" />
          <span>{formatDateTime(booking.appointmentStart, booking.timezone)}</span>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Clock className="h-3.5 w-3.5" />
          <span>Timezone: {booking.timezone}</span>
        </div>

        {booking.patientNotes && (
          <div className="flex items-start gap-2 text-xs text-slate-600 sm:col-span-2">
            <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>Notes: {booking.patientNotes}</span>
          </div>
        )}
      </div>

      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </Card>
  );
}
