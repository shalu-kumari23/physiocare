import { useCallback, useEffect, useState } from "react";
import { CalendarOff, Plus, Trash2 } from "lucide-react";
import Alert from "../../components/common/Alert.jsx";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Input from "../../components/common/Input.jsx";
import Modal from "../../components/common/Modal.jsx";
import Spinner from "../../components/common/Spinner.jsx";
import {
  createBlockedDate,
  deleteBlockedDate,
  listMyBlockedDates
} from "../../services/availability.service.js";
import { extractApiError, formatDateTime } from "../../utils/formatters.js";
import { blockedDateSchema } from "../../utils/validators.js";

export default function TherapistBlockedDatesPage() {
  const [blockedDates, setBlockedDates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    startDateTime: "",
    endDateTime: "",
    reason: ""
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const loadBlocked = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await listMyBlockedDates();
      setBlockedDates(list || []);
    } catch (err) {
      setError(extractApiError(err, "Failed to load blocked dates."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBlocked();
  }, [loadBlocked]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setError("");
    setSuccess("");

    const parsed = blockedDateSchema.safeParse(form);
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
      await createBlockedDate({
        startDateTime: new Date(parsed.data.startDateTime).toISOString(),
        endDateTime: new Date(parsed.data.endDateTime).toISOString(),
        reason: parsed.data.reason || ""
      });
      setModalOpen(false);
      setForm({ startDateTime: "", endDateTime: "", reason: "" });
      setSuccess("Unavailable period blocked.");
      await loadBlocked();
    } catch (err) {
      setError(extractApiError(err, "Failed to create blocked period."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setError("");
    setSuccess("");
    try {
      await deleteBlockedDate(id);
      setSuccess("Blocked period removed.");
      await loadBlocked();
    } catch (err) {
      setError(extractApiError(err, "Failed to delete blocked period."));
    }
  };

  if (loading) return <Spinner label="Loading blocked periods..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Blocked Dates</h1>
          <p className="text-sm text-slate-600">
            Block specific dates or time windows when you are unavailable for
            home visits.
          </p>
        </div>

        <Button
          onClick={() => {
            setFieldErrors({});
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Block Period
        </Button>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      {blockedDates.length === 0 ? (
        <EmptyState
          icon={CalendarOff}
          title="No blocked dates"
          description="Add blocked periods for vacations, holidays, or clinic duties."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {blockedDates.map((item) => (
            <Card key={item._id} className="flex items-start justify-between gap-4">
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-slate-900">
                  {formatDateTime(item.startDateTime)}
                </p>
                <p className="text-slate-600">
                  to {formatDateTime(item.endDateTime)}
                </p>
                {item.reason && (
                  <p className="text-xs text-slate-500">Reason: {item.reason}</p>
                )}
              </div>
              <Button
                size="sm"
                variant="ghost"
                aria-label="Remove blocked period"
                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                onClick={() => handleDelete(item._id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Block Unavailable Period"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Start Date & Time"
            type="datetime-local"
            value={form.startDateTime}
            error={fieldErrors.startDateTime}
            onChange={(e) =>
              setForm({ ...form, startDateTime: e.target.value })
            }
          />
          <Input
            label="End Date & Time"
            type="datetime-local"
            value={form.endDateTime}
            error={fieldErrors.endDateTime}
            onChange={(e) => setForm({ ...form, endDateTime: e.target.value })}
          />
          <Input
            label="Reason (Optional)"
            placeholder="e.g., Hospital duty, Leave"
            value={form.reason}
            error={fieldErrors.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Block
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
