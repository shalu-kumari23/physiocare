import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  Calendar,
  Clock,
  MapPin,
  ShieldCheck,
  Stethoscope
} from "lucide-react";
import Alert from "../../components/common/Alert.jsx";
import Badge from "../../components/common/Badge.jsx";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";
import Spinner from "../../components/common/Spinner.jsx";
import { getPublicTherapistAvailability } from "../../services/availability.service.js";
import { listTherapistServices } from "../../services/service.service.js";
import { getPublicTherapistById } from "../../services/therapist.service.js";
import {
  extractApiError,
  formatCurrency,
  getDayLabel
} from "../../utils/formatters.js";

export default function TherapistDetailPage() {
  const { therapistId } = useParams();
  const [therapist, setTherapist] = useState(null);
  const [services, setServices] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadDetails() {
      setLoading(true);
      setError("");
      try {
        const [therapistProfile, svcs, availData] = await Promise.all([
          getPublicTherapistById(therapistId),
          listTherapistServices(therapistId),
          getPublicTherapistAvailability(therapistId)
        ]);
        if (!active) return;

        setTherapist(therapistProfile);
        setServices(svcs || []);
        setAvailability(availData || []);
      } catch (err) {
        if (active) {
          setError(extractApiError(err, "Unable to load therapist details."));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDetails();
    return () => {
      active = false;
    };
  }, [therapistId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <Spinner label="Loading physiotherapist profile..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-12">
        <Alert type="error" title="Therapist unavailable">
          {error}
        </Alert>
        <Link to="/therapists">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Back to Therapists
          </Button>
        </Link>
      </div>
    );
  }

  const fullName = therapist?.user?.fullName || "Verified Physiotherapist";
  const locationText = [therapist?.clinicAddress, therapist?.city, therapist?.state]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/therapists"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-600 hover:text-teal-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Verified Therapists
      </Link>

      {/* Public Profile Summary */}
      <Card className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                {fullName}
              </h1>
              <Badge variant="success">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified Therapist
              </Badge>
            </div>
            <p className="text-base font-medium text-teal-700">
              {therapist?.specialization || "Physiotherapy Specialist"}
            </p>
          </div>

          {therapist?.consultationFee > 0 && (
            <div className="rounded-xl border border-teal-100 bg-teal-50 px-4 py-2.5 text-right">
              <p className="text-xs font-medium text-teal-700">
                Base Consultation Fee
              </p>
              <p className="text-xl font-bold text-slate-900">
                {formatCurrency(therapist.consultationFee)}
              </p>
            </div>
          )}
        </div>

        {therapist?.description && (
          <p className="text-sm leading-relaxed text-slate-600">
            {therapist.description}
          </p>
        )}

        <div className="grid gap-3 border-t border-slate-100 pt-4 text-sm text-slate-600 sm:grid-cols-3">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-sky-600" />
            <span>{therapist?.qualification || "Qualified Physiotherapist"}</span>
          </div>
          <div className="flex items-center gap-2">
            <Stethoscope className="h-4 w-4 text-teal-600" />
            <span>{therapist?.yearsOfExperience ?? 0} years of experience</span>
          </div>
          {locationText && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-sky-600" />
              <span>{locationText}</span>
            </div>
          )}
        </div>
      </Card>

      {/* Services */}
      <section id="services" className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Available Services</h2>
        {services.length === 0 ? (
          <Card className="text-sm text-slate-500">
            This therapist has no active published services right now.
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {services.map((svc) => (
              <Card key={svc._id} className="flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <Badge variant="teal">{svc.category}</Badge>
                    <span className="text-lg font-bold text-slate-900">
                      {formatCurrency(svc.price, svc.currency)}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {svc.name}
                  </h3>
                  {svc.description && (
                    <p className="text-sm text-slate-600">{svc.description}</p>
                  )}
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{svc.durationMinutes} minutes</span>
                  </div>
                </div>

                <Link
                  to={`/patient/book?therapistId=${therapistId}&serviceId=${svc._id}`}
                >
                  <Button size="sm" className="w-full">
                    Book Appointment
                  </Button>
                </Link>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Weekly Availability */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">
          Weekly Availability Schedule
        </h2>
        {availability.length === 0 ? (
          <Card className="text-sm text-slate-500">
            No recurring weekly availability windows configured yet.
          </Card>
        ) : (
          <Card>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {availability.map((slot) => (
                <div
                  key={slot._id}
                  className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5"
                >
                  <Calendar className="mt-0.5 h-4 w-4 text-teal-600" />
                  <div className="text-sm">
                    <p className="font-semibold text-slate-900">
                      {getDayLabel(slot.dayOfWeek)}
                    </p>
                    <p className="text-slate-600">
                      {slot.startTime} – {slot.endTime}
                    </p>
                    <p className="text-xs text-slate-500">
                      Timezone: {slot.timezone} · Buffer: {slot.bufferMinutes}m
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </section>
    </div>
  );
}
