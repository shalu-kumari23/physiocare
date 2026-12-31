import React from "react";
import { StyleSheet, Text } from "react-native";
import { Card } from "../../components/Card";
import { ScreenShell } from "../../components/ScreenShell";
import { colors, spacing, typography } from "../../theme/tokens";

export function SupportScreen() {
  return (
    <ScreenShell>
      <Text style={styles.title}>Clinician Support & Guidelines</Text>

      <Card>
        <Text style={styles.heading}>Verification Process</Text>
        <Text style={styles.body}>
          New clinician accounts begin in Pending status. Once you complete your
          qualification, license number, city, and bio, a PhysioCare admin moves
          your profile through Under Review to Verified. Only verified clinicians
          appear in public search and can publish services.
        </Text>
      </Card>

      <Card>
        <Text style={styles.heading}>Visit Lifecycle Rules</Text>
        <Text style={styles.body}>
          Assigned visits follow strict state transitions enforced by the server:
          Requested → Confirmed → En Route → In Progress → Completed. Cancellations
          are permitted prior to En Route.
        </Text>
      </Card>

      <Card>
        <Text style={styles.heading}>Clinician Helpdesk (Placeholder)</Text>
        <Text style={styles.body}>
          Clinician Support Email: clinicians@physiocare.example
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
