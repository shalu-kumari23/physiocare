import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Calendar, Clock, Phone, User } from "lucide-react-native";
import { BOOKING_STATUS_META, NEXT_VISIT_TRANSITION } from "../constants/domain";
import { colors, spacing, typography } from "../theme/tokens";
import type { Booking } from "../types/api";
import { formatCurrency, formatDateTime } from "../utils/formatters";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card } from "./Card";

export function TherapistBookingCard({
  booking,
  busy = false,
  onPressDetails,
  onConfirm,
  onAdvanceStatus,
  onCancel
}: {
  booking: Booking;
  busy?: boolean;
  onPressDetails: () => void;
  onConfirm?: () => void;
  onAdvanceStatus?: (nextStatus: "en_route" | "in_progress" | "completed") => void;
  onCancel?: () => void;
}) {
  const statusMeta = BOOKING_STATUS_META[booking.status] ?? {
    label: booking.status,
    bg: colors.slate[100],
    text: colors.slate[700]
  };
  const nextStep = NEXT_VISIT_TRANSITION[booking.status];
  const canCancel =
    booking.status === "requested" || booking.status === "confirmed";

  return (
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

      <Text style={styles.serviceName}>{booking.serviceSnapshot?.name}</Text>

      <View style={styles.meta}>
        <View style={styles.metaRow}>
          <User size={14} color={colors.brand[600]} />
          <Text style={styles.metaText}>
            Patient: {booking.patient?.fullName || "Authorized Patient"}
          </Text>
        </View>
        {booking.patient?.phone ? (
          <View style={styles.metaRow}>
            <Phone size={14} color={colors.slate[500]} />
            <Text style={styles.metaText}>{booking.patient.phone}</Text>
          </View>
        ) : null}
        <View style={styles.metaRow}>
          <Calendar size={14} color={colors.slate[500]} />
          <Text style={styles.metaText}>
            {formatDateTime(booking.appointmentStart, booking.timezone)}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Clock size={14} color={colors.slate[500]} />
          <Text style={styles.metaText}>
            {booking.serviceSnapshot?.durationMinutes || 60} minutes
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Button
          title="Visit Details"
          variant="outline"
          onPress={onPressDetails}
          style={styles.flexBtn}
        />
        {booking.status === "requested" && onConfirm ? (
          <Button
            title="Confirm"
            loading={busy}
            onPress={onConfirm}
            style={styles.flexBtn}
          />
        ) : null}
        {nextStep && onAdvanceStatus ? (
          <Button
            title={nextStep.label}
            loading={busy}
            onPress={() => onAdvanceStatus(nextStep.nextStatus)}
            style={styles.flexBtn}
          />
        ) : null}
      </View>

      {canCancel && onCancel ? (
        <Button
          title="Cancel Appointment"
          variant="danger"
          disabled={busy}
          onPress={onCancel}
          style={styles.cancelBtn}
        />
      ) : null}
    </Card>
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
    color: colors.textPrimary,
    fontWeight: "700"
  },
  serviceName: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm
  },
  meta: {
    gap: spacing.xs + 2,
    marginBottom: spacing.md
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2
  },
  metaText: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm
  },
  flexBtn: {
    flex: 1
  },
  cancelBtn: {
    marginTop: spacing.sm
  }
});
