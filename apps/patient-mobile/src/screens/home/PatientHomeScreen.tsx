import React, { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { CompositeNavigationProp } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  Calendar,
  CalendarPlus,
  ChevronRight,
  MapPin,
  Search,
  Sparkles,
  Stethoscope
} from "lucide-react-native";
import { AlertBanner } from "../../components/AlertBanner";
import { BookingCard } from "../../components/BookingCard";
import { BrandHeader } from "../../components/BrandHeader";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { LoadingState } from "../../components/LoadingState";
import { ScreenShell } from "../../components/ScreenShell";
import { TherapistCard } from "../../components/TherapistCard";
import { SERVICE_CATEGORIES } from "../../constants/domain";
import { useAuth } from "../../hooks/useAuth";
import type {
  PatientRootStackParamList,
  PatientTabParamList
} from "../../navigation/types";
import {
  listMyBookings,
  listPublicTherapists
} from "../../services/patientApi.service";
import { colors, radii, spacing, typography } from "../../theme/tokens";
import type { Booking, PublicTherapist } from "../../types/api";
import { extractApiError } from "../../utils/formatters";

type NavProp = CompositeNavigationProp<
  BottomTabNavigationProp<PatientTabParamList, "Home">,
  NativeStackNavigationProp<PatientRootStackParamList>
>;

