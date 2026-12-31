import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  Activity,
  Bell,
  ChevronRight,
  HelpCircle,
  LogOut,
  MapPin,
  UserCheck
} from "lucide-react-native";
import { AlertBanner } from "../../components/AlertBanner";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { ScreenShell } from "../../components/ScreenShell";
import { useAuth } from "../../hooks/useAuth";
import type { PatientRootStackParamList } from "../../navigation/types";
import { requestNotificationPermission } from "../../services/notifications.service";
import { colors, radii, spacing, typography } from "../../theme/tokens";
import { formatDateOnly } from "../../utils/formatters";

export function ProfileScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<PatientRootStackParamList>>();
  const { user, profile, logout } = useAuth();
  const [notifStatus, setNotifStatus] = useState("");

  const handleEnableNotifications = async () => {
    const granted = await requestNotificationPermission();
    setNotifStatus(
      granted
        ? "Appointment reminder notifications enabled on this device."
        : "Notification permission is disabled or unavailable on this runtime."
    );
  };

  const confirmLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out of PhysioCare?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: () => logout() }
    ]);
  };

  return (
    <ScreenShell>
      <Card style={styles.identityCard}>
        <Text style={styles.name}>{user?.fullName}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <Text style={styles.phone}>{user?.phone}</Text>

        <View style={styles.summaryGrid}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>City</Text>
            <Text style={styles.summaryValue}>{profile?.city || "Not set"}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Date of Birth</Text>
            <Text style={styles.summaryValue}>
              {profile?.dateOfBirth ? formatDateOnly(profile.dateOfBirth) : "Not set"}
            </Text>
          </View>
        </View>
      </Card>

      <AlertBanner type="info" message={notifStatus} />

      <Card style={styles.menuCard}>
        <MenuRow
          icon={UserCheck}
          title="Personal & Emergency Details"
          subtitle="Update profile, gender, date of birth, and care notes"
          onPress={() => navigation.navigate("EditProfile")}
        />
        <MenuRow
          icon={MapPin}
          title="Visit Location & Saved Addresses"
          subtitle={
            profile?.address
              ? `${profile.address}, ${profile.city || ""}`
              : "Manage Home, Work & current location"
          }
          onPress={() => navigation.navigate("LocationManager")}
        />
        <MenuRow
          icon={Activity}
          title="Medical & Recovery Hub"
          subtitle="Private medical history, session log & recovery roadmap"
          onPress={() => navigation.navigate("MedicalRecovery")}
        />
        <MenuRow
          icon={Bell}
          title="Device Notification Permissions"
          subtitle="Enable local appointment notifications"
          onPress={handleEnableNotifications}
        />
        <MenuRow
          icon={HelpCircle}
          title="Support & Privacy Info"
          subtitle="FAQs, cancellation policy & data protection"
          onPress={() => navigation.navigate("Support")}
          last
        />
      </Card>

      <Button
        testID="logout-button"
        title="Sign Out"
        variant="outline"
        onPress={confirmLogout}
        style={styles.logoutBtn}
      />
      <View style={styles.logoutHintRow}>
        <LogOut size={14} color={colors.textMuted} />
        <Text style={styles.logoutHint}>
          Your JWT token is cleared securely from this device on sign out.
        </Text>
      </View>
    </ScreenShell>
  );
}

function MenuRow({
  icon: Icon,
  title,
  subtitle,
  onPress,
  last = false
}: {
  icon: typeof UserCheck;
  title: string;
  subtitle: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.menuRow, !last && styles.menuBorder]}
    >
      <View style={styles.menuIcon}>
        <Icon size={18} color={colors.brand[600]} />
      </View>
      <View style={styles.menuCopy}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuSub}>{subtitle}</Text>
      </View>
      <ChevronRight size={18} color={colors.slate[400]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  identityCard: {
    backgroundColor: colors.brand[600],
    borderColor: colors.brand[600]
  },
  name: {
    ...typography.h2,
    color: colors.white
  },
  email: {
    ...typography.caption,
    color: colors.brand[100],
    marginTop: 2
  },
  phone: {
    ...typography.caption,
    color: colors.brand[100]
  },
  summaryGrid: {
    flexDirection: "row",
    gap: spacing.md,
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.22)"
  },
  summaryItem: {
    flex: 1
  },
  summaryLabel: {
    ...typography.small,
    color: colors.brand[100]
  },
  summaryValue: {
    ...typography.bodyMedium,
    color: colors.white,
    fontWeight: "600"
  },
  menuCard: {
    paddingVertical: spacing.xs
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md
  },
  menuBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.slate[100]
  },
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    backgroundColor: colors.brand[50],
    alignItems: "center",
    justifyContent: "center"
  },
  menuCopy: {
    flex: 1
  },
  menuTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: "600"
  },
  menuSub: {
    ...typography.small,
    color: colors.textSecondary
  },
  logoutBtn: {
    marginTop: spacing.sm
  },
  logoutHintRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    marginTop: spacing.sm
  },
  logoutHint: {
    ...typography.small,
    color: colors.textMuted
  }
});
