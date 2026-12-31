import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { CompositeNavigationProp } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  Navigation
} from "lucide-react-native";
import { AlertBanner } from "../../components/AlertBanner";
import { BrandHeader } from "../../components/BrandHeader";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { LoadingState } from "../../components/LoadingState";
import { ScreenShell } from "../../components/ScreenShell";
import { TherapistBookingCard } from "../../components/TherapistBookingCard";
import { VerificationBanner } from "../../components/VerificationBanner";
import { useAuth } from "../../hooks/useAuth";
import type {
  TherapistRootStackParamList,
  TherapistTabParamList
} from "../../navigation/types";
import {
  confirmBooking,
  listMyBookings,
  listMyServices
} from "../../services/therapistApi.service";
import { colors, radii, spacing, typography } from "../../theme/tokens";
import type { Booking } from "../../types/api";
import {
  calculateProfileCompletion,
  extractApiError,
  isSameLocalCalendarDay
} from "../../utils/formatters";

type NavProp = CompositeNavigationProp<
  BottomTabNavigationProp<TherapistTabParamList, "Dashboard">,
  NativeStackNavigationProp<TherapistRootStackParamList>
>;

export function TherapistDashboardScreen() {
  const navigation = useNavigation<NavProp>();
  const { user, profile, refreshProfile } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [serviceCount, setServiceCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setError("");
    try {
      const [, bookingsData, servicesList] = await Promise.all([
        refreshProfile(),
        listMyBookings({ limit: 50 }),
        listMyServices()
      ]);
      setBookings(bookingsData.bookings || []);
      setServiceCount(servicesList?.length ?? 0);
    } catch (err) {
      setError(extractApiError(err, "Unable to load clinician dashboard."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [refreshProfile]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const handleConfirm = async (bookingId: string) => {
    setBusyId(bookingId);
    setError("");
    try {
      await confirmBooking(bookingId, "Confirmed via Clinician Mobile App");
      await loadDashboard();
    } catch (err) {
      setError(extractApiError(err, "Failed to confirm booking."));
    } finally {
      setBusyId("");
    }
  };

  const todayCount = bookings.filter(
    (b) => b.status !== "cancelled" && isSameLocalCalendarDay(b.appointmentStart)
  ).length;
  const requestedList = bookings.filter((b) => b.status === "requested");
  const upcomingVisits = bookings.filter(
    (b) =>
      b.status === "confirmed" ||
      b.status === "en_route" ||
      b.status === "in_progress"
  );
  const completedCount = bookings.filter((b) => b.status === "completed").length;

  const completion = calculateProfileCompletion(profile);

  return (
    <ScreenShell
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        loadDashboard();
      }}
    >
      <View style={styles.header}>
        <BrandHeader subtitle={`Welcome, ${user?.fullName || "Clinician"}`} />
      </View>

      <AlertBanner type="error" message={error} />

      <VerificationBanner
        status={profile?.verificationStatus}
        notes={profile?.verificationNotes}
        actionLabel={
          completion.percent < 100
            ? `Complete Profile (${completion.percent}%)`
            : "Review Onboarding Details"
        }
        onActionPress={() => navigation.navigate("EditTherapistProfile")}
      />

      {completion.percent < 100 ? (
        <Card style={styles.completionCard}>
          <Text style={styles.completionTitle}>
            Onboarding Progress: {completion.percent}%
          </Text>
          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, { width: `${completion.percent}%` }]}
            />
          </View>
          <Text style={styles.completionSub}>
            Missing: {completion.missingFields.join(", ")}
          </Text>
        </Card>
      ) : null}

      {loading ? (
        <LoadingState label="Syncing schedule and booking metrics..." />
      ) : (
        <>
          <View style={styles.metricsGrid}>
            <MetricCard
              icon={Clock}
              label="Today"
              value={String(todayCount)}
              accent={colors.brand[600]}
            />
            <MetricCard
              icon={ClipboardList}
              label="Pending"
              value={String(requestedList.length)}
              accent={colors.warning[600]}
            />
            <MetricCard
              icon={Navigation}
              label="Upcoming"
              value={String(upcomingVisits.length)}
              accent={colors.teal[600]}
            />
            <MetricCard
              icon={CheckCircle2}
              label="Completed"
              value={String(completedCount)}
              accent={colors.success[600]}
            />
          </View>

          <Card>
            <Text style={styles.sectionTitle}>Quick Shortcuts</Text>
            <View style={styles.shortcutsRow}>
              <Button
                title="Availability"
                variant="secondary"
                onPress={() => navigation.navigate("Availability")}
                style={styles.flexBtn}
              />
              <Button
                title={`Services (${serviceCount})`}
                variant="outline"
                onPress={() => navigation.navigate("Services")}
                style={styles.flexBtn}
              />
            </View>
          </Card>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Pending Requests</Text>
            <CalendarClock size={18} color={colors.brand[600]} />
          </View>

          {requestedList.length === 0 ? (
            <Card>
              <Text style={styles.muted}>
                No pending booking requests right now.
              </Text>
            </Card>
          ) : (
            requestedList.slice(0, 3).map((booking) => (
              <TherapistBookingCard
                key={booking._id}
                booking={booking}
                busy={busyId === booking._id}
                onPressDetails={() =>
                  navigation.navigate("VisitDetail", { bookingId: booking._id })
                }
                onConfirm={() => handleConfirm(booking._id)}
              />
            ))
          )}
        </>
      )}
    </ScreenShell>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  accent
}: {
  icon: typeof Clock;
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <Card style={styles.metricCard}>
      <Icon size={18} color={accent} />
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: spacing.lg
  },
  completionCard: {
    backgroundColor: colors.brand[50],
    borderColor: colors.brand[200]
  },
  completionTitle: {
    ...typography.caption,
    fontWeight: "700",
    color: colors.brand[700],
    marginBottom: spacing.xs
  },
  progressTrack: {
    height: 8,
    backgroundColor: colors.brand[100],
    borderRadius: radii.pill,
    overflow: "hidden",
    marginBottom: spacing.xs
  },
  progressFill: {
    height: "100%",
    backgroundColor: colors.brand[600]
  },
  completionSub: {
    ...typography.small,
    color: colors.brand[700]
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.sm
  },
  metricCard: {
    width: "48.5%",
    marginBottom: spacing.xs,
    gap: spacing.xs
  },
  metricValue: {
    ...typography.h2,
    color: colors.textPrimary
  },
  metricLabel: {
    ...typography.small,
    color: colors.textSecondary
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm
  },
  shortcutsRow: {
    flexDirection: "row",
    gap: spacing.sm
  },
  flexBtn: {
    flex: 1
  },
  muted: {
    ...typography.caption,
    color: colors.textSecondary
  }
});
