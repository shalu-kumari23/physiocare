import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  Calendar,
  Clock,
  FileText,
  KeyRound,
  MapPin,
  Navigation,
  Phone,
  User
} from "lucide-react-native";
import { AlertBanner } from "../../components/AlertBanner";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { LoadingState } from "../../components/LoadingState";
import { ScreenShell } from "../../components/ScreenShell";
import { VisitMapPreview } from "../../components/VisitMapPreview";
import { BOOKING_STATUS_META, NEXT_VISIT_TRANSITION } from "../../constants/domain";
import { useAuth } from "../../hooks/useAuth";
import type { TherapistRootStackParamList } from "../../navigation/types";
import {
  openMapsNavigation,
  requestForegroundLocationPermission
} from "../../services/device.service";
import {
  cancelBooking,
  confirmBooking,
  getBookingById,
  updateBookingStatus
} from "../../services/therapistApi.service";
import { colors, spacing, typography } from "../../theme/tokens";
import type { Booking } from "../../types/api";
import {
  extractApiError,
  formatCurrency,
  formatDateTime
} from "../../utils/formatters";

type Props = NativeStackScreenProps<TherapistRootStackParamList, "VisitDetail">;

export function VisitDetailScreen({ route }: Props) {
  const { bookingId } = route.params;
  const { profile } = useAuth();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadDetail = useCallback(async () => {
    setError("");
    try {
      const data = await getBookingById(bookingId);
      setBooking(data);
    } catch (err) {
      setError(extractApiError(err, "Could not load home visit details."));
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleConfirm = async () => {
    if (!booking) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const updated = await confirmBooking(
        booking._id,
        "Confirmed from Clinician Mobile App"
      );
      setBooking(updated);
      setSuccess("Appointment confirmed.");
    } catch (err) {
      setError(extractApiError(err, "Unable to confirm appointment."));
    } finally {
      setBusy(false);
    }
  };

  const handleAdvanceStatus = async (
    nextStatus: "en_route" | "in_progress" | "completed"
  ) => {
    if (!booking) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const updated = await updateBookingStatus(booking._id, {
        status: nextStatus
      });
      setBooking(updated);
      setSuccess(`Visit status updated to '${nextStatus.replace("_", " ")}'.`);
    } catch (err) {
      setError(extractApiError(err, "Unable to update visit status."));
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    if (!booking) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const updated = await cancelBooking(booking._id, cancelReason.trim());
      setBooking(updated);
      setCancelReason("");
      setSuccess("Appointment cancelled.");
    } catch (err) {
      setError(extractApiError(err, "Unable to cancel appointment."));
    } finally {
      setBusy(false);
    }
  };

  const handleOpenDirections = async (locationQuery: string) => {
    await requestForegroundLocationPermission();
    const opened = await openMapsNavigation(locationQuery);
    if (!opened) {
      setError("Could not launch external Maps application.");
    }
  };

  if (loading) {
    return (
      <ScreenShell>
        <LoadingState label="Loading home visit details..." />
      </ScreenShell>
    );
  }

  if (!booking) {
    return (
      <ScreenShell>
        <AlertBanner type="error" message={error || "Visit not found."} />
      </ScreenShell>
    );
  }

  const statusMeta = BOOKING_STATUS_META[booking.status] ?? {
    label: booking.status,
    bg: colors.slate[100],
    text: colors.slate[700]
  };
  const nextStep = NEXT_VISIT_TRANSITION[booking.status];
  const canCancel =
    booking.status === "requested" || booking.status === "confirmed";

  // Existing Phase 5 Booking schema populates Patient User (fullName, email, phone)
  // rather than PatientProfile residential address; fall back to service city area if absent.
  const locationLabel = [profile?.city, profile?.state]
    .filter(Boolean)
    .join(", ");

  return (
    <ScreenShell>
      <AlertBanner type="error" message={error} />
      <AlertBanner type="success" message={success} />

      <Card>
        <View style={styles.topRow}>
          <Badge label={statusMeta.label} bg={statusMeta.bg} text={statusMeta.text} />
          <Text style={styles.price}>
            {formatCurrency(
              booking.serviceSnapshot?.price,
              booking.serviceSnapshot?.currency
            )}
          </Text>
        </View>
        <Text style={styles.title}>{booking.serviceSnapshot?.name}</Text>
        <Text style={styles.category}>{booking.serviceSnapshot?.category}</Text>

        <View style={styles.metaList}>
          <View style={styles.metaRow}>
            <User size={16} color={colors.brand[600]} />
            <Text style={styles.metaText}>
              Patient: {booking.patient?.fullName || "Authorized Patient"}
            </Text>
          </View>
          {booking.patient?.phone ? (
            <View style={styles.metaRow}>
              <Phone size={16} color={colors.slate[500]} />
              <Text style={styles.metaText}>
                Contact: {booking.patient.phone}
              </Text>
            </View>
          ) : null}
          <View style={styles.metaRow}>
            <Calendar size={16} color={colors.slate[500]} />
            <Text style={styles.metaText}>
              Start: {formatDateTime(booking.appointmentStart, booking.timezone)}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <Clock size={16} color={colors.slate[500]} />
            <Text style={styles.metaText}>
              Duration: {booking.serviceSnapshot?.durationMinutes} min • Timezone:{" "}
              {booking.timezone}
            </Text>
          </View>
          {booking.patientNotes ? (
            <View style={styles.metaRow}>
              <FileText size={16} color={colors.slate[500]} />
              <Text style={styles.metaText}>
                Patient Notes: {booking.patientNotes}
              </Text>
            </View>
          ) : null}
        </View>

        {booking.status === "requested" ? (
          <Button
            testID="visit-confirm-button"
            title="Confirm Booking Request"
            loading={busy}
            onPress={handleConfirm}
          />
        ) : null}

        {nextStep ? (
          <Button
            testID="visit-advance-button"
            title={nextStep.label}
            loading={busy}
            onPress={() => handleAdvanceStatus(nextStep.nextStatus)}
          />
        ) : null}
      </Card>

      <Card>
        <View style={styles.cardHeader}>
          <MapPin size={18} color={colors.brand[600]} />
          <Text style={styles.sectionTitle}>Home Visit Navigation</Text>
        </View>

        <VisitMapPreview
          title={booking.patient?.fullName || "Home Visit Area"}
          subtitle={
            locationLabel
              ? `Service City Area: ${locationLabel}`
              : "Patient notes/city coordinates will display here"
          }
        />

        <Text style={styles.infoNote}>
          Note: The current Booking API attaches patient contact details and
          care notes (`patientNotes`), while dedicated booking-level residential
          street coordinates (`visitAddress`) are planned for a future backend
          update. Verify exact flat/landmark in patient notes or phone call.
        </Text>

        {locationLabel || booking.patientNotes ? (
          <Button
            title="Open Maps Navigation"
            variant="secondary"
            onPress={() =>
              handleOpenDirections(locationLabel || booking.patientNotes || "")
            }
          />
        ) : null}
      </Card>

      <Card>
        <View style={styles.cardHeader}>
          <KeyRound size={18} color={colors.slate[600]} />
          <Text style={styles.sectionTitle}>Visit Check-In OTP</Text>
          <Badge label="Future Phase" bg="#FEF3C7" text="#B45309" />
        </View>
        <Text style={styles.infoNote}>
          In-person visit OTP verification requires a dedicated backend OTP
          endpoint and is deferred to a future release. Use status controls above
          to track En Route → In Progress → Completed.
        </Text>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Lifecycle Timeline</Text>
        {(booking.statusHistory || []).map((entry, idx) => (
          <View key={`${entry.status}-${idx}`} style={styles.timelineRow}>
            <Text style={styles.timelineStatus}>
              {entry.status.replace("_", " ")}
            </Text>
            <Text style={styles.timelineDate}>
              {formatDateTime(entry.changedAt, booking.timezone)}
            </Text>
            {entry.note ? (
              <Text style={styles.timelineNote}>{entry.note}</Text>
            ) : null}
          </View>
        ))}
      </Card>

      {canCancel ? (
        <Card>
          <Text style={styles.sectionTitle}>Cancel Booking</Text>
          <Input
            label="Cancellation Reason"
            placeholder="Reason for cancellation..."
            value={cancelReason}
            onChangeText={setCancelReason}
          />
          <Button
            title="Cancel Appointment"
            variant="danger"
            loading={busy}
            onPress={handleCancel}
          />
        </Card>
      ) : null}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm
  },
  price: {
    ...typography.h3,
    color: colors.brand[700],
    fontWeight: "700"
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary
  },
  category: {
    ...typography.caption,
    color: colors.brand[700],
    marginBottom: spacing.md
  },
  metaList: {
    gap: spacing.sm,
    marginBottom: spacing.md
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  metaText: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.sm
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    flex: 1
  },
  infoNote: {
    ...typography.small,
    color: colors.textSecondary,
    marginBottom: spacing.md
  },
  timelineRow: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate[100]
  },
  timelineStatus: {
    ...typography.caption,
    fontWeight: "700",
    color: colors.textPrimary,
    textTransform: "capitalize"
  },
  timelineDate: {
    ...typography.small,
    color: colors.textMuted
  },
  timelineNote: {
    ...typography.small,
    color: colors.textSecondary,
    marginTop: 2
  }
});
