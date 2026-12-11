import { useEffect, useState } from "react";
import { Save, ShieldCheck } from "lucide-react";
import Alert from "../../components/common/Alert.jsx";
import Badge from "../../components/common/Badge.jsx";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";
import Input from "../../components/common/Input.jsx";
import Spinner from "../../components/common/Spinner.jsx";
import Textarea from "../../components/common/Textarea.jsx";
import { VERIFICATION_STATUS_META } from "../../constants/domain.js";
import {
  getMyTherapistProfile,
  updateMyTherapistProfile
} from "../../services/therapist.service.js";
import { extractApiError, formatDateTime } from "../../utils/formatters.js";
import { therapistProfileSchema } from "../../utils/validators.js";

export default function TherapistProfilePage() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    qualification: "",
    specialization: "",
    yearsOfExperience: 0,
    licenseNumber: "",
    clinicAddress: "",
    city: "",
    state: "",
    consultationFee: 0,
    description: ""
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await getMyTherapistProfile();
        if (!active) return;
        setProfile(data);
        setForm({
          qualification: data.qualification || "",
          specialization: data.specialization || "",
          yearsOfExperience: data.yearsOfExperience ?? 0,
          licenseNumber: data.licenseNumber || "",
          clinicAddress: data.clinicAddress || "",
          city: data.city || "",
          state: data.state || "",
          consultationFee: data.consultationFee ?? 0,
          description: data.description || ""
        });
      } catch (err) {
        if (active) setError(extractApiError(err, "Failed to load therapist profile."));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setFieldErrors({});

    const parsed = therapistProfileSchema.safeParse(form);
    if (!parsed.success) {
      const errs = {};
      for (const issue of parsed.error.issues) {
        errs[issue.path[0]] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    setSaving(true);
    try {
      const updated = await updateMyTherapistProfile(parsed.data);
      setProfile(updated);
      setSuccess("Professional profile updated successfully.");
    } catch (err) {
      setError(extractApiError(err, "Failed to update therapist profile."));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading therapist profile..." />;

  const statusMeta =
    VERIFICATION_STATUS_META[profile?.verificationStatus || "pending"];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Physiotherapist Profile
          </h1>
          <p className="text-sm text-slate-600">
            Maintain accurate clinical qualifications and practice location for
            verification.
          </p>
        </div>
        <Badge variant={statusMeta.variant}>
          <ShieldCheck className="h-3.5 w-3.5" />
          Verification: {statusMeta.label}
        </Badge>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      <Alert type="info" title="Credential Verification Policy">
        {statusMeta.description} Only an authorized PhysioCare administrator can
        update your verification status.
      </Alert>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Professional Qualification"
              placeholder="e.g., BPT, MPT Orthopedics"
              value={form.qualification}
              error={fieldErrors.qualification}
              onChange={(e) =>
                setForm({ ...form, qualification: e.target.value })
              }
            />
            <Input
              label="Primary Specialization"
              placeholder="e.g., Orthopedic Rehabilitation"
              value={form.specialization}
              error={fieldErrors.specialization}
              onChange={(e) =>
                setForm({ ...form, specialization: e.target.value })
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Years of Experience"
              type="number"
              min="0"
              max="70"
              value={form.yearsOfExperience}
              error={fieldErrors.yearsOfExperience}
              onChange={(e) =>
                setForm({ ...form, yearsOfExperience: e.target.value })
              }
            />
            <Input
              label="License / Registration Number"
              placeholder="Council registration ID"
              value={form.licenseNumber}
              error={fieldErrors.licenseNumber}
              onChange={(e) =>
                setForm({ ...form, licenseNumber: e.target.value })
              }
              hint="Visible only to you and PhysioCare admins."
            />
            <Input
              label="Base Consultation Fee (INR)"
              type="number"
              min="0"
              value={form.consultationFee}
              error={fieldErrors.consultationFee}
              onChange={(e) =>
                setForm({ ...form, consultationFee: e.target.value })
              }
            />
          </div>

          <Input
            label="Clinic / Base Address"
            placeholder="Clinic or practice base address"
            value={form.clinicAddress}
            error={fieldErrors.clinicAddress}
            onChange={(e) =>
              setForm({ ...form, clinicAddress: e.target.value })
            }
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="City"
              placeholder="City"
              value={form.city}
              error={fieldErrors.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
            <Input
              label="State"
              placeholder="State"
              value={form.state}
              error={fieldErrors.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
            />
          </div>

          <Textarea
            label="Profile Description"
            rows={4}
            placeholder="Describe your clinical experience and home-visit care approach..."
            value={form.description}
            error={fieldErrors.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />

          <div className="flex justify-end">
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" />
              Save Profile
            </Button>
          </div>
        </form>
      </Card>

      {profile?.verificationHistory?.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            Verification History
          </h2>
          <ul className="space-y-2 text-sm text-slate-600">
            {profile.verificationHistory.map((item, idx) => (
              <li
                key={idx}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5"
              >
                <div>
                  <span className="font-semibold capitalize text-slate-900">
                    {item.status.replace("_", " ")}
                  </span>
                  {item.notes && <span className="ml-2">— {item.notes}</span>}
                </div>
                <span className="text-xs text-slate-400">
                  {formatDateTime(item.changedAt)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
