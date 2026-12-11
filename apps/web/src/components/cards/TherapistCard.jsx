import { Link } from "react-router-dom";
import { Award, MapPin, ShieldCheck, Stethoscope } from "lucide-react";
import { formatCurrency } from "../../utils/formatters.js";
import Badge from "../common/Badge.jsx";
import Button from "../common/Button.jsx";
import Card from "../common/Card.jsx";

export default function TherapistCard({ therapist }) {
  const fullName = therapist.user?.fullName || "Physiotherapist";
  const locationText = [therapist.city, therapist.state].filter(Boolean).join(", ");
  const serviceCount = therapist.services?.length ?? 0;

  return (
    <Card hover className="flex h-full flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{fullName}</h3>
            <p className="text-sm font-medium text-teal-700">
              {therapist.specialization || "General Physiotherapy"}
            </p>
          </div>
          <Badge variant="success">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified
          </Badge>
        </div>

        {therapist.description && (
          <p className="line-clamp-2 text-sm text-slate-600">
            {therapist.description}
          </p>
        )}

        <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
          {therapist.qualification && (
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-sky-600" />
              <span>{therapist.qualification}</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Stethoscope className="h-4 w-4 text-teal-600" />
            <span>
              {therapist.yearsOfExperience ?? 0} yrs experience
              {serviceCount > 0 ? ` · ${serviceCount} active service(s)` : ""}
            </span>
          </div>
          {locationText && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-sky-600" />
              <span>{locationText}</span>
            </div>
          )}
          {therapist.consultationFee > 0 && (
            <p className="pt-1 text-sm font-semibold text-slate-900">
              Consultation fee: {formatCurrency(therapist.consultationFee, therapist.currency || "INR")}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 pt-2">
        <Link to={`/therapists/${therapist._id}`} className="flex-1">
          <Button variant="outline" size="sm" className="w-full">
            View Profile
          </Button>
        </Link>
        <Link to={`/therapists/${therapist._id}#services`} className="flex-1">
          <Button size="sm" className="w-full">
            View Services
          </Button>
        </Link>
      </div>
    </Card>
  );
}
