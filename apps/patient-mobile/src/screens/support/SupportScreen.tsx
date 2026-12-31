import React from "react";
import { StyleSheet, Text } from "react-native";
import { Card } from "../../components/Card";
import { ScreenShell } from "../../components/ScreenShell";
import { colors, spacing, typography } from "../../theme/tokens";

export function SupportScreen() {
  return (
    <ScreenShell>
      <Text style={styles.title}>PhysioCare Support & Privacy</Text>

      <Card>
        <Text style={styles.heading}>Booking & Cancellation Policy</Text>
        <Text style={styles.body}>
          You can cancel appointments that are in Requested or Confirmed status
          directly from My Appointments. Once a physiotherapist marks a visit En
          Route or In Progress, please contact PhysioCare support for assistance.
        </Text>
      </Card>

      <Card>
        <Text style={styles.heading}>Your Data & Privacy</Text>
        <Text style={styles.body}>
          Authentication tokens are stored in encrypted device storage using Expo
          SecureStore. Your medical history and home address are strictly scoped to
          your authenticated patient account.
        </Text>
      </Card>

      <Card>
        <Text style={styles.heading}>Support Contact (Placeholder)</Text>
        <Text style={styles.body}>
          Support Email: support@physiocare.example{"\n"}
          Hours: Monday – Saturday, 08:00 – 20:00 IST
        </Text>
      </Card>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.md
  },
  heading: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs
  },
  body: {
    ...typography.body,
    color: colors.textSecondary
  }
});
