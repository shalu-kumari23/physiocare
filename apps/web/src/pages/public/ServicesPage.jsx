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

export default function ServicesPage() {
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
      setError(extractApiError(err, "Failed to load physiotherapy services."));
    } finally {
      setLoading(false);
    }
  }, [category, city]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return services;
    return services.filter((svc) => {
      const name = svc.name?.toLowerCase() || "";
      const desc = svc.description?.toLowerCase() || "";
      const cat = svc.category?.toLowerCase() || "";
      const therapistName = svc.therapist?.user?.fullName?.toLowerCase() || "";
      return (
        name.includes(q) ||
        desc.includes(q) ||
        cat.includes(q) ||
        therapistName.includes(q)
      );
    });
  }, [services, searchQuery]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-900">
          Physiotherapy Services
        </h1>
        <p className="text-sm text-slate-600">
          Browse active home-visit services published by admin-verified
          physiotherapists.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-4">
        <div className="md:col-span-2">
          <Input
            label="Search Services"
            placeholder="Search by service name, specialty, or therapist..."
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
          {SERVICE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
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

      {error && (
        <Alert type="error" title="Could not load services">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <Button size="sm" variant="outline" onClick={loadServices}>
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {loading ? (
        <Spinner label="Fetching verified physiotherapy services..." />
      ) : filteredServices.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="No matching services found"
          description="Try clearing your search filters or check back after verified therapists publish new services."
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
                Reset Filters
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredServices.map((service) => (
            <ServiceCard key={service._id} service={service} />
          ))}
        </div>
      )}
    </div>
  );
}
