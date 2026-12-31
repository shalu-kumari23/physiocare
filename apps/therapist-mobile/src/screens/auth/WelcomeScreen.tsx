import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { CalendarClock, ClipboardCheck, Navigation } from "lucide-react-native";
import { BrandHeader } from "../../components/BrandHeader";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { ScreenShell } from "../../components/ScreenShell";
import type { AuthStackParamList } from "../../navigation/types";
import { colors, radii, spacing, typography } from "../../theme/tokens";

type Props = NativeStackScreenProps<AuthStackParamList, "Welcome">;

const HIGHLIGHTS = [
  {
    icon: ClipboardCheck,
    title: "Credential Onboarding",
    body: "Submit qualifications, registration details, and clinic coverage for administrator verification."
  },
  {
    icon: CalendarClock,
    title: "Timezone-Aware Schedule",
    body: "Manage recurring weekly availability, buffer times, and blocked dates effortlessly."
  },
  {
    icon: Navigation,
    title: "Home Visit Lifecycle",
    body: "Confirm appointment requests and update live visit steps (En Route -> In Progress -> Completed)."
  }
];

export function WelcomeScreen({ navigation }: Props) {
  return (
    <ScreenShell>
      <View style={styles.header}>
        <BrandHeader subtitle="Clinician Home-Visit Workspace" />
      </View>

      <View style={styles.hero}>
        <Text style={styles.heroTitle}>
          Manage your home-visit physiotherapy practice on the move.
        </Text>
        <Text style={styles.heroBody}>
          Track verification, publish services once approved, control your weekly
          calendar, and manage assigned patient home visits.
        </Text>
      </View>

      <View style={styles.features}>
        {HIGHLIGHTS.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} style={styles.featureCard}>
              <View style={styles.featureRow}>
                <View style={styles.iconWrap}>
                  <Icon size={20} color={colors.teal[700]} />
                </View>
                <View style={styles.featureCopy}>
                  <Text style={styles.featureTitle}>{item.title}</Text>
                  <Text style={styles.featureBody}>{item.body}</Text>
                </View>
              </View>
            </Card>
          );
        })}
      </View>

      <View style={styles.ctaGroup}>
        <Button
          title="Register as Physiotherapist"
          onPress={() => navigation.navigate("Register")}
        />
        <Button
          title="Already registered? Sign In"
          variant="outline"
          onPress={() => navigation.navigate("Login")}
        />
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: spacing.xxl
  },
  hero: {
    backgroundColor: colors.teal[700],
    borderRadius: radii.xl,
    padding: spacing.xxl,
    marginBottom: spacing.xl
  },
  heroTitle: {
    ...typography.h1,
    color: colors.white,
    marginBottom: spacing.sm
  },
  heroBody: {
    ...typography.body,
    color: colors.teal[100]
  },
  features: {
    marginBottom: spacing.lg
  },
  featureCard: {
    padding: spacing.md
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.teal[50],
    alignItems: "center",
    justifyContent: "center"
  },
  featureCopy: {
    flex: 1
  },
  featureTitle: {
    ...typography.bodyMedium,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 2
  },
  featureBody: {
    ...typography.caption,
    color: colors.textSecondary
  },
  ctaGroup: {
    gap: spacing.md
  }
});
