import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Calendar, CheckCircle2, Clock, MapPin } from "lucide-react-native";
import { AlertBanner } from "../../components/AlertBanner";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { LoadingState } from "../../components/LoadingState";
import { ScreenShell } from "../../components/ScreenShell";
import { useAuth } from "../../hooks/useAuth";
import type { PatientRootStackParamList } from "../../navigation/types";
import { getSavedAddresses } from "../../services/location.service";
import { notifyLocalBookingUpdate } from "../../services/notifications.service";
import {
  createBooking,
  getAvailableSlots,
  listPublicTherapists,
  listTherapistServices,
  updateMyPatientProfile
} from "../../services/patientApi.service";
import { colors, radii, spacing, typography } from "../../theme/tokens";
import type {
  AvailableSlot,
  PhysioService,
  PublicTherapist,
  SavedPatientAddress
} from "../../types/api";
import {
  buildUpcomingDates,
  extractApiError,
  formatCurrency,
  getDeviceTimezone
} from "../../utils/formatters";

type Props = NativeStackScreenProps<PatientRootStackParamList, "BookingFlow">;

export function BookingFlowScreen({ navigation, route }: Props) {
  const { user, profile, setProfileState } = useAuth();
  const initialTherapist = route.params?.initialTherapist || null;
  const initialService = route.params?.initialService || null;

  const [therapists, setTherapists] = useState<PublicTherapist[]>(
    initialTherapist ? [initialTherapist] : []
  );
  const [selectedTherapistId, setSelectedTherapistId] = useState(
    route.params?.therapistId || initialTherapist?._id || ""
  );
  const [services, setServices] = useState<PhysioService[]>(
    initialService ? [initialService] : []
  );
  const [selectedServiceId, setSelectedServiceId] = useState(
    route.params?.serviceId || initialService?._id || ""
  );

  const [savedAddresses, setSavedAddresses] = useState<SavedPatientAddress[]>([]);
  const [visitAddress, setVisitAddress] = useState(profile?.address || "");
  const [visitCity, setVisitCity] = useState(profile?.city || "");
  const [visitState, setVisitState] = useState(profile?.state || "");

  const upcomingDates = useMemo(() => buildUpcomingDates(14), []);
  const [selectedDate, setSelectedDate] = useState(upcomingDates[0]?.dateStr || "");
  const [timezone] = useState(getDeviceTimezone());
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);
  const [patientNotes, setPatientNotes] = useState("");

  const [loadingInit, setLoadingInit] = useState(!initialTherapist);
  const [loadingServices, setLoadingServices] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [conflictNotice, setConflictNotice] = useState("");

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const res = await listPublicTherapists({ limit: 50 });
        if (active) {
          setTherapists(res.therapists || []);
          if (!selectedTherapistId && res.therapists?.length) {
            setSelectedTherapistId(res.therapists[0]._id);
          }
        }
        if (user?.id) {
          const list = await getSavedAddresses(user.id);
          if (active) setSavedAddresses(list);
        }
      } catch (err) {
        if (active) {
          setError(extractApiError(err, "Unable to load verified therapists."));
        }
      } finally {
        if (active) setLoadingInit(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [selectedTherapistId, user?.id]);

  useEffect(() => {
    if (!selectedTherapistId) {
      setServices([]);
      return;
    }
    let active = true;
    setLoadingServices(true);
    listTherapistServices(selectedTherapistId)
      .then((list) => {
        if (!active) return;
        setServices(list || []);
        const exists = list?.some((s) => s._id === selectedServiceId);
        if (!exists) {
          setSelectedServiceId(list?.[0]?._id || "");
        }
      })
      .catch((err) => {
        if (active) {
          setError(extractApiError(err, "Could not load therapist services."));
        }
      })
      .finally(() => {
        if (active) setLoadingServices(false);
      });
    return () => {
      active = false;
    };
  }, [selectedTherapistId, selectedServiceId]);

  const fetchSlots = useCallback(async () => {
    if (!selectedTherapistId || !selectedServiceId || !selectedDate) {
      setSlots([]);
      return;
    }
    setLoadingSlots(true);
    setError("");
    setSelectedSlot(null);
    try {
      const data = await getAvailableSlots(selectedTherapistId, {
        date: selectedDate,
        serviceId: selectedServiceId,
        timezone
      });
      setSlots(data.slots || []);
    } catch (err) {
      setSlots([]);
      setError(extractApiError(err, "Unable to load available slots."));
    } finally {
      setLoadingSlots(false);
    }
  }, [selectedDate, selectedServiceId, selectedTherapistId, timezone]);

  useEffect(() => {
    fetchSlots();
  }, [fetchSlots]);

  const selectedTherapist = therapists.find((t) => t._id === selectedTherapistId);
  const selectedService = services.find((s) => s._id === selectedServiceId);

  const handleConfirmBooking = async () => {
    setError("");
    setConflictNotice("");

    if (!selectedTherapistId || !selectedServiceId || !selectedSlot) {
      setError("Please select a therapist, service, date, and open time slot.");
      return;
    }
    if (!visitAddress.trim() || !visitCity.trim()) {
      setError("Please provide your home-visit address and city before booking.");
      return;
    }

    setSubmitting(true);
    try {
      // Keep patient profile primary visit address synced with backend safely.
      if (
        visitAddress.trim() !== (profile?.address || "") ||
        visitCity.trim() !== (profile?.city || "") ||
        visitState.trim() !== (profile?.state || "")
      ) {
        const updatedProfile = await updateMyPatientProfile({
          address: visitAddress.trim(),
          city: visitCity.trim(),
          state: visitState.trim()
        });
        setProfileState(updatedProfile);
      }

      const booking = await createBooking({
        serviceId: selectedServiceId,
        therapistId: selectedTherapistId,
        appointmentStart: selectedSlot.startTimeUtc,
        timezone,
        patientNotes: patientNotes.trim()
      });

      await notifyLocalBookingUpdate(
        "PhysioCare Booking Requested",
        `${booking.serviceSnapshot?.name} has been requested. Awaiting clinician confirmation.`
      );

      navigation.replace("BookingDetail", { bookingId: booking._id });
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      if (status === 409) {
        setConflictNotice(
          "That time slot was just reserved by another patient. Live available slots have been refreshed—please pick another slot."
        );
        setSelectedSlot(null);
        await fetchSlots();
      } else {
        setError(extractApiError(err, "Could not submit booking request."));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInit) {
    return (
      <ScreenShell>
        <LoadingState label="Preparing booking wizard..." />
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <Text style={styles.title}>Book Home-Visit Session</Text>
      <Text style={styles.subtitle}>
        Live slot inventory verified directly against therapist availability.
      </Text>

      <AlertBanner type="warning" message={conflictNotice} />
      <AlertBanner type="error" message={error} />

      <Card>
        <Text style={styles.stepTitle}>1. Select Verified Physiotherapist</Text>
        {therapists.length === 0 ? (
          <Text style={styles.muted}>No verified physiotherapists available yet.</Text>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          >
            {therapists.map((therapist) => {
              const active = therapist._id === selectedTherapistId;
              return (
                <Pressable
                  key={therapist._id}
                  onPress={() => setSelectedTherapistId(therapist._id)}
                  style={[styles.selectChip, active && styles.selectChipActive]}
                >
                  <Text
                    style={[
                      styles.selectChipTitle,
                      active && styles.selectChipTitleActive
                    ]}
                  >
                    {therapist.user?.fullName || "Clinician"}
                  </Text>
                  <Text
                    style={[
                      styles.selectChipSub,
                      active && styles.selectChipSubActive
                    ]}
                  >
                    {therapist.city || therapist.specialization || "Verified"}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </Card>

      <Card>
        <Text style={styles.stepTitle}>2. Select Active Service</Text>
        {loadingServices ? (
          <LoadingState label="Loading services..." />
        ) : services.length === 0 ? (
          <Text style={styles.muted}>
            No active services available for this physiotherapist.
          </Text>
        ) : (
          services.map((service) => {
            const active = service._id === selectedServiceId;
            return (
              <Pressable
                key={service._id}
                onPress={() => setSelectedServiceId(service._id)}
                style={[styles.serviceOption, active && styles.serviceOptionActive]}
              >
                <View style={styles.serviceOptionCopy}>
                  <Text style={styles.serviceName}>{service.name}</Text>
                  <Text style={styles.serviceMeta}>
                    {service.category} • {service.durationMinutes} min
                  </Text>
                </View>
                <Text style={styles.servicePrice}>
                  {formatCurrency(service.price, service.currency)}
                </Text>
              </Pressable>
            );
          })
        )}
      </Card>

      <Card>
        <View style={styles.stepHeaderRow}>
          <Text style={styles.stepTitle}>3. Home-Visit Address</Text>
          <Pressable onPress={() => navigation.navigate("LocationManager")}>
            <Text style={styles.linkText}>Manage Saved</Text>
          </Pressable>
        </View>

        {savedAddresses.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          >
            {savedAddresses.map((preset) => (
              <Pressable
                key={preset.id}
                onPress={() => {
                  setVisitAddress(preset.address);
                  setVisitCity(preset.city);
                  setVisitState(preset.state);
                }}
                style={styles.presetChip}
              >
                <MapPin size={13} color={colors.brand[700]} />
                <Text style={styles.presetText}>
                  {preset.label}: {preset.city}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        <Input
          label="Street Address"
          placeholder="Apartment, building, street"
          value={visitAddress}
          onChangeText={setVisitAddress}
        />
        <View style={styles.twoCol}>
          <View style={styles.halfCol}>
            <Input
              label="City"
              placeholder="City"
              value={visitCity}
              onChangeText={setVisitCity}
            />
          </View>
          <View style={styles.halfCol}>
            <Input
              label="State"
              placeholder="State"
              value={visitState}
              onChangeText={setVisitState}
            />
          </View>
        </View>
      </Card>

      <Card>
        <Text style={styles.stepTitle}>4. Choose Date & Live Time Slot</Text>
        <Text style={styles.timezoneNote}>Timezone: {timezone}</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
        >
          {upcomingDates.map((d) => {
            const active = d.dateStr === selectedDate;
            return (
              <Pressable
                key={d.dateStr}
                onPress={() => setSelectedDate(d.dateStr)}
                style={[styles.dateChip, active && styles.dateChipActive]}
              >
                <Text style={[styles.dateDay, active && styles.dateTextActive]}>
                  {d.dayShort}
                </Text>
                <Text style={[styles.dateNum, active && styles.dateTextActive]}>
                  {d.dayNum}
                </Text>
                <Text style={[styles.dateMonth, active && styles.dateTextActive]}>
                  {d.monthShort}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {loadingSlots ? (
          <LoadingState label="Checking live therapist availability..." />
        ) : slots.length === 0 ? (
          <Text style={styles.muted}>
            No open slots found for {selectedDate}. Try another upcoming day.
          </Text>
        ) : (
          <View style={styles.slotsGrid}>
            {slots.map((slot) => {
              const active = selectedSlot?.startTimeUtc === slot.startTimeUtc;
              const timeLabel = slot.startTimeLocal.slice(11, 16);
              return (
                <Pressable
                  key={slot.startTimeUtc}
                  onPress={() => setSelectedSlot(slot)}
                  style={[styles.slotPill, active && styles.slotPillActive]}
                >
                  <Clock
                    size={13}
                    color={active ? colors.white : colors.brand[700]}
                  />
                  <Text
                    style={[styles.slotText, active && styles.slotTextActive]}
                  >
                    {timeLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </Card>

      <Card>
        <Text style={styles.stepTitle}>5. Care Notes & Booking Summary</Text>
        <Input
          label="Notes for Physiotherapist (Optional)"
          placeholder="Describe symptoms, gate code, or mobility notes..."
          multiline
          value={patientNotes}
          onChangeText={setPatientNotes}
        />

        {selectedService && selectedSlot ? (
          <View style={styles.summaryBox}>
            <View style={styles.summaryRow}>
              <Calendar size={16} color={colors.brand[700]} />
              <Text style={styles.summaryText}>
                {selectedService.name} with{" "}
                {selectedTherapist?.user?.fullName || "Physiotherapist"}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Clock size={16} color={colors.brand[700]} />
              <Text style={styles.summaryText}>
                {selectedSlot.dateLocal} at{" "}
                {selectedSlot.startTimeLocal.slice(11, 16)} ({timezone})
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <CheckCircle2 size={16} color={colors.success[600]} />
              <Text style={styles.summaryText}>
                Fee: {formatCurrency(selectedService.price, selectedService.currency)} •{" "}
                <Badge label="Initial Status: Requested" bg="#FEF3C7" text="#B45309" />
              </Text>
            </View>
          </View>
        ) : null}

        <Button
          testID="confirm-booking-button"
          title="Submit Booking Request"
          loading={submitting}
          disabled={!selectedSlot || !selectedService}
          onPress={handleConfirmBooking}
        />
      </Card>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.lg
  },
  stepHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  stepTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md
  },
  linkText: {
    ...typography.caption,
    color: colors.brand[600],
    fontWeight: "600",
    marginBottom: spacing.md
  },
  muted: {
    ...typography.caption,
    color: colors.textMuted
  },
  horizontalList: {
    gap: spacing.sm,
    paddingBottom: spacing.sm
  },
  selectChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.slate[50],
    minWidth: 150
  },
  selectChipActive: {
    backgroundColor: colors.brand[600],
    borderColor: colors.brand[600]
  },
  selectChipTitle: {
    ...typography.caption,
    fontWeight: "700",
    color: colors.textPrimary
  },
  selectChipTitleActive: {
    color: colors.white
  },
  selectChipSub: {
    ...typography.small,
    color: colors.textSecondary
  },
  selectChipSubActive: {
    color: colors.brand[100]
  },
  serviceOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm
  },
  serviceOptionActive: {
    borderColor: colors.brand[600],
    backgroundColor: colors.brand[50]
  },
  serviceOptionCopy: {
    flex: 1,
    marginRight: spacing.sm
  },
  serviceName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: "600"
  },
  serviceMeta: {
    ...typography.small,
    color: colors.textSecondary
  },
  servicePrice: {
    ...typography.bodyMedium,
    color: colors.brand[700],
    fontWeight: "700"
  },
  presetChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
    borderRadius: radii.pill,
    backgroundColor: colors.brand[50],
    borderWidth: 1,
    borderColor: colors.brand[200]
  },
  presetText: {
    ...typography.small,
    color: colors.brand[700],
    fontWeight: "600"
  },
  twoCol: {
    flexDirection: "row",
    gap: spacing.sm
  },
  halfCol: {
    flex: 1
  },
  timezoneNote: {
    ...typography.small,
    color: colors.textSecondary,
    marginBottom: spacing.sm
  },
  dateChip: {
    width: 62,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.slate[50],
    alignItems: "center"
  },
  dateChipActive: {
    backgroundColor: colors.brand[600],
    borderColor: colors.brand[600]
  },
  dateDay: {
    ...typography.small,
    color: colors.textMuted
  },
  dateNum: {
    ...typography.h3,
    color: colors.textPrimary
  },
  dateMonth: {
    ...typography.small,
    color: colors.textMuted
  },
  dateTextActive: {
    color: colors.white
  },
  slotsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.sm
  },
  slotPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.brand[200],
    backgroundColor: colors.brand[50]
  },
  slotPillActive: {
    backgroundColor: colors.brand[600],
    borderColor: colors.brand[600]
  },
  slotText: {
    ...typography.caption,
    color: colors.brand[700],
    fontWeight: "700"
  },
  slotTextActive: {
    color: colors.white
  },
  summaryBox: {
    backgroundColor: colors.slate[50],
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.sm,
    marginBottom: spacing.md
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  summaryText: {
    ...typography.caption,
    color: colors.textPrimary,
    flex: 1
  }
});
