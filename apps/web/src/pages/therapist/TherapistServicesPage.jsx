import { useCallback, useEffect, useState } from "react";
import { BriefcaseMedical, Edit3, Plus, Trash2 } from "lucide-react";
import Alert from "../../components/common/Alert.jsx";
import Badge from "../../components/common/Badge.jsx";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Input from "../../components/common/Input.jsx";
import Modal from "../../components/common/Modal.jsx";
import Select from "../../components/common/Select.jsx";
import Spinner from "../../components/common/Spinner.jsx";
import Textarea from "../../components/common/Textarea.jsx";
import { SERVICE_CATEGORIES } from "../../constants/domain.js";
import {
  createService,
  deactivateService,
  listMyServices,
  updateService
} from "../../services/service.service.js";
import { getMyTherapistProfile } from "../../services/therapist.service.js";
import { extractApiError, formatCurrency } from "../../utils/formatters.js";
import { serviceSchema } from "../../utils/validators.js";

const EMPTY_SERVICE_FORM = {
  name: "",
  category: SERVICE_CATEGORIES[0],
  description: "",
  durationMinutes: 60,
  price: 1000,
  currency: "INR"
};

export default function TherapistServicesPage() {
  const [profile, setProfile] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [form, setForm] = useState(EMPTY_SERVICE_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [prof, list] = await Promise.all([
        getMyTherapistProfile(),
        listMyServices()
      ]);
      setProfile(prof);
      setServices(list || []);
    } catch (err) {
      setError(extractApiError(err, "Failed to load services."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingService(null);
    setForm(EMPTY_SERVICE_FORM);
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEditModal = (svc) => {
    setEditingService(svc);
    setForm({
      name: svc.name,
      category: svc.category,
      description: svc.description || "",
      durationMinutes: svc.durationMinutes,
      price: svc.price,
      currency: svc.currency || "INR"
    });
    setFieldErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setError("");
    setSuccess("");

    const parsed = serviceSchema.safeParse(form);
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
      if (editingService) {
        await updateService(editingService._id, parsed.data);
        setSuccess("Service updated successfully.");
      } else {
        await createService(parsed.data);
        setSuccess("Service published successfully.");
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(extractApiError(err, "Failed to save service."));
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (serviceId) => {
    setError("");
    setSuccess("");
    try {
      await deactivateService(serviceId);
      setSuccess(
        "Service deactivated. Existing booking snapshots remain preserved."
      );
      await loadData();
    } catch (err) {
      setError(extractApiError(err, "Failed to deactivate service."));
    }
  };

  if (loading) return <Spinner label="Loading your services..." />;

  const isVerified = profile?.verificationStatus === "verified";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Service Management
          </h1>
          <p className="text-sm text-slate-600">
            Publish home-visit physiotherapy services, durations, and pricing.
          </p>
        </div>

        <Button disabled={!isVerified} onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Add New Service
        </Button>
      </div>

      {!isVerified && (
        <Alert type="warning" title="Verification Required">
          Your profile status is currently{" "}
          <strong className="capitalize">
            {profile?.verificationStatus?.replace("_", " ")}
          </strong>
          . Only admin-verified therapists can publish services to the public
          marketplace.
        </Alert>
      )}

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      {isVerified && services.length === 0 ? (
        <EmptyState
          icon={BriefcaseMedical}
          title="No active services yet"
          description="Create your first physiotherapy service so patients can discover and book home visits."
          action={
            <Button size="sm" onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Add Service
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {services.map((svc) => (
            <Card key={svc._id} className="flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="teal">{svc.category}</Badge>
                    <Badge variant={svc.isActive ? "success" : "neutral"}>
                      {svc.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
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
                <p className="text-xs text-slate-500">
                  Duration: {svc.durationMinutes} minutes · Currency:{" "}
                  {svc.currency}
                </p>
              </div>

              <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openEditModal(svc)}
                >
                  <Edit3 className="h-4 w-4" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => handleDeactivate(svc._id)}
                >
                  <Trash2 className="h-4 w-4" />
                  Deactivate
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingService ? "Edit Service" : "Add Physiotherapy Service"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Service Name"
            placeholder="e.g., Home Orthopedic Rehabilitation"
            value={form.name}
            error={fieldErrors.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />

          <Select
            label="Category"
            value={form.category}
            error={fieldErrors.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
          >
            {SERVICE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>

          <Textarea
            label="Description (Optional)"
            placeholder="Outline what is included in the home visit..."
            value={form.description}
            error={fieldErrors.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Duration (mins)"
              type="number"
              min="15"
              max="240"
              value={form.durationMinutes}
              error={fieldErrors.durationMinutes}
              onChange={(e) =>
                setForm({ ...form, durationMinutes: e.target.value })
              }
            />
            <Input
              label="Price"
              type="number"
              min="0"
              value={form.price}
              error={fieldErrors.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
            <Input
              label="Currency"
              maxLength={3}
              value={form.currency}
              error={fieldErrors.currency}
              onChange={(e) =>
                setForm({ ...form, currency: e.target.value.toUpperCase() })
              }
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingService ? "Save Changes" : "Publish Service"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
