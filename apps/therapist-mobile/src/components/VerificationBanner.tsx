import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { ShieldAlert, ShieldCheck } from "lucide-react-native";
import { VERIFICATION_STATUS_META } from "../constants/domain";
import { colors, spacing, typography } from "../theme/tokens";
import type { VerificationStatus } from "../types/api";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card } from "./Card";

export function VerificationBanner({
  status = "pending",
  notes,
  onActionPress,
  actionLabel
}: {
  status?: VerificationStatus;
  notes?: string;
  onActionPress?: () => void;
  actionLabel?: string;
}) {
  const meta = VERIFICATION_STATUS_META[status] ?? VERIFICATION_STATUS_META.pending;
  const Icon = status === "verified" ? ShieldCheck : ShieldAlert;

  return (
    <Card style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.titleWrap}>
          <Icon size={18} color={meta.text} />
          <Text style={styles.heading}>Verification Status</Text>
        </View>
        <Badge label={meta.label} bg={meta.bg} text={meta.text} />
      </View>

      <Text style={styles.desc}>{meta.description}</Text>

      {notes ? (
        <View style={styles.notesBox}>
          <Text style={styles.notesLabel}>Administrator Feedback:</Text>
          <Text style={styles.notesText}>{notes}</Text>
        </View>
      ) : null}

      {onActionPress && actionLabel ? (
        <Button
          title={actionLabel}
          variant="outline"
          onPress={onActionPress}
          style={styles.btn}
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm
  },
  titleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2
  },
  heading: {
    ...typography.h3,
    color: colors.textPrimary
  },
  desc: {
    ...typography.caption,
    color: colors.textSecondary
  },
  notesBox: {
    marginTop: spacing.sm,
    padding: spacing.sm + 2,
    backgroundColor: colors.slate[50],
    borderRadius: 8
  },
  notesLabel: {
    ...typography.small,
    fontWeight: "700",
    color: colors.textPrimary
  },
  notesText: {
    ...typography.small,
    color: colors.textSecondary
  },
  btn: {
    marginTop: spacing.md
  }
});
