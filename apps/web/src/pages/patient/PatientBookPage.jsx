import { useSearchParams } from "react-router-dom";
import BookingWizard from "../../components/booking/BookingWizard.jsx";

export default function PatientBookPage() {
  const [searchParams] = useSearchParams();
  const initialTherapistId = searchParams.get("therapistId") || "";
  const initialServiceId = searchParams.get("serviceId") || "";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Book a Home-Visit Appointment
        </h1>
        <p className="text-sm text-slate-600">
          Select a verified physiotherapist, service, date, and live available
          time slot.
        </p>
      </div>

      <BookingWizard
        initialTherapistId={initialTherapistId}
        initialServiceId={initialServiceId}
      />
    </div>
  );
}
