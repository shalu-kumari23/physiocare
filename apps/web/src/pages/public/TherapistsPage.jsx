import { useCallback, useEffect, useMemo, useState } from "react";
import { MapPin, Search, UserCheck } from "lucide-react";
import TherapistCard from "../../components/cards/TherapistCard.jsx";
import Alert from "../../components/common/Alert.jsx";
import Button from "../../components/common/Button.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Input from "../../components/common/Input.jsx";
import Select from "../../components/common/Select.jsx";
import Spinner from "../../components/common/Spinner.jsx";
import { fetchVerifiedTherapistsFromServices } from "../../services/service.service.js";
import { extractApiError } from "../../utils/formatters.js";

export default function TherapistsPage() {
  const [therapists, setTherapists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [city, setCity] = useState("");
  const [specialization, setSpecialization] = useState("");

  const loadTherapists = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await fetchVerifiedTherapistsFromServices({
        city: city.trim() || undefined
      });
      setTherapists(list);
    } catch (err) {
      setError(extractApiError(err, "Failed to load verified therapists."));
    } finally {
      setLoading(false);
    }
  }, [city]);

  useEffect(() => {
    loadTherapists();
  }, [loadTherapists]);

  const availableSpecializations = useMemo(() => {
    const set = new Set();
    for (const t of therapists) {
      if (t.specialization) set.add(t.specialization);
    }
    return Array.from(set).sort();
  }, [therapists]);

  const filteredTherapists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return therapists.filter((t) => {
      const matchesSpec =
        !specialization ||
        (t.specialization || "").toLowerCase() === specialization.toLowerCase();
      if (!matchesSpec) return false;
      if (!q) return true;
      const name = t.user?.fullName?.toLowerCase() || "";
      const spec = t.specialization?.toLowerCase() || "";
      const qual = t.qualification?.toLowerCase() || "";
      return name.includes(q) || spec.includes(q) || qual.includes(q);
    });
  }, [therapists, searchQuery, specialization]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-900">
          Verified Physiotherapists
        </h1>
        <p className="text-sm text-slate-600">
          Every physiotherapist shown below is admin-verified and offers active
          home-visit services.
        </p>
      </div>

      <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-3">
        <Input
          label="Search by Name or Specialization"
          placeholder="e.g., Orthopedic, MPT, therapist name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          rightElement={<Search className="h-4 w-4 text-slate-400" />}
        />

        <Input
          label="Filter by City"
          placeholder="e.g., Bengaluru, Mumbai..."
          value={city}
          onChange={(e) => setCity(e.target.value)}
          rightElement={<MapPin className="h-4 w-4 text-slate-400" />}
        />

        <Select
          label="Specialization"
          value={specialization}
          onChange={(e) => setSpecialization(e.target.value)}
        >
          <option value="">All Specializations</option>
          {availableSpecializations.map((spec) => (
            <option key={spec} value={spec}>
              {spec}
            </option>
          ))}
        </Select>
      </div>

      {error && (
        <Alert type="error" title="Could not load therapists">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <Button size="sm" variant="outline" onClick={loadTherapists}>
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {loading ? (
        <Spinner label="Loading verified physiotherapists..." />
      ) : filteredTherapists.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No verified therapists found"
          description="Only verified therapists with active published services appear in public listings."
          action={
            (searchQuery || city || specialization) && (
              <Button
                variant="outline"
                onClick={() => {
                  setSearchQuery("");
                  setCity("");
                  setSpecialization("");
                }}
              >
                Reset Filters
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredTherapists.map((therapist) => (
            <TherapistCard key={therapist._id} therapist={therapist} />
          ))}
        </div>
      )}
    </div>
  );
}
