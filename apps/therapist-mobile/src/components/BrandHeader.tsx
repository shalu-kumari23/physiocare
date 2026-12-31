import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Stethoscope } from "lucide-react-native";
import { colors, radii, spacing, typography } from "../theme/tokens";

export function BrandHeader({ subtitle }: { subtitle?: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.logoBadge}>
        <Stethoscope size={22} color={colors.white} />
      </View>
      <View>
        <Text style={styles.brandName}>PhysioCare Clinician</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2
  },
  logoBadge: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.teal[600],
    alignItems: "center",
    justifyContent: "center"
  },
  brandName: {
    ...typography.h3,
    color: colors.textPrimary,
    fontWeight: "700"
  },
  subtitle: {
    ...typography.small,
    color: colors.textSecondary
  }
});
