import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { AlertCircle, CheckCircle2, Info } from "lucide-react-native";
import { colors, radii, spacing, typography } from "../theme/tokens";

type AlertType = "error" | "success" | "info" | "warning";

const PALETTE: Record<AlertType, { bg: string; border: string; text: string }> = {
  error: { bg: colors.danger[50], border: colors.danger[100], text: colors.danger[700] },
  success: { bg: colors.success[50], border: colors.success[100], text: colors.success[700] },
  info: { bg: colors.brand[50], border: colors.brand[100], text: colors.brand[700] },
  warning: { bg: colors.warning[50], border: colors.warning[100], text: colors.warning[700] }
};

export function AlertBanner({
  type = "info",
  message
}: {
  type?: AlertType;
  message: string;
}) {
  if (!message) return null;
  const palette = PALETTE[type];
  const Icon =
    type === "success" ? CheckCircle2 : type === "info" ? Info : AlertCircle;

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.container,
        { backgroundColor: palette.bg, borderColor: palette.border }
      ]}
    >
      <Icon size={18} color={palette.text} />
      <Text style={[styles.text, { color: palette.text }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    marginBottom: spacing.md
  },
  text: {
    ...typography.caption,
    flex: 1
  }
});
