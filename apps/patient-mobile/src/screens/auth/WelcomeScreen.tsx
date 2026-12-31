import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { CalendarCheck2, Home, ShieldCheck } from "lucide-react-native";
import { BrandHeader } from "../../components/BrandHeader";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { ScreenShell } from "../../components/ScreenShell";
import type { AuthStackParamList } from "../../navigation/types";
import { colors, radii, spacing, typography } from "../../theme/tokens";

type Props = NativeStackScreenProps<AuthStackParamList, "Welcome">;

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: "Verified Physiotherapists",
    body: "Every clinician is reviewed and approved by PhysioCare administrators before offering services."
  },
  {
    icon: CalendarCheck2,
    title: "Live Slot Booking",
    body: "View real availability windows and book appointments with conflict-safe scheduling."
  },
  {
    icon: Home,
    title: "Care At Your Doorstep",
    body: "Manage your home-visit address, track appointment status updates, and view care notes privately."
  }
];

export function WelcomeScreen({ navigation }: Props) {
  return (
    <ScreenShell>
      <View style={styles.header}>
        <BrandHeader subtitle="Trusted Home Physiotherapy" />
      </View>

      <View style={styles.hero}>
        <Text style={styles.heroTitle}>
          Expert physiotherapy, delivered to your home.
        </Text>
        <Text style={styles.heroBody}>
          Discover verified physiotherapists near you, inspect transparent
          service pricing, and reserve live time slots in minutes.
        </Text>
      </View>

      <View style={styles.features}>
        {HIGHLIGHTS.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} style={styles.featureCard}>
              <View style={styles.featureRow}>
                <View style={styles.iconWrap}>
                  <Icon size={20} color={colors.brand[600]} />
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
          title="Get Started as Patient"
          onPress={() => navigation.navigate("Register")}
        />
        <Button
          title="Already have an account? Sign In"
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
    backgroundColor: colors.brand[600],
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
    color: colors.brand[100]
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
    backgroundColor: colors.brand[50],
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
