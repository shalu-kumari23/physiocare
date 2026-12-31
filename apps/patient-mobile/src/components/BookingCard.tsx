import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Calendar, Clock, Stethoscope } from "lucide-react-native";
import { BOOKING_STATUS_META } from "../constants/domain";
import { colors, spacing, typography } from "../theme/tokens";
import type { Booking } from "../types/api";
import { formatCurrency, formatDateTime } from "../utils/formatters";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card } from "./Card";

export function BookingCard({
  booking,
  onPressDetails,
  onCancel
}: {
  booking: Booking;
  onPressDetails: () => void;
  onCancel?: () => void;
}) {
  const statusMeta = BOOKING_STATUS_META[booking.status] ?? {
    label: booking.status,
    bg: colors.slate[100],
    text: colors.slate[700]
  };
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

      <Text style={styles.serviceName}>
        {booking.serviceSnapshot?.name || "Physiotherapy Session"}
      </Text>

      <View style={styles.meta}>
        <View style={styles.metaRow}>
          <Stethoscope size={14} color={colors.brand[600]} />
          <Text style={styles.metaText}>
            {booking.therapist?.user?.fullName || "Verified Physiotherapist"}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Calendar size={14} color={colors.slate[500]} />
          <Text style={styles.metaText}>
            {formatDateTime(booking.appointmentStart, booking.timezone)}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Clock size={14} color={colors.slate[500]} />
          <Text style={styles.metaText}>
            {booking.serviceSnapshot?.durationMinutes || 60} minutes •{" "}
            {booking.timezone}
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Button
          title="View Details"
          variant="outline"
          onPress={onPressDetails}
          style={styles.flexBtn}
        />
        {canCancel && onCancel ? (
          <Button
            title="Cancel"
            variant="danger"
            onPress={onCancel}
            style={styles.flexBtn}
          />
        ) : null}
      </View>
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
  }
});
