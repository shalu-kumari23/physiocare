import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Clock, MapPin, Stethoscope } from "lucide-react-native";
import { colors, spacing, typography } from "../theme/tokens";
import type { PhysioService, PublicTherapist } from "../types/api";
import { formatCurrency } from "../utils/formatters";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card } from "./Card";

export function ServiceCard({
  service,
  onBook,
  onPressTherapist
}: {
  service: PhysioService;
  onBook: () => void;
  onPressTherapist?: (therapistId: string) => void;
}) {
  const therapist =
    typeof service.therapist === "object"
      ? (service.therapist as PublicTherapist)
      : null;

  return (
    <Card>
      <View style={styles.headerRow}>
        <Badge label={service.category} />
        <Text style={styles.price}>
          {formatCurrency(service.price, service.currency)}
        </Text>
      </View>

      <Text style={styles.title}>{service.name}</Text>

      {service.description ? (
        <Text numberOfLines={2} style={styles.description}>
          {service.description}
        </Text>
      ) : null}

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Clock size={14} color={colors.slate[500]} />
          <Text style={styles.metaText}>{service.durationMinutes} min</Text>
        </View>
        {therapist?.city ? (
          <View style={styles.metaItem}>
            <MapPin size={14} color={colors.slate[500]} />
            <Text style={styles.metaText}>
              {therapist.city}
              {therapist.state ? `, ${therapist.state}` : ""}
            </Text>
          </View>
        ) : null}
      </View>

      {therapist ? (
        <Pressable
          onPress={() => onPressTherapist?.(therapist._id)}
          style={styles.therapistRow}
        >
          <Stethoscope size={15} color={colors.brand[600]} />
          <Text style={styles.therapistName}>
            {therapist.user?.fullName || "Verified Physiotherapist"}
          </Text>
          {therapist.qualification ? (
            <Text style={styles.qual}>• {therapist.qualification}</Text>
          ) : null}
        </Pressable>
      ) : null}

      <Button title="Book Home Visit" onPress={onBook} style={styles.cta} />
    </Card>
  );
}

const styles = StyleSheet.create({
  headerRow: {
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
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs
  },
  description: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.sm
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    marginBottom: spacing.sm
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs
  },
  metaText: {
    ...typography.small,
    color: colors.textSecondary
  },
  therapistRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.slate[100],
    marginBottom: spacing.md
  },
  therapistName: {
    ...typography.caption,
    color: colors.brand[700],
    fontWeight: "600"
  },
  qual: {
    ...typography.small,
    color: colors.textMuted
  },
  cta: {
    marginTop: spacing.xs
  }
});
