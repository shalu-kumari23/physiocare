import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { HeartPulse } from "lucide-react-native";
import { colors, radii, spacing, typography } from "../../theme/tokens";

export function SplashScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.logoBox}>
        <HeartPulse size={38} color={colors.white} />
      </View>
      <Text style={styles.title}>PhysioCare</Text>
      <Text style={styles.subtitle}>Home Physiotherapy Marketplace</Text>
      <ActivityIndicator
        size="small"
        color={colors.brand[600]}
        style={styles.spinner}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.brand[50],
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xxl
  },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: radii.xl,
    backgroundColor: colors.brand[600],
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs
  },
  spinner: {
    marginTop: spacing.xxl
  }
});
