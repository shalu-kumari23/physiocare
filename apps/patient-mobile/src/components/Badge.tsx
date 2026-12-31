import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { radii, spacing, typography } from "../theme/tokens";

export function Badge({
  label,
  bg = "#E0F2FE",
  text = "#0369A1"
}: {
  label: string;
  bg?: string;
  text?: string;
}) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.label, { color: text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill
  },
  label: {
    ...typography.small,
    fontWeight: "600"
  }
});
