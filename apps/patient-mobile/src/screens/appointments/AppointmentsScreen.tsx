import React, { useCallback, useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Calendar } from "lucide-react-native";
import { AlertBanner } from "../../components/AlertBanner";
import { BookingCard } from "../../components/BookingCard";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { Input } from "../../components/Input";
import { LoadingState } from "../../components/LoadingState";
import { ScreenShell } from "../../components/ScreenShell";
import type { PatientRootStackParamList } from "../../navigation/types";
import { cancelBooking, listMyBookings } from "../../services/patientApi.service";
import { colors, radii, spacing, typography } from "../../theme/tokens";
import type { Booking } from "../../types/api";
import { extractApiError } from "../../utils/formatters";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "upcoming", label: "Upcoming" },
  { key: "requested", label: "Requested" },
  { key: "confirmed", label: "Confirmed" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" }
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

export function AppointmentsScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<PatientRootStackParamList>>();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setError("");
    try {
      const params =
        filter === "upcoming"
          ? { upcoming: true, limit: 50 }
          : filter === "all"
            ? { limit: 50 }
            : { status: filter, limit: 50 };
      const data = await listMyBookings(params);
      setBookings(data.bookings || []);
    } catch (err) {
      setError(extractApiError(err, "Could not load your appointments."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  useFocusEffect(
    useCallback(() => {
      loadBookings();
    }, [loadBookings])
  );

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    setError("");
    setSuccess("");
    try {
      await cancelBooking(cancelTarget._id, cancelReason.trim());
      setCancelTarget(null);
      setCancelReason("");
      setSuccess("Appointment cancelled cleanly.");
      await loadBookings();
    } catch (err) {
      setError(extractApiError(err, "Unable to cancel appointment."));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <ScreenShell
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        loadBookings();
      }}
    >
      <Text style={styles.title}>My Appointments</Text>
      <Text style={styles.subtitle}>
        Track your home-visit physiotherapy sessions and status updates.
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterBar}
        contentContainerStyle={styles.filterContent}
      >
        {FILTERS.map((item) => {
          const active = filter === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setFilter(item.key)}
              style={[styles.filterPill, active && styles.filterPillActive]}
            >
              <Text
                style={[styles.filterText, active && styles.filterTextActive]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <AlertBanner type="error" message={error} />
      <AlertBanner type="success" message={success} />

      {loading ? (
        <LoadingState label="Loading appointments..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No appointments found"
          description="Book a physiotherapy session from Explore to see it here."
          actionLabel="Book Home Visit"
          onAction={() => navigation.navigate("BookingFlow")}
        />
      ) : (
        bookings.map((booking) => (
          <BookingCard
            key={booking._id}
            booking={booking}
            onPressDetails={() =>
              navigation.navigate("BookingDetail", { bookingId: booking._id })
            }
            onCancel={() => setCancelTarget(booking)}
          />
        ))
      )}

      <Modal
        visible={Boolean(cancelTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setCancelTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Cancel Appointment</Text>
            <Text style={styles.modalDesc}>
              Are you sure you want to cancel{" "}
              {cancelTarget?.serviceSnapshot?.name}? This slot will be released.
            </Text>
            <Input
              label="Reason (Optional)"
              placeholder="Schedule conflict or rescheduling..."
              value={cancelReason}
              onChangeText={setCancelReason}
            />
            <View style={styles.modalActions}>
              <Button
                title="Keep Visit"
                variant="outline"
                onPress={() => {
                  setCancelTarget(null);
                  setCancelReason("");
                }}
                style={styles.flexBtn}
              />
              <Button
                title="Confirm Cancel"
                variant="danger"
                loading={cancelling}
                onPress={handleConfirmCancel}
                style={styles.flexBtn}
              />
            </View>
          </View>
        </View>
      </Modal>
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
  filterBar: {
    marginBottom: spacing.md
  },
  filterContent: {
    gap: spacing.sm
  },
  filterPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white
  },
  filterPillActive: {
    backgroundColor: colors.brand[600],
    borderColor: colors.brand[600]
  },
  filterText: {
    ...typography.caption,
    color: colors.slate[700],
    fontWeight: "600"
  },
  filterTextActive: {
    color: colors.white
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "center",
    padding: spacing.lg
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: radii.xl,
    padding: spacing.xl
  },
  modalTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs
  },
  modalDesc: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md
  },
  modalActions: {
    flexDirection: "row",
    gap: spacing.sm
  },
  flexBtn: {
    flex: 1
  }
});
