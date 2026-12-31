import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Award, Calendar, Clock, MapPin, ShieldCheck } from "lucide-react-native";
import { AlertBanner } from "../../components/AlertBanner";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { LoadingState } from "../../components/LoadingState";
import { ScreenShell } from "../../components/ScreenShell";
import type { PatientRootStackParamList } from "../../navigation/types";
import {
  getAvailableSlots,
  getPublicTherapistAvailability,
  getPublicTherapistById,
  listTherapistServices
} from "../../services/patientApi.service";
import { colors, spacing, typography } from "../../theme/tokens";
import type {
  AvailabilityRule,
  AvailableSlot,
  PhysioService,
  PublicTherapist
} from "../../types/api";
import {
  extractApiError,
  formatCurrency,
  getDayLabel,
  getDeviceTimezone,
  getTodayDateInput
} from "../../utils/formatters";

type Props = NativeStackScreenProps<PatientRootStackParamList, "TherapistDetail">;

export function TherapistDetailScreen({ navigation, route }: Props) {
  const { therapistId } = route.params;
  const [therapist, setTherapist] = useState<PublicTherapist | null>(null);
  const [services, setServices] = useState<PhysioService[]>([]);
  const [availability, setAvailability] = useState<AvailabilityRule[]>([]);
  const [todaySlots, setTodaySlots] = useState<AvailableSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDetail = useCallback(async () => {
    setError("");
    try {
      const [profileRes, servicesRes, availRes] = await Promise.all([
        getPublicTherapistById(therapistId),
        listTherapistServices(therapistId),
        getPublicTherapistAvailability(therapistId)
      ]);
      setTherapist(profileRes);
      setServices(servicesRes || []);
      setAvailability(availRes || []);

      if (servicesRes?.length > 0) {
        try {
          const slotsRes = await getAvailableSlots(therapistId, {
            date: getTodayDateInput(),
            serviceId: servicesRes[0]._id,
            timezone: getDeviceTimezone()
          });
          setTodaySlots(slotsRes.slots || []);
        } catch {
          setTodaySlots([]);
        }
      }
    } catch (err) {
      setError(extractApiError(err, "Unable to load therapist details."));
    } finally {
      setLoading(false);
    }
  }, [therapistId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  if (loading) {
    return (
      <ScreenShell>
        <LoadingState label="Loading verified clinician profile..." />
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <AlertBanner type="error" message={error} />

      {therapist ? (
        <>
          <Card>
            <View style={styles.headerRow}>
              <View style={styles.flexCol}>
                <Text style={styles.name}>
                  {therapist.user?.fullName || "Verified Physiotherapist"}
                </Text>
                <Text style={styles.spec}>
                  {therapist.specialization || "Physiotherapy Specialist"}
                </Text>
              </View>
              <Badge label="Verified" bg="#D1FAE5" text="#047857" />
            </View>

            <View style={styles.metaList}>
              {therapist.qualification ? (
                <View style={styles.metaRow}>
                  <Award size={16} color={colors.brand[600]} />
                  <Text style={styles.metaText}>{therapist.qualification}</Text>
                </View>
              ) : null}
              <View style={styles.metaRow}>
                <ShieldCheck size={16} color={colors.teal[600]} />
                <Text style={styles.metaText}>
                  {therapist.yearsOfExperience ?? 0} years experience • Base
                  consultation {formatCurrency(therapist.consultationFee)}
                </Text>
              </View>
              {therapist.city ? (
                <View style={styles.metaRow}>
                  <MapPin size={16} color={colors.slate[500]} />
                  <Text style={styles.metaText}>
                    {[therapist.clinicAddress, therapist.city, therapist.state]
                      .filter(Boolean)
                      .join(", ")}
                  </Text>
                </View>
              ) : null}
            </View>

            {therapist.description ? (
              <Text style={styles.bio}>{therapist.description}</Text>
            ) : null}
          </Card>

          <Text style={styles.sectionTitle}>Weekly Schedule</Text>
          <Card>
            {availability.length === 0 ? (
              <Text style={styles.mutedText}>
                No recurring schedule rules published yet.
              </Text>
            ) : (
              availability.map((rule) => (
                <View key={rule._id} style={styles.ruleRow}>
                  <Calendar size={15} color={colors.brand[600]} />
                  <Text style={styles.ruleDay}>{getDayLabel(rule.dayOfWeek)}</Text>
                  <Text style={styles.ruleHours}>
                    {rule.startTime} – {rule.endTime} ({rule.timezone})
                  </Text>
                </View>
              ))
            )}
            {todaySlots.length > 0 ? (
              <View style={styles.slotPreviewBox}>
                <Text style={styles.slotPreviewTitle}>
                  Open slots today ({getTodayDateInput()}):
                </Text>
                <Text style={styles.slotPreviewTimes}>
                  {todaySlots
                    .slice(0, 4)
                    .map((s) => s.startTimeLocal.slice(11, 16))
                    .join("  •  ")}
                  {todaySlots.length > 4
                    ? `  +${todaySlots.length - 4} more`
                    : ""}
                </Text>
              </View>
            ) : null}
          </Card>

          <Text style={styles.sectionTitle}>Available Physiotherapy Services</Text>
          {services.length === 0 ? (
            <Card>
              <Text style={styles.mutedText}>
                This physiotherapist has not published active services yet.
              </Text>
            </Card>
          ) : (
            services.map((service) => (
              <Card key={service._id}>
                <View style={styles.serviceTop}>
                  <Badge label={service.category} />
                  <Text style={styles.servicePrice}>
                    {formatCurrency(service.price, service.currency)}
                  </Text>
                </View>
                <Text style={styles.serviceTitle}>{service.name}</Text>
                {service.description ? (
                  <Text style={styles.serviceDesc}>{service.description}</Text>
                ) : null}
                <View style={styles.durationRow}>
                  <Clock size={14} color={colors.slate[500]} />
                  <Text style={styles.durationText}>
                    {service.durationMinutes} minutes home session
                  </Text>
                </View>
                <Button
                  title="Select & Book Appointment"
                  onPress={() =>
                    navigation.navigate("BookingFlow", {
                      therapistId: therapist._id,
                      serviceId: service._id,
                      initialTherapist: therapist,
                      initialService: service
                    })
                  }
                />
              </Card>
            ))
          )}
        </>
      ) : null}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.sm,
    marginBottom: spacing.md
  },
  flexCol: {
    flex: 1
  },
  name: {
    ...typography.h2,
    color: colors.textPrimary
  },
  spec: {
    ...typography.bodyMedium,
    color: colors.brand[700],
    marginTop: 2
  },
  metaList: {
    gap: spacing.sm,
    marginBottom: spacing.md
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  metaText: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1
  },
  bio: {
    ...typography.body,
    color: colors.slate[700],
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.slate[100]
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginTop: spacing.sm,
    marginBottom: spacing.sm
  },
  mutedText: {
    ...typography.caption,
    color: colors.textSecondary
  },
  ruleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xs + 2
  },
  ruleDay: {
    ...typography.caption,
    fontWeight: "700",
    color: colors.textPrimary,
    width: 86
  },
  ruleHours: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1
  },
  slotPreviewBox: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.slate[100]
  },
  slotPreviewTitle: {
    ...typography.small,
    color: colors.teal[700],
    fontWeight: "700",
    marginBottom: 4
  },
  slotPreviewTimes: {
    ...typography.caption,
    color: colors.textPrimary
  },
  serviceTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm
  },
  servicePrice: {
    ...typography.h3,
    color: colors.brand[700],
    fontWeight: "700"
  },
  serviceTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs
  },
  serviceDesc: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.sm
  },
  durationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: spacing.md
  },
  durationText: {
    ...typography.small,
    color: colors.textSecondary
  }
});
