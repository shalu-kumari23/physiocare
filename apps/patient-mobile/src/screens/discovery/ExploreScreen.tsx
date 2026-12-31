import React, { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import {
  useNavigation,
  useRoute,
  type CompositeNavigationProp,
  type RouteProp
} from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MapPin, Search, Stethoscope } from "lucide-react-native";
import { AlertBanner } from "../../components/AlertBanner";
import { EmptyState } from "../../components/EmptyState";
import { LoadingState } from "../../components/LoadingState";
import { ScreenShell } from "../../components/ScreenShell";
import { ServiceCard } from "../../components/ServiceCard";
import { TherapistCard } from "../../components/TherapistCard";
import { SERVICE_CATEGORIES } from "../../constants/domain";
import { useAuth } from "../../hooks/useAuth";
import type {
  PatientRootStackParamList,
  PatientTabParamList
} from "../../navigation/types";
import {
  listPublicServices,
  listPublicTherapists
} from "../../services/patientApi.service";
import { colors, radii, spacing, typography } from "../../theme/tokens";
import type { PhysioService, PublicTherapist } from "../../types/api";
import { extractApiError } from "../../utils/formatters";

type NavProp = CompositeNavigationProp<
  BottomTabNavigationProp<PatientTabParamList, "Explore">,
  NativeStackNavigationProp<PatientRootStackParamList>
>;

