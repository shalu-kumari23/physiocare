import React, { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  Briefcase,
  CheckCircle2,
  Home,
  LocateFixed,
  MapPin,
  Trash2
} from "lucide-react-native";
import { AlertBanner } from "../../components/AlertBanner";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { ScreenShell } from "../../components/ScreenShell";
import { ADDRESS_LABELS } from "../../constants/domain";
import { useAuth } from "../../hooks/useAuth";
import {
  getSavedAddresses,
  requestCurrentAddressOnce,
  saveAddressesList
} from "../../services/location.service";
import {
  listPublicTherapists,
  updateMyPatientProfile
} from "../../services/patientApi.service";
import { colors, radii, spacing, typography } from "../../theme/tokens";
import type { SavedPatientAddress } from "../../types/api";
import { extractApiError } from "../../utils/formatters";
import { addressPresetSchema } from "../../utils/validators";

export function LocationManagerScreen() {
  const { user, profile, setProfileState } = useAuth();
  const [label, setLabel] = useState<"Home" | "Work" | "Other">("Home");
  const [address, setAddress] = useState(profile?.address || "");
  const [city, setCity] = useState(profile?.city || "");
  const [stateName, setStateName] = useState(profile?.state || "");
  const [savedAddresses, setSavedAddresses] = useState<SavedPatientAddress[]>([]);
  const [availableTherapistCount, setAvailableTherapistCount] = useState<number | null>(
    null
  );
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadAddresses = useCallback(async () => {
    if (!user?.id) return;
    const list = await getSavedAddresses(user.id);
    setSavedAddresses(list);
  }, [user?.id]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  useEffect(() => {
    let active = true;
    const checkCityCoverage = async () => {
      const targetCity = (city || profile?.city || "").trim();
      if (!targetCity) {
        setAvailableTherapistCount(null);
        return;
      }
      try {
        const res = await listPublicTherapists({ city: targetCity, limit: 1 });
        if (active) {
          setAvailableTherapistCount(res.pagination?.total ?? 0);
        }
      } catch {
        if (active) setAvailableTherapistCount(null);
      }
    };
    checkCityCoverage();
    return () => {
      active = false;
    };
  }, [city, profile?.city]);

  const handleUseCurrentLocation = async () => {
    setError("");
    setSuccess("");
    setLocating(true);
    try {
      const result = await requestCurrentAddressOnce();
      if (!result.granted) {
        setError(result.message || "Location permission denied.");
        return;
      }
      if (result.address) setAddress(result.address);
      if (result.city) setCity(result.city);
      if (result.state) setStateName(result.state);
      setSuccess(
        "Current location filled once with your consent. Review and save to update your home-visit address."
      );
    } finally {
      setLocating(false);
    }
  };

  const handleSaveAddress = async () => {
    setError("");
    setSuccess("");
    const parsed = addressPresetSchema.safeParse({
      label,
      address,
      city,
      state: stateName
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Please enter a valid address.");
      return;
    }

    setSaving(true);
    try {
      const updatedProfile = await updateMyPatientProfile({
        address: parsed.data.address,
        city: parsed.data.city,
        state: parsed.data.state
      });
      setProfileState(updatedProfile);

      if (user?.id) {
        const entry: SavedPatientAddress = {
          id: `${Date.now()}`,
          label: parsed.data.label,
          address: parsed.data.address,
          city: parsed.data.city,
          state: parsed.data.state,
          isDefault: true
        };
        const nextList = [
          entry,
          ...savedAddresses
            .map((a) => ({ ...a, isDefault: false }))
            .filter(
              (a) =>
                !(
                  a.label === entry.label &&
                  a.address.toLowerCase() === entry.address.toLowerCase()
                )
            )
        ].slice(0, 6);
        await saveAddressesList(user.id, nextList);
        setSavedAddresses(nextList);
      }

      setSuccess("Active home-visit address updated successfully.");
    } catch (err) {
      setError(extractApiError(err, "Could not save address."));
    } finally {
      setSaving(false);
    }
  };

  const handleSelectSaved = async (item: SavedPatientAddress) => {
    setAddress(item.address);
    setCity(item.city);
    setStateName(item.state);
    setLabel(item.label);
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const updated = await updateMyPatientProfile({
        address: item.address,
        city: item.city,
        state: item.state
      });
      setProfileState(updated);
      if (user?.id) {
        const next = savedAddresses.map((a) => ({
          ...a,
          isDefault: a.id === item.id
        }));
        await saveAddressesList(user.id, next);
        setSavedAddresses(next);
      }
      setSuccess(`${item.label} address set as your active visit location.`);
    } catch (err) {
      setError(extractApiError(err, "Could not switch address."));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSaved = async (id: string) => {
    if (!user?.id) return;
    const next = savedAddresses.filter((a) => a.id !== id);
    await saveAddressesList(user.id, next);
    setSavedAddresses(next);
  };

  return (
    <ScreenShell>
      <Text style={styles.title}>Visit Location & Saved Addresses</Text>
      <Text style={styles.subtitle}>
        Physiotherapists use your confirmed address when traveling for home visits.
      </Text>

      <AlertBanner type="error" message={error} />
      <AlertBanner type="success" message={success} />

      {availableTherapistCount !== null ? (
        <Card style={styles.coverageCard}>
          <View style={styles.coverageRow}>
            <MapPin size={18} color={colors.brand[700]} />
            <Text style={styles.coverageText}>
              {availableTherapistCount > 0
                ? `${availableTherapistCount} verified physiotherapist(s) currently listed in ${city || profile?.city}.`
                : `No verified physiotherapists listed in ${city || profile?.city} yet — you can still browse all verified clinicians.`}
            </Text>
          </View>
        </Card>
      ) : null}

      <Card>
        <Button
          title="Use Current Location (One-Time)"
          variant="secondary"
          loading={locating}
          onPress={handleUseCurrentLocation}
          style={styles.locateBtn}
        />

        <Text style={styles.labelTitle}>Address Label</Text>
        <View style={styles.labelRow}>
          {ADDRESS_LABELS.map((item) => {
            const active = label === item;
            return (
              <Pressable
                key={item}
                onPress={() => setLabel(item)}
                style={[styles.labelChip, active && styles.labelChipActive]}
              >
                {item === "Home" ? (
                  <Home size={14} color={active ? colors.white : colors.slate[600]} />
                ) : item === "Work" ? (
                  <Briefcase
                    size={14}
                    color={active ? colors.white : colors.slate[600]}
                  />
                ) : (
                  <LocateFixed
                    size={14}
                    color={active ? colors.white : colors.slate[600]}
                  />
                )}
                <Text style={[styles.labelChipText, active && styles.labelChipTextActive]}>
                  {item}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Input
          label="Street / Flat / Building"
          placeholder="123 Park Avenue, Apt 4B"
          value={address}
          onChangeText={setAddress}
        />

        <Input
          label="City"
          placeholder="Bengaluru"
          value={city}
          onChangeText={setCity}
        />

        <Input
          label="State"
          placeholder="Karnataka"
          value={stateName}
          onChangeText={setStateName}
        />

        <Button
          title="Save & Set Active Address"
          loading={saving}
          onPress={handleSaveAddress}
        />
      </Card>

      <Text style={styles.sectionTitle}>Saved Addresses on Device</Text>
      {savedAddresses.length === 0 ? (
        <Card>
          <Text style={styles.emptySaved}>
            Save your Home, Work, or caregiver addresses above for quick selection
            during booking.
          </Text>
        </Card>
      ) : (
        savedAddresses.map((item) => (
          <Card key={item.id}>
            <View style={styles.savedRow}>
              <View style={styles.savedInfo}>
                <View style={styles.savedHeader}>
                  <Badge label={item.label} />
                  {item.isDefault ? (
                    <View style={styles.defaultTag}>
                      <CheckCircle2 size={14} color={colors.success[600]} />
                      <Text style={styles.defaultText}>Active</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.savedAddress}>{item.address}</Text>
                <Text style={styles.savedCity}>
                  {item.city}, {item.state}
                </Text>
              </View>

              <Pressable
                accessibilityLabel={`Delete ${item.label} address`}
                onPress={() => handleDeleteSaved(item.id)}
                style={styles.deleteBtn}
              >
                <Trash2 size={18} color={colors.danger[600]} />
              </Pressable>
            </View>
            {!item.isDefault ? (
              <Button
                title="Use This Address"
                variant="outline"
                onPress={() => handleSelectSaved(item)}
                style={styles.useBtn}
              />
            ) : null}
          </Card>
        ))
      )}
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
  coverageCard: {
    backgroundColor: colors.brand[50],
    borderColor: colors.brand[200]
  },
  coverageRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  coverageText: {
    ...typography.caption,
    color: colors.brand[700],
    flex: 1
  },
  locateBtn: {
    marginBottom: spacing.lg
  },
  labelTitle: {
    ...typography.caption,
    color: colors.slate[700],
    fontWeight: "600",
    marginBottom: spacing.sm
  },
  labelRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.md
  },
  labelChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.slate[300],
    backgroundColor: colors.white
  },
  labelChipActive: {
    backgroundColor: colors.brand[600],
    borderColor: colors.brand[600]
  },
  labelChipText: {
    ...typography.caption,
    color: colors.slate[700]
  },
  labelChipTextActive: {
    color: colors.white,
    fontWeight: "600"
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.sm
  },
  emptySaved: {
    ...typography.caption,
    color: colors.textSecondary
  },
  savedRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md
  },
  savedInfo: {
    flex: 1
  },
  savedHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.xs
  },
  defaultTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4
  },
  defaultText: {
    ...typography.small,
    color: colors.success[700],
    fontWeight: "600"
  },
  savedAddress: {
    ...typography.bodyMedium,
    color: colors.textPrimary
  },
  savedCity: {
    ...typography.caption,
    color: colors.textSecondary
  },
  deleteBtn: {
    padding: spacing.sm
  },
  useBtn: {
    marginTop: spacing.md
  }
});
