import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Calendar, Clock, FileText, Stethoscope } from "lucide-react-native";
import { AlertBanner } from "../../components/AlertBanner";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { LoadingState } from "../../components/LoadingState";
import { ScreenShell } from "../../components/ScreenShell";
import { BOOKING_STATUS_META } from "../../constants/domain";
import type { PatientRootStackParamList } from "../../navigation/types";
import { cancelBooking, getBookingById } from "../../services/patientApi.service";
import { colors, spacing, typography } from "../../theme/tokens";
import type { Booking } from "../../types/api";
import {
  extractApiError,
  formatCurrency,
  formatDateTime
} from "../../utils/formatters";

type Props = NativeStackScreenProps<PatientRootStackParamList, "BookingDetail">;

export function BookingDetailScreen({ route }: Props) {
  const { bookingId } = route.params;
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [reason, setReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadDetail = useCallback(async () => {
    setError("");
    try {
      const data = await getBookingById(bookingId);
      setBooking(data);
    } catch (err) {
      setError(extractApiError(err, "Unable to load booking details."));
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleCancel = async () => {
    if (!booking) return;
    setCancelling(true);
    setError("");
    setSuccess("");
    try {
      const updated = await cancelBooking(booking._id, reason.trim());
      setBooking(updated);
      setReason("");
      setSuccess("Your booking has been cancelled.");
    } catch (err) {
      setError(extractApiError(err, "Unable to cancel booking."));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <ScreenShell>
        <LoadingState label="Loading booking summary..." />
      </ScreenShell>
    );
  }

  if (!booking) {
    return (
      <ScreenShell>
        <AlertBanner type="error" message={error || "Booking not found."} />
      </ScreenShell>
    );
  }

  const statusMeta = BOOKING_STATUS_META[booking.status] ?? {
    label: booking.status,
    bg: colors.slate[100],
    text: colors.slate[700]
  };
  const canCancel =
    booking.status === "requested" || booking.status === "confirmed";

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
            <Stethoscope size={16} color={colors.brand[600]} />
            <Text style={styles.metaText}>
              Clinician:{" "}
              {booking.therapist?.user?.fullName || "Verified Physiotherapist"}
            </Text>
          </View>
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
              <Text style={styles.metaText}>Notes: {booking.patientNotes}</Text>
            </View>
          ) : null}
        </View>

        {booking.status === "requested" ? (
          <AlertBanner
            type="info"
            message="This booking is requested and awaits confirmation from your physiotherapist."
          />
        ) : null}

        {booking.cancellationReason ? (
          <AlertBanner
            type="warning"
            message={`Cancellation note: ${booking.cancellationReason}`}
          />
        ) : null}
      </Card>

      <Text style={styles.sectionTitle}>Appointment Timeline</Text>
      <Card>
        {(booking.statusHistory || []).length === 0 ? (
          <Text style={styles.muted}>Status recorded: {booking.status}</Text>
        ) : (
          booking.statusHistory?.map((entry, idx) => (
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
          ))
        )}
      </Card>

      {canCancel ? (
        <Card>
          <Text style={styles.sectionTitle}>Cancel Booking</Text>
          <Input
            label="Cancellation Reason (Optional)"
            placeholder="Let your physiotherapist know why..."
            value={reason}
            onChangeText={setReason}
          />
          <Button
            title="Cancel Appointment"
            variant="danger"
            loading={cancelling}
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
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm
  },
  muted: {
    ...typography.caption,
    color: colors.textSecondary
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
