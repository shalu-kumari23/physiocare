import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, Stethoscope } from "lucide-react";
import ServiceCard from "../../components/cards/ServiceCard.jsx";
import Alert from "../../components/common/Alert.jsx";
import Button from "../../components/common/Button.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Input from "../../components/common/Input.jsx";
import Select from "../../components/common/Select.jsx";
import Spinner from "../../components/common/Spinner.jsx";
import { SERVICE_CATEGORIES } from "../../constants/domain.js";
import { listPublicServices } from "../../services/service.service.js";
import { extractApiError } from "../../utils/formatters.js";

export default function PatientDiscoverPage() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState("");
  const [city, setCity] = useState("");

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await listPublicServices({
        category: category || undefined,
        city: city.trim() || undefined,
        limit: 100
      });
      setServices(data.services || []);
    } catch (err) {
      setError(extractApiError(err, "Failed to load services."));
    } finally {
      setLoading(false);
    }
  }, [category, city]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return services;
    return services.filter((svc) => {
      return (
        svc.name?.toLowerCase().includes(q) ||
        svc.category?.toLowerCase().includes(q) ||
        svc.therapist?.user?.fullName?.toLowerCase().includes(q)
      );
    });
  }, [services, searchQuery]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Discover Services</h1>
        <p className="text-sm text-slate-600">
          Compare verified physiotherapists, session durations, and pricing
          before booking.
        </p>
      </div>

      <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-4">
        <div className="md:col-span-2">
          <Input
            label="Search"
            placeholder="Search service or therapist..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            rightElement={<Search className="h-4 w-4 text-slate-400" />}
          />
        </div>
        <Select
          label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">All Categories</option>
          {SERVICE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <Input
          label="City"
          placeholder="Filter by city..."
          value={city}
          onChange={(e) => setCity(e.target.value)}
          rightElement={<SlidersHorizontal className="h-4 w-4 text-slate-400" />}
        />
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {loading ? (
        <Spinner label="Loading available services..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="No services found"
          description="Try adjusting your search or filter criteria."
          action={
            (searchQuery || category || city) && (
              <Button
                variant="outline"
                onClick={() => {
                  setSearchQuery("");
                  setCategory("");
                  setCity("");
                }}
              >
                Clear Filters
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((service) => (
            <ServiceCard key={service._id} service={service} />
          ))}
        </div>
      )}
    </div>
  );
}
