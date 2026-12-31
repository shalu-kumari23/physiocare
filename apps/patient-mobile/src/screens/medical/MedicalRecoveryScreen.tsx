import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  Activity,
  ClipboardList,
  Dumbbell,
  FileHeart,
  Lock
} from "lucide-react-native";
import { AlertBanner } from "../../components/AlertBanner";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { LoadingState } from "../../components/LoadingState";
import { ScreenShell } from "../../components/ScreenShell";
import { useAuth } from "../../hooks/useAuth";
import type { PatientRootStackParamList } from "../../navigation/types";
import { listMyBookings } from "../../services/patientApi.service";
import { colors, spacing, typography } from "../../theme/tokens";
import type { Booking } from "../../types/api";
import { extractApiError, formatDateTime } from "../../utils/formatters";

export function MedicalRecoveryScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<PatientRootStackParamList>>();
  const { profile } = useAuth();
  const [completedSessions, setCompletedSessions] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSessions = useCallback(async () => {
    setError("");
    try {
      const data = await listMyBookings({ status: "completed", limit: 20 });
      setCompletedSessions(data.bookings || []);
    } catch (err) {
      setError(extractApiError(err, "Unable to load session history."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  return (
    <ScreenShell>
      <View style={styles.privacyBanner}>
        <Lock size={16} color={colors.brand[700]} />
        <Text style={styles.privacyText}>
          Medical history below is visible exclusively to your signed-in patient
          account.
        </Text>
      </View>

      <AlertBanner type="error" message={error} />

      <Card>
        <View style={styles.cardHeader}>
          <FileHeart size={20} color={colors.brand[600]} />
          <Text style={styles.cardTitle}>Patient Medical History Overview</Text>
        </View>
        <Text style={styles.bodyText}>
          {profile?.medicalHistory?.trim()
            ? profile.medicalHistory
            : "No personal medical or mobility notes saved yet."}
        </Text>
        <Button
          title="Update Care Notes"
          variant="secondary"
          onPress={() => navigation.navigate("EditProfile")}
          style={styles.actionBtn}
        />
      </Card>

      <Card>
        <View style={styles.cardHeader}>
          <ClipboardList size={20} color={colors.teal[600]} />
          <Text style={styles.cardTitle}>Completed Session History</Text>
        </View>
        {loading ? (
          <LoadingState label="Loading completed visits..." />
        ) : completedSessions.length === 0 ? (
          <Text style={styles.muted}>
            No completed physiotherapy sessions recorded yet.
          </Text>
        ) : (
          completedSessions.map((session) => (
            <View key={session._id} style={styles.sessionRow}>
              <Text style={styles.sessionTitle}>
                {session.serviceSnapshot?.name}
              </Text>
              <Text style={styles.sessionMeta}>
                {formatDateTime(session.completedAt || session.appointmentStart, session.timezone)}{" "}
                • {session.therapist?.user?.fullName || "Clinician"}
              </Text>
            </View>
          ))
        )}
      </Card>

      <Card>
        <View style={styles.futureHeader}>
          <View style={styles.cardHeader}>
            <ClipboardList size={20} color={colors.slate[600]} />
            <Text style={styles.cardTitle}>Treatment History</Text>
          </View>
          <Badge label="Future Clinical API" bg="#E0F2FE" text="#0369A1" />
        </View>
        <Text style={styles.muted}>
          Structured physiotherapist clinical treatment notes are not yet enabled
          on the backend (`/api/v1/patients/me/clinical-records`). Your completed
          appointments above show visit history.
        </Text>
      </Card>

      <Card>
        <View style={styles.futureHeader}>
          <View style={styles.cardHeader}>
            <Dumbbell size={20} color={colors.slate[600]} />
            <Text style={styles.cardTitle}>Home Exercise Plan</Text>
          </View>
          <Badge label="Coming Soon" bg="#FEF3C7" text="#B45309" />
        </View>
        <Text style={styles.muted}>
          Personalized physiotherapist-prescribed exercise routines will appear
          here once clinical exercise endpoints are added in a future release.
        </Text>
      </Card>

      <Card>
        <View style={styles.futureHeader}>
          <View style={styles.cardHeader}>
            <Activity size={20} color={colors.slate[600]} />
            <Text style={styles.cardTitle}>Recovery Progress</Text>
          </View>
          <Badge label="Coming Soon" bg="#FEF3C7" text="#B45309" />
        </View>
        <Text style={styles.muted}>
          Mobility scores and recovery milestones require clinician assessment
          APIs and are reserved for future clinical phases.
        </Text>
      </Card>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  privacyBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.brand[50],
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.brand[200],
    padding: spacing.md,
    marginBottom: spacing.md
  },
  privacyText: {
    ...typography.small,
    color: colors.brand[700],
    flex: 1
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.sm
  },
  futureHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.sm
  },
  cardTitle: {
    ...typography.h3,
    color: colors.textPrimary
  },
  bodyText: {
    ...typography.body,
    color: colors.slate[700],
    marginBottom: spacing.md
  },
  actionBtn: {
    marginTop: spacing.xs
  },
  muted: {
    ...typography.caption,
    color: colors.textSecondary
  },
  sessionRow: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate[100]
  },
  sessionTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: "600"
  },
  sessionMeta: {
    ...typography.small,
    color: colors.textSecondary
  }
});
