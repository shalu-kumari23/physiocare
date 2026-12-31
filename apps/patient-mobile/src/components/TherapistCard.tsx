import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Award, MapPin, ShieldCheck } from "lucide-react-native";
import { colors, spacing, typography } from "../theme/tokens";
import type { PublicTherapist } from "../types/api";
import { formatCurrency } from "../utils/formatters";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card } from "./Card";

export function TherapistCard({
  therapist,
  onViewProfile,
  onBook
}: {
  therapist: PublicTherapist;
  onViewProfile: () => void;
  onBook?: () => void;
}) {
  return (
    <Card>
      <View style={styles.topRow}>
        <View style={styles.infoCol}>
          <Text style={styles.name}>
            {therapist.user?.fullName || "Verified Physiotherapist"}
          </Text>
          <Text style={styles.spec}>
            {therapist.specialization || "General Physiotherapy"}
          </Text>
        </View>
        <Badge label="Verified" bg="#D1FAE5" text="#047857" />
      </View>

      <View style={styles.metaList}>
        {therapist.qualification ? (
          <View style={styles.metaRow}>
            <Award size={15} color={colors.brand[600]} />
            <Text style={styles.metaText}>{therapist.qualification}</Text>
          </View>
        ) : null}
        <View style={styles.metaRow}>
          <ShieldCheck size={15} color={colors.teal[600]} />
          <Text style={styles.metaText}>
            {therapist.yearsOfExperience ?? 0} yrs experience • Consultation{" "}
            {formatCurrency(therapist.consultationFee)}
          </Text>
        </View>
        {therapist.city ? (
          <View style={styles.metaRow}>
            <MapPin size={15} color={colors.slate[500]} />
            <Text style={styles.metaText}>
              {therapist.city}
              {therapist.state ? `, ${therapist.state}` : ""}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.actions}>
        <Button
          title="View Profile"
          variant="outline"
          onPress={onViewProfile}
          style={styles.flexBtn}
        />
        {onBook ? (
          <Button
            title="Book Visit"
            onPress={onBook}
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
    alignItems: "flex-start",
    gap: spacing.sm,
    marginBottom: spacing.sm
  },
  infoCol: {
    flex: 1
  },
  name: {
    ...typography.h3,
    color: colors.textPrimary
  },
  spec: {
    ...typography.caption,
    color: colors.brand[700],
    marginTop: 2
  },
  metaList: {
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
