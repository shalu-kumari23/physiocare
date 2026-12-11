import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import Alert from "../../components/common/Alert.jsx";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";
import Input from "../../components/common/Input.jsx";
import Select from "../../components/common/Select.jsx";
import Spinner from "../../components/common/Spinner.jsx";
import Textarea from "../../components/common/Textarea.jsx";
import { GENDER_OPTIONS } from "../../constants/domain.js";
import {
  getMyPatientProfile,
  updateMyPatientProfile
} from "../../services/patient.service.js";
import { extractApiError, formatDateOnly } from "../../utils/formatters.js";
import { patientProfileSchema } from "../../utils/validators.js";

export default function PatientProfilePage() {
  const [form, setForm] = useState({
    dateOfBirth: "",
    gender: "",
    address: "",
    city: "",
    state: "",
    emergencyContact: {
      name: "",
      relationship: "",
      phone: ""
    },
    medicalHistory: ""
  });
  const [userInfo, setUserInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const profile = await getMyPatientProfile();
        if (!active) return;
        setUserInfo(profile.user);
        setForm({
          dateOfBirth: formatDateOnly(profile.dateOfBirth),
          gender: profile.gender || "",
          address: profile.address || "",
          city: profile.city || "",
          state: profile.state || "",
          emergencyContact: {
            name: profile.emergencyContact?.name || "",
            relationship: profile.emergencyContact?.relationship || "",
            phone: profile.emergencyContact?.phone || ""
          },
          medicalHistory: profile.medicalHistory || ""
        });
      } catch (err) {
        if (active) setError(extractApiError(err, "Failed to load profile."));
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

    const parsed = patientProfileSchema.safeParse(form);
    if (!parsed.success) {
      const errs = {};
      for (const issue of parsed.error.issues) {
        errs[issue.path.join(".")] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    const payload = {
      dateOfBirth: parsed.data.dateOfBirth || null,
      ...(parsed.data.gender ? { gender: parsed.data.gender } : {}),
      address: parsed.data.address,
      city: parsed.data.city,
      state: parsed.data.state,
      emergencyContact: parsed.data.emergencyContact,
      medicalHistory: parsed.data.medicalHistory
    };

    setSaving(true);
    try {
      await updateMyPatientProfile(payload);
      setSuccess("Your patient profile has been updated.");
    } catch (err) {
      setError(extractApiError(err, "Could not update profile."));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading patient profile..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Patient Profile</h1>
        <p className="text-sm text-slate-600">
          Your personal details and care notes are strictly private to your
          account.
        </p>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      <Card>
        <div className="mb-6 grid gap-4 border-b border-slate-100 pb-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">Full Name</p>
            <p className="font-semibold text-slate-900">{userInfo?.fullName}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Email</p>
            <p className="font-semibold text-slate-900">{userInfo?.email}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Phone</p>
            <p className="font-semibold text-slate-900">{userInfo?.phone}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Date of Birth"
              type="date"
              value={form.dateOfBirth}
              onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              error={fieldErrors.dateOfBirth}
            />
            <Select
              label="Gender (Optional)"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
              error={fieldErrors.gender}
            >
              <option value="">Select gender</option>
              {GENDER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </div>

          <Input
            label="Home Visit Address"
            placeholder="Street address, apartment, or landmark"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            error={fieldErrors.address}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="City"
              placeholder="City"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              error={fieldErrors.city}
            />
            <Input
              label="State"
              placeholder="State"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              error={fieldErrors.state}
            />
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-5">
            <h2 className="text-base font-semibold text-slate-900">
              Emergency Contact (Optional)
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Contact Name"
                value={form.emergencyContact.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    emergencyContact: {
                      ...form.emergencyContact,
                      name: e.target.value
                    }
                  })
                }
              />
              <Input
                label="Relationship"
                placeholder="e.g., Spouse, Parent"
                value={form.emergencyContact.relationship}
                onChange={(e) =>
                  setForm({
                    ...form,
                    emergencyContact: {
                      ...form.emergencyContact,
                      relationship: e.target.value
                    }
                  })
                }
              />
              <Input
                label="Phone"
                placeholder="+1 555 010 9999"
                value={form.emergencyContact.phone}
                error={fieldErrors["emergencyContact.phone"]}
                onChange={(e) =>
                  setForm({
                    ...form,
                    emergencyContact: {
                      ...form.emergencyContact,
                      phone: e.target.value
                    }
                  })
                }
              />
            </div>
          </div>

          <Textarea
            label="Medical History & Mobility Notes (Optional)"
            rows={4}
            placeholder="Relevant physiotherapy background, allergies, or mobility notes..."
            value={form.medicalHistory}
            error={fieldErrors.medicalHistory}
            onChange={(e) => setForm({ ...form, medicalHistory: e.target.value })}
          />

          <div className="flex justify-end">
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" />
              Save Profile
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
