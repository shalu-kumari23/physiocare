import { Link } from "react-router-dom";
import { Clock, MapPin, Stethoscope, UserCheck } from "lucide-react";
import { formatCurrency } from "../../utils/formatters.js";
import Badge from "../common/Badge.jsx";
import Button from "../common/Button.jsx";
import Card from "../common/Card.jsx";

export default function ServiceCard({ service, bookingPath = "/patient/book" }) {
  const therapist = service.therapist;
  const therapistName = therapist?.user?.fullName || "Verified Physiotherapist";
  const locationText = [therapist?.city, therapist?.state].filter(Boolean).join(", ");

  return (
    <Card hover className="flex h-full flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <Badge variant="teal">{service.category}</Badge>
          <span className="text-lg font-bold text-slate-900">
            {formatCurrency(service.price, service.currency)}
          </span>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-slate-900">{service.name}</h3>
          {service.description && (
            <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
              {service.description}
            </p>
          )}
        </div>

        <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-teal-600" />
            <span className="font-medium text-slate-800">{therapistName}</span>
            {therapist?.qualification && (
              <span className="text-slate-400">({therapist.qualification})</span>
            )}
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-sky-600" />
              {service.durationMinutes} mins
            </span>
            {locationText && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-sky-600" />
                {locationText}
              </span>
            )}
          </div>
          {therapist?.specialization && (
            <div className="flex items-center gap-1.5 text-slate-500">
              <Stethoscope className="h-3.5 w-3.5 text-teal-600" />
              <span>{therapist.specialization}</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 pt-2">
        <Link
          to={`${bookingPath}?therapistId=${therapist?._id || ""}&serviceId=${service._id}`}
          className="flex-1"
        >
          <Button className="w-full" size="sm">
            Book Appointment
          </Button>
        </Link>
        {therapist?._id && (
          <Link to={`/therapists/${therapist._id}`}>
            <Button variant="outline" size="sm">
              Profile
            </Button>
          </Link>
        )}
      </div>
    </Card>
  );
}