export function PatientHomeScreen() {
  const navigation = useNavigation<NavProp>();
  const { user, profile } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [therapists, setTherapists] = useState<PublicTherapist[]>([]);
  const [upcomingBookings, setUpcomingBookings] = useState<Booking[]>([]);
  const [recentBookings, setRecentBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setError("");
    try {
      const [therapistsRes, upcomingRes, recentRes] = await Promise.all([
        listPublicTherapists({ limit: 4 }),
        listMyBookings({ upcoming: true, limit: 2 }),
        listMyBookings({ limit: 3 })
      ]);
      setTherapists(therapistsRes.therapists || []);
      setUpcomingBookings(
        (upcomingRes.bookings || []).filter((b) => b.status !== "cancelled")
      );
      setRecentBookings(recentRes.bookings || []);
    } catch (err) {
      setError(extractApiError(err, "Unable to load home dashboard."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const firstName = user?.fullName?.split(" ")[0] || "Patient";
  const locationLabel = profile?.city
    ? `${profile.city}${profile.state ? `, ${profile.state}` : ""}`
    : "Set your home-visit location";

  const handleSearchSubmit = () => {
    navigation.navigate("Explore", {
      initialTab: "therapists",
      initialQuery: searchQuery.trim()
    });
  };

  return (
    <ScreenShell
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        loadDashboard();
      }}
    >
      <View style={styles.topHeader}>
        <BrandHeader subtitle={`Hi, ${firstName}`} />
        <Pressable
          onPress={() => navigation.navigate("LocationManager")}
          style={styles.locationPill}
        >
          <MapPin size={14} color={colors.brand[700]} />
          <Text numberOfLines={1} style={styles.locationText}>
            {locationLabel}
          </Text>
          <ChevronRight size={14} color={colors.brand[700]} />
        </Pressable>
      </View>

      <View style={styles.searchBar}>
        <Search size={18} color={colors.slate[400]} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleSearchSubmit}
          returnKeyType="search"
          placeholder="Search therapists, specialties, or city..."
          placeholderTextColor={colors.slate[400]}
          style={styles.searchInput}
        />
        <Pressable onPress={handleSearchSubmit} style={styles.searchBtn}>
          <Text style={styles.searchBtnText}>Find</Text>
        </Pressable>
      </View>

      <View style={styles.quickBookBanner}>
        <View style={styles.quickBookCopy}>
          <View style={styles.badgeLine}>
            <Sparkles size={14} color={colors.brand[100]} />
            <Text style={styles.badgeLabel}>ON-DEMAND HOME VISIT</Text>
          </View>
          <Text style={styles.bannerTitle}>Book verified physiotherapy care</Text>
          <Text style={styles.bannerText}>
            Pick a service, select a verified therapist, and lock an open slot.
          </Text>
        </View>
        <Button
          title="Quick Book Home Visit"
          variant="secondary"
          onPress={() => navigation.navigate("BookingFlow")}
          style={styles.quickBookBtn}
        />
      </View>

      <AlertBanner type="error" message={error} />

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Physiotherapy Categories</Text>
        <Pressable
          onPress={() => navigation.navigate("Explore", { initialTab: "services" })}
        >
          <Text style={styles.seeAll}>Browse All</Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoryStrip}
        contentContainerStyle={styles.categoryStripContent}
      >
        {SERVICE_CATEGORIES.map((category) => (
          <Pressable
            key={category}
            onPress={() =>
              navigation.navigate("Explore", {
                initialTab: "services",
                initialCategory: category
              })
            }
            style={styles.categoryChip}
          >
            <Text style={styles.categoryText}>{category}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {loading ? (
        <LoadingState label="Loading appointments & verified therapists..." />
      ) : (
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Upcoming Appointment</Text>
            <Pressable onPress={() => navigation.navigate("Appointments")}>
              <Text style={styles.seeAll}>View All</Text>
            </Pressable>
          </View>

          {upcomingBookings.length > 0 ? (
            <BookingCard
              booking={upcomingBookings[0]}
              onPressDetails={() =>
                navigation.navigate("BookingDetail", {
                  bookingId: upcomingBookings[0]._id
                })
              }
            />
          ) : (
            <EmptyState
              icon={CalendarPlus}
              title="No upcoming visits"
              description="Schedule a home physiotherapy session whenever you're ready."
              actionLabel="Book Appointment"
              onAction={() => navigation.navigate("BookingFlow")}
            />
          )}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Featured Verified Therapists</Text>
            <Pressable
              onPress={() =>
                navigation.navigate("Explore", { initialTab: "therapists" })
              }
            >
              <Text style={styles.seeAll}>Explore</Text>
            </Pressable>
          </View>

          {therapists.length > 0 ? (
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
              title="No verified therapists listed yet"
              description="Verified clinicians will appear here once approved."
            />
          )}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <Pressable onPress={() => navigation.navigate("Appointments")}>
              <Text style={styles.seeAll}>History</Text>
            </Pressable>
          </View>

          {recentBookings.length > 0 ? (
            recentBookings.slice(0, 2).map((booking) => (
              <Card key={booking._id} style={styles.activityCard}>
                <Pressable
                  onPress={() =>
                    navigation.navigate("BookingDetail", { bookingId: booking._id })
                  }
                  style={styles.activityRow}
                >
                  <View style={styles.activityIcon}>
                    <Calendar size={18} color={colors.brand[600]} />
                  </View>
                  <View style={styles.activityCopy}>
                    <Text style={styles.activityTitle}>
                      {booking.serviceSnapshot?.name}
                    </Text>
                    <Text style={styles.activityMeta}>
                      Status: {booking.status.replace("_", " ")} •{" "}
                      {booking.therapist?.user?.fullName || "Clinician"}
                    </Text>
                  </View>
                  <ChevronRight size={18} color={colors.slate[400]} />
                </Pressable>
              </Card>
            ))
          ) : (
            <Text style={styles.emptyActivityText}>
              Your booking requests and completed visits will show here.
            </Text>
          )}
        </>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  topHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.lg
  },
  locationPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: colors.brand[50],
    borderWidth: 1,
    borderColor: colors.brand[200],
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    maxWidth: 185
  },
  locationText: {
    ...typography.small,
    color: colors.brand[700],
    fontWeight: "600",
    flexShrink: 1
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
    minHeight: 48,
    gap: spacing.sm,
    marginBottom: spacing.lg
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary
  },
  searchBtn: {
    backgroundColor: colors.brand[50],
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.sm
  },
  searchBtnText: {
    ...typography.caption,
    color: colors.brand[700],
    fontWeight: "700"
  },
  quickBookBanner: {
    backgroundColor: colors.brand[600],
    borderRadius: radii.xl,
    padding: spacing.xl,
    marginBottom: spacing.xl
  },
  quickBookCopy: {
    marginBottom: spacing.md
  },
  badgeLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: spacing.xs
  },
  badgeLabel: {
    ...typography.small,
    color: colors.brand[100],
    fontWeight: "700",
    letterSpacing: 0.6
  },
  bannerTitle: {
    ...typography.h2,
    color: colors.white,
    marginBottom: spacing.xs
  },
  bannerText: {
    ...typography.caption,
    color: colors.brand[100]
  },
  quickBookBtn: {
    backgroundColor: colors.white,
    borderColor: colors.white
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.md,
    marginBottom: spacing.md
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary
  },
  seeAll: {
    ...typography.caption,
    color: colors.brand[600],
    fontWeight: "600"
  },
  categoryStrip: {
    marginBottom: spacing.md
  },
  categoryStripContent: {
    gap: spacing.sm
  },
  categoryChip: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  categoryText: {
    ...typography.caption,
    color: colors.slate[700],
    fontWeight: "600"
  },
  activityCard: {
    padding: spacing.md
  },
  activityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md
  },
  activityIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.brand[50],
    alignItems: "center",
    justifyContent: "center"
  },
  activityCopy: {
    flex: 1
  },
  activityTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: "600"
  },
  activityMeta: {
    ...typography.small,
    color: colors.textSecondary,
    textTransform: "capitalize"
  },
  emptyActivityText: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: spacing.lg
  }
});