export function ExploreScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteProp<PatientTabParamList, "Explore">>();
  const { profile } = useAuth();

  const [mode, setMode] = useState<"services" | "therapists">(
    route.params?.initialTab || "services"
  );
  const [searchText, setSearchText] = useState(route.params?.initialQuery || "");
  const [cityFilter, setCityFilter] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(
    route.params?.initialCategory || ""
  );
  const [services, setServices] = useState<PhysioService[]>([]);
  const [therapists, setTherapists] = useState<PublicTherapist[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (route.params?.initialTab) setMode(route.params.initialTab);
    if (route.params?.initialQuery !== undefined) {
      setSearchText(route.params.initialQuery);
    }
    if (route.params?.initialCategory !== undefined) {
      setSelectedCategory(route.params.initialCategory);
    }
  }, [route.params]);

  const loadData = useCallback(async () => {
    setError("");
    try {
      const [servicesData, therapistsData] = await Promise.all([
        listPublicServices({
          category: selectedCategory || undefined,
          city: cityFilter.trim() || undefined,
          limit: 50
        }),
        listPublicTherapists({
          search: searchText.trim() || undefined,
          city: cityFilter.trim() || undefined,
          specialization: selectedCategory || undefined,
          limit: 50
        })
      ]);
      setServices(servicesData.services || []);
      setTherapists(therapistsData.therapists || []);
    } catch (err) {
      setError(extractApiError(err, "Unable to load verified care catalog."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [cityFilter, searchText, selectedCategory]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredServices = services.filter((svc) => {
    if (!searchText.trim()) return true;
    const q = searchText.trim().toLowerCase();
    const therapistObj =
      typeof svc.therapist === "object" ? svc.therapist : undefined;
    return (
      svc.name.toLowerCase().includes(q) ||
      svc.category.toLowerCase().includes(q) ||
      (svc.description || "").toLowerCase().includes(q) ||
      (therapistObj?.user?.fullName || "").toLowerCase().includes(q)
    );
  });

  return (
    <ScreenShell
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        loadData();
      }}
    >
      <Text style={styles.title}>Explore Physiotherapy Care</Text>
      <Text style={styles.subtitle}>
        Only administrator-verified physiotherapists and active services appear
        below.
      </Text>

      <View style={styles.segmented}>
        <Pressable
          onPress={() => setMode("services")}
          style={[styles.segBtn, mode === "services" && styles.segBtnActive]}
        >
          <Text
            style={[
              styles.segText,
              mode === "services" && styles.segTextActive
            ]}
          >
            Services ({filteredServices.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setMode("therapists")}
          style={[styles.segBtn, mode === "therapists" && styles.segBtnActive]}
        >
          <Text
            style={[
              styles.segText,
              mode === "therapists" && styles.segTextActive
            ]}
          >
            Therapists ({therapists.length})
          </Text>
        </Pressable>
      </View>

      <View style={styles.filterBox}>
        <View style={styles.inputRow}>
          <Search size={17} color={colors.slate[400]} />
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Search service, specialization, or name"
            placeholderTextColor={colors.slate[400]}
            style={styles.textInput}
          />
        </View>
        <View style={styles.inputRow}>
          <MapPin size={17} color={colors.slate[400]} />
          <TextInput
            value={cityFilter}
            onChangeText={setCityFilter}
            placeholder={
              profile?.city
                ? `Filter by city (yours: ${profile.city})`
                : "Filter by city (optional)"
            }
            placeholderTextColor={colors.slate[400]}
            style={styles.textInput}
          />
          {profile?.city && !cityFilter ? (
            <Pressable
              onPress={() => setCityFilter(profile.city || "")}
              style={styles.useCityBtn}
            >
              <Text style={styles.useCityText}>My City</Text>
            </Pressable>
          ) : cityFilter ? (
            <Pressable
              onPress={() => setCityFilter("")}
              style={styles.useCityBtn}
            >
              <Text style={styles.useCityText}>Clear</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsRow}
        contentContainerStyle={styles.chipsContent}
      >
        <Pressable
          onPress={() => setSelectedCategory("")}
          style={[
            styles.chip,
            selectedCategory === "" && styles.chipActive
          ]}
        >
          <Text
            style={[
              styles.chipText,
              selectedCategory === "" && styles.chipTextActive
            ]}
          >
            All Categories
          </Text>
        </Pressable>
        {SERVICE_CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          return (
            <Pressable
              key={category}
              onPress={() => setSelectedCategory(active ? "" : category)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {category}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <AlertBanner type="error" message={error} />

      {loading ? (
        <LoadingState label="Searching verified care options..." />
      ) : mode === "services" ? (
        filteredServices.length > 0 ? (
          filteredServices.map((service) => {
            const therapistObj =
              typeof service.therapist === "object"
                ? (service.therapist as PublicTherapist)
                : undefined;
            return (
              <ServiceCard
                key={service._id}
                service={service}
                onPressTherapist={(therapistId) =>
                  navigation.navigate("TherapistDetail", { therapistId })
                }
                onBook={() =>
                  navigation.navigate("BookingFlow", {
                    serviceId: service._id,
                    therapistId: therapistObj?._id,
                    initialService: service,
                    initialTherapist: therapistObj
                  })
                }
              />
            );
          })
        ) : (
          <EmptyState
            icon={Stethoscope}
            title="No matching services found"
            description="Try clearing your category or city filter to see all active offerings."
            actionLabel="Reset Filters"
            onAction={() => {
              setSelectedCategory("");
              setCityFilter("");
              setSearchText("");
            }}
          />
        )
      ) : therapists.length > 0 ? (
        therapists.map((therapist) => (
          <TherapistCard
            key={therapist._id}
            therapist={therapist}
            onViewProfile={() =>
              navigation.navigate("TherapistDetail", {
                therapistId: therapist._id
              })
            }
            onBook={() =>
              navigation.navigate("BookingFlow", {
                therapistId: therapist._id,
                initialTherapist: therapist
              })
            }
          />
        ))
      ) : (
        <EmptyState
          icon={Stethoscope}
          title="No verified therapists match your filters"
          description="Try another city or specialization."
          actionLabel="Show All Therapists"
          onAction={() => {
            setSelectedCategory("");
            setCityFilter("");
            setSearchText("");
          }}
        />
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md
  },
  segmented: {
    flexDirection: "row",
    backgroundColor: colors.slate[200],
    borderRadius: radii.md,
    padding: 4,
    marginBottom: spacing.md
  },
  segBtn: {
    flex: 1,
    paddingVertical: spacing.sm + 2,
    borderRadius: radii.sm,
    alignItems: "center"
  },
  segBtnActive: {
    backgroundColor: colors.white
  },
  segText: {
    ...typography.caption,
    color: colors.slate[600],
    fontWeight: "600"
  },
  segTextActive: {
    color: colors.brand[700],
    fontWeight: "700"
  },
  filterBox: {
    gap: spacing.sm,
    marginBottom: spacing.md
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    minHeight: 46,
    gap: spacing.sm
  },
  textInput: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary
  },
  useCityBtn: {
    backgroundColor: colors.brand[50],
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 1,
    borderRadius: radii.sm
  },
  useCityText: {
    ...typography.small,
    color: colors.brand[700],
    fontWeight: "600"
  },
  chipsRow: {
    marginBottom: spacing.md
  },
  chipsContent: {
    gap: spacing.sm
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white
  },
  chipActive: {
    backgroundColor: colors.brand[600],
    borderColor: colors.brand[600]
  },
  chipText: {
    ...typography.small,
    color: colors.slate[700],
    fontWeight: "600"
  },
  chipTextActive: {
    color: colors.white
  }
});
