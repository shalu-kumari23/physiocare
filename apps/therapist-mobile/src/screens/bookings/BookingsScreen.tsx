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
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { Input } from "../../components/Input";
import { LoadingState } from "../../components/LoadingState";
import { ScreenShell } from "../../components/ScreenShell";
import { TherapistBookingCard } from "../../components/TherapistBookingCard";
import type { TherapistRootStackParamList } from "../../navigation/types";
import {
  cancelBooking,
  confirmBooking,
  listMyBookings,
  updateBookingStatus
} from "../../services/therapistApi.service";
import { colors, radii, spacing, typography } from "../../theme/tokens";
import type { Booking } from "../../types/api";
import { extractApiError } from "../../utils/formatters";

const FILTERS = [
  { key: "", label: "All" },
  { key: "requested", label: "Requested" },
  { key: "confirmed", label: "Confirmed" },
  { key: "en_route", label: "En Route" },
  { key: "in_progress", label: "In Progress" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" }
] as const;

export function BookingsScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<TherapistRootStackParamList>>();
  const [statusFilter, setStatusFilter] = useState("");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const loadBookings = useCallback(async () => {
    setError("");
    try {
      const data = await listMyBookings({
        status: statusFilter || undefined,
        limit: 50
      });
      setBookings(data.bookings || []);
    } catch (err) {
      setError(extractApiError(err, "Unable to load bookings."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  useFocusEffect(
    useCallback(() => {
      loadBookings();
    }, [loadBookings])
  );

  const handleConfirm = async (bookingId: string) => {
    setBusyId(bookingId);
    setError("");
    setSuccess("");
    try {
      await confirmBooking(bookingId, "Confirmed by physiotherapist");
      setSuccess("Appointment confirmed.");
      await loadBookings();
    } catch (err) {
      setError(extractApiError(err, "Failed to confirm booking."));
    } finally {
      setBusyId("");
    }
  };

  const handleAdvanceStatus = async (
    bookingId: string,
    nextStatus: "en_route" | "in_progress" | "completed"
  ) => {
    setBusyId(bookingId);
    setError("");
    setSuccess("");
    try {
      await updateBookingStatus(bookingId, { status: nextStatus });
      setSuccess(`Visit moved to '${nextStatus.replace("_", " ")}'.`);
      await loadBookings();
    } catch (err) {
      setError(extractApiError(err, "Could not update booking status."));
    } finally {
      setBusyId("");
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setBusyId(cancelTarget._id);
    setError("");
    setSuccess("");
    try {
      await cancelBooking(cancelTarget._id, cancelReason.trim());
      setCancelTarget(null);
      setCancelReason("");
      setSuccess("Booking cancelled cleanly.");
      await loadBookings();
    } catch (err) {
      setError(extractApiError(err, "Unable to cancel booking."));
    } finally {
      setBusyId("");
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
      <Text style={styles.title}>Assigned Bookings</Text>
      <Text style={styles.subtitle}>
        Accept pending requests and progress live home visits step by step.
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterBar}
        contentContainerStyle={styles.filterContent}
      >
        {FILTERS.map((item) => {
          const active = statusFilter === item.key;
          return (
            <Pressable
              key={item.label}
              onPress={() => setStatusFilter(item.key)}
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
        <LoadingState label="Loading patient visits..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No assigned bookings"
          description="Incoming and scheduled home visits will appear here."
        />
      ) : (
        bookings.map((booking) => (
          <TherapistBookingCard
            key={booking._id}
            booking={booking}
            busy={busyId === booking._id}
            onPressDetails={() =>
              navigation.navigate("VisitDetail", { bookingId: booking._id })
            }
            onConfirm={() => handleConfirm(booking._id)}
            onAdvanceStatus={(nextStatus) =>
              handleAdvanceStatus(booking._id, nextStatus)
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
            <Text style={styles.modalTitle}>Cancel Assigned Visit</Text>
            <Text style={styles.modalDesc}>
              Cancelling will release the appointment slot for{" "}
              {cancelTarget?.patient?.fullName}.
            </Text>
            <Input
              label="Cancellation Reason"
              placeholder="Explain why the visit must be cancelled..."
              value={cancelReason}
              onChangeText={setCancelReason}
            />
            <View style={styles.modalActions}>
              <Button
                title="Keep"
                variant="outline"
                onPress={() => {
                  setCancelTarget(null);
                  setCancelReason("");
                }}
                style={styles.flexBtn}
              />
              <Button
                title="Cancel Visit"
                variant="danger"
                loading={busyId === cancelTarget?._id}
                onPress={handleCancel}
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
