import { useCallback, useEffect, useState } from "react";
import { Calendar, Edit3, Plus, Trash2 } from "lucide-react";
import Alert from "../../components/common/Alert.jsx";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Input from "../../components/common/Input.jsx";
import Modal from "../../components/common/Modal.jsx";
import Select from "../../components/common/Select.jsx";
import Spinner from "../../components/common/Spinner.jsx";
import { COMMON_TIMEZONES, DAYS_OF_WEEK } from "../../constants/domain.js";
import {
  createAvailability,
  deleteAvailability,
  getPublicTherapistAvailability,
  updateAvailability
} from "../../services/availability.service.js";
import { getMyTherapistProfile } from "../../services/therapist.service.js";
import {
  extractApiError,
  getBrowserTimezone,
  getDayLabel
} from "../../utils/formatters.js";
import { availabilitySchema } from "../../utils/validators.js";

const DEFAULT_FORM = {
  dayOfWeek: 1,
  startTime: "09:00",
  endTime: "13:00",
  slotDurationMinutes: 60,
  bufferMinutes: 15,
  timezone: getBrowserTimezone()
};

export default function TherapistAvailabilityPage() {
  const [profile, setProfile] = useState(null);
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const timezoneOptions = Array.from(
    new Set([getBrowserTimezone(), ...COMMON_TIMEZONES])
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const prof = await getMyTherapistProfile();
      setProfile(prof);
      if (prof.verificationStatus === "verified") {
        const list = await getPublicTherapistAvailability(prof._id);
        setRules(list);
      }
    } catch (err) {
      setError(extractApiError(err, "Failed to load availability."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingRule(null);
    setForm(DEFAULT_FORM);
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEditModal = (rule) => {
    setEditingRule(rule);
    setForm({
      dayOfWeek: rule.dayOfWeek,
      startTime: rule.startTime,
      endTime: rule.endTime,
      slotDurationMinutes: rule.slotDurationMinutes,
      bufferMinutes: rule.bufferMinutes,
      timezone: rule.timezone
    });
    setFieldErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setError("");
    setSuccess("");

    const parsed = availabilitySchema.safeParse(form);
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
      if (editingRule) {
        const updated = await updateAvailability(editingRule._id, parsed.data);
        setRules((prev) =>
          prev.map((r) => (r._id === updated._id ? updated : r))
        );
        setSuccess("Availability window updated.");
      } else {
        const created = await createAvailability(parsed.data);
        setRules((prev) => [...prev, created]);
        setSuccess("Availability window added.");
      }
      setModalOpen(false);
      if (profile?.verificationStatus === "verified") {
        const fresh = await getPublicTherapistAvailability(profile._id);
        setRules(fresh);
      }
    } catch (err) {
      setError(extractApiError(err, "Failed to save availability window."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setError("");
    setSuccess("");
    try {
      await deleteAvailability(id);
      setRules((prev) => prev.filter((r) => r._id !== id));
      setSuccess("Availability window deleted.");
    } catch (err) {
      setError(extractApiError(err, "Failed to delete availability window."));
    }
  };

  if (loading) return <Spinner label="Loading weekly availability..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Weekly Availability
          </h1>
          <p className="text-sm text-slate-600">
            Configure recurring working days, hours, buffer time, and timezone.
          </p>
        </div>

        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Add Availability Window
        </Button>
      </div>

      {profile?.verificationStatus !== "verified" && (
        <Alert type="info">
          You can add recurring availability windows now; existing schedules are
          listed via the public verified-therapist endpoint once your account is
          verified.
        </Alert>
      )}

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      {rules.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No availability windows displayed"
          description="Add working hours for each day of the week. You can create multiple non-overlapping periods per day."
          action={
            <Button size="sm" onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Add Schedule
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rules.map((rule) => (
            <Card key={rule._id} className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-900">
                  {getDayLabel(rule.dayOfWeek)}
                </h3>
                <p className="text-sm font-medium text-teal-700">
                  {rule.startTime} – {rule.endTime}
                </p>
                <p className="text-xs text-slate-500">
                  Slot: {rule.slotDurationMinutes} mins · Buffer:{" "}
                  {rule.bufferMinutes} mins · TZ: {rule.timezone}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Edit availability"
                  onClick={() => openEditModal(rule)}
                >
                  <Edit3 className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Delete availability"
                  className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  onClick={() => handleDelete(rule._id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingRule ? "Edit Availability Window" : "Add Weekly Availability"
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Select
            label="Day of Week"
            value={form.dayOfWeek}
            error={fieldErrors.dayOfWeek}
            onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })}
          >
            {DAYS_OF_WEEK.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </Select>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Start Time (24h HH:mm)"
              type="time"
              value={form.startTime}
              error={fieldErrors.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
            />
            <Input
              label="End Time (24h HH:mm)"
              type="time"
              value={form.endTime}
              error={fieldErrors.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Default Slot Duration (mins)"
              type="number"
              min="15"
              max="240"
              value={form.slotDurationMinutes}
              error={fieldErrors.slotDurationMinutes}
              onChange={(e) =>
                setForm({ ...form, slotDurationMinutes: e.target.value })
              }
            />
            <Input
              label="Buffer Time (mins)"
              type="number"
              min="0"
              max="120"
              value={form.bufferMinutes}
              error={fieldErrors.bufferMinutes}
              onChange={(e) =>
                setForm({ ...form, bufferMinutes: e.target.value })
              }
            />
          </div>

          <Select
            label="Timezone"
            value={form.timezone}
            error={fieldErrors.timezone}
            onChange={(e) => setForm({ ...form, timezone: e.target.value })}
          >
            {timezoneOptions.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </Select>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingRule ? "Save Changes" : "Add Window"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
