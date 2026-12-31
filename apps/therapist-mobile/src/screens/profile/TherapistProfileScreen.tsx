import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  Bell,
  ChevronRight,
  HelpCircle,
  LogOut,
  UserCheck,
  Wallet
} from "lucide-react-native";
import { AlertBanner } from "../../components/AlertBanner";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { ScreenShell } from "../../components/ScreenShell";
import { VerificationBanner } from "../../components/VerificationBanner";
import { useAuth } from "../../hooks/useAuth";
import type { TherapistRootStackParamList } from "../../navigation/types";
import { requestNotificationPermission } from "../../services/device.service";
import { colors, radii, spacing, typography } from "../../theme/tokens";
import {
  calculateProfileCompletion,
  formatCurrency,
  formatDateTime
} from "../../utils/formatters";

export function TherapistProfileScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<TherapistRootStackParamList>>();
  const { user, profile, logout } = useAuth();
  const [notifMsg, setNotifMsg] = useState("");

  const completion = calculateProfileCompletion(profile);

  const handleEnableNotifications = async () => {
    const ok = await requestNotificationPermission();
    setNotifMsg(
      ok
        ? "Clinician alert notifications enabled on this device."
        : "Notifications are disabled or unsupported in this runtime."
    );
  };

  const confirmLogout = () => {
    Alert.alert("Sign Out", "Sign out of PhysioCare Clinician?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: () => logout() }
    ]);
  };

  return (
    <ScreenShell>
      <Card style={styles.identityCard}>
        <Text style={styles.name}>{user?.fullName}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <Text style={styles.spec}>
          {profile?.specialization || "Add Specialization"} •{" "}
          {profile?.qualification || "Add Qualification"}
        </Text>

        <View style={styles.gridRow}>
          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>Experience</Text>
            <Text style={styles.gridValue}>
              {profile?.yearsOfExperience ?? 0} yrs
            </Text>
          </View>
          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>Base Fee</Text>
            <Text style={styles.gridValue}>
              {formatCurrency(profile?.consultationFee)}
            </Text>
          </View>
          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>Completion</Text>
            <Text style={styles.gridValue}>{completion.percent}%</Text>
          </View>
        </View>
      </Card>

      <VerificationBanner
        status={profile?.verificationStatus}
        notes={profile?.verificationNotes}
      />

      <AlertBanner type="info" message={notifMsg} />

      <Card style={styles.menuCard}>
        <MenuRow
          icon={UserCheck}
          title="Edit Credentials & Clinic Info"
          subtitle="Qualification, license #, specialization, clinic address"
          onPress={() => navigation.navigate("EditTherapistProfile")}
        />
        <MenuRow
          icon={Wallet}
          title="Earnings & Completed Visits"
          subtitle="View completed appointments & future payout status"
          onPress={() => navigation.navigate("Earnings")}
        />
        <MenuRow
          icon={Bell}
          title="Notification Permissions"
          subtitle="Enable booking alerts on this device"
          onPress={handleEnableNotifications}
        />
        <MenuRow
          icon={HelpCircle}
          title="Clinician Support & Rules"
          subtitle="Verification policy & lifecycle guide"
          onPress={() => navigation.navigate("Support")}
          last
        />
      </Card>

      {(profile?.verificationHistory || []).length > 0 ? (
        <Card>
          <Text style={styles.sectionTitle}>Verification History</Text>
          {profile?.verificationHistory?.map((entry, idx) => (
            <View key={`${entry.status}-${idx}`} style={styles.historyRow}>
              <Text style={styles.historyStatus}>
                {entry.status.replace("_", " ")}
              </Text>
              <Text style={styles.historyDate}>
                {formatDateTime(entry.changedAt)}
              </Text>
              {entry.notes ? (
                <Text style={styles.historyNote}>{entry.notes}</Text>
              ) : null}
            </View>
          ))}
        </Card>
      ) : null}

      <Button
        testID="therapist-logout-button"
        title="Sign Out"
        variant="outline"
        onPress={confirmLogout}
      />
      <View style={styles.logoutHintRow}>
        <LogOut size={14} color={colors.textMuted} />
        <Text style={styles.logoutHint}>
          Clinician JWT tokens are cleared from SecureStore on logout.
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
        <Icon size={18} color={colors.teal[700]} />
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
    backgroundColor: colors.teal[700],
    borderColor: colors.teal[700]
  },
  name: {
    ...typography.h2,
    color: colors.white
  },
  email: {
    ...typography.caption,
    color: colors.teal[100],
    marginTop: 2
  },
  spec: {
    ...typography.caption,
    color: colors.white,
    marginTop: 4
  },
  gridRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.22)"
  },
  gridItem: {
    flex: 1
  },
  gridLabel: {
    ...typography.small,
    color: colors.teal[100]
  },
  gridValue: {
    ...typography.bodyMedium,
    color: colors.white,
    fontWeight: "700"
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
    backgroundColor: colors.teal[50],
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
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm
  },
  historyRow: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate[100]
  },
  historyStatus: {
    ...typography.caption,
    fontWeight: "700",
    color: colors.textPrimary,
    textTransform: "capitalize"
  },
  historyDate: {
    ...typography.small,
    color: colors.textMuted
  },
  historyNote: {
    ...typography.small,
    color: colors.textSecondary,
    marginTop: 2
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
