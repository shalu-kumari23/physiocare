import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AlertBanner } from "../../components/AlertBanner";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { ScreenShell } from "../../components/ScreenShell";
import { GENDER_OPTIONS } from "../../constants/domain";
import { useAuth } from "../../hooks/useAuth";
import { updateMyPatientProfile } from "../../services/patientApi.service";
import { colors, radii, spacing, typography } from "../../theme/tokens";
import type { GenderOption } from "../../types/api";
import { extractApiError, formatDateOnly } from "../../utils/formatters";
import { patientProfileSchema } from "../../utils/validators";

export function EditProfileScreen() {
  const { profile, setProfileState } = useAuth();
  const [dateOfBirth, setDateOfBirth] = useState(
    formatDateOnly(profile?.dateOfBirth)
  );
  const [gender, setGender] = useState<GenderOption | "">(profile?.gender || "");
  const [address, setAddress] = useState(profile?.address || "");
  const [city, setCity] = useState(profile?.city || "");
  const [stateName, setStateName] = useState(profile?.state || "");
  const [ecName, setEcName] = useState(profile?.emergencyContact?.name || "");
  const [ecRelationship, setEcRelationship] = useState(
    profile?.emergencyContact?.relationship || ""
  );
  const [ecPhone, setEcPhone] = useState(profile?.emergencyContact?.phone || "");
  const [medicalHistory, setMedicalHistory] = useState(
    profile?.medicalHistory || ""
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSave = async () => {
    setError("");
    setSuccess("");

    const parsed = patientProfileSchema.safeParse({
      dateOfBirth,
      gender,
      address,
      city,
      state: stateName,
      emergencyContact: {
        name: ecName,
        relationship: ecRelationship,
        phone: ecPhone
      },
      medicalHistory
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Please check your profile inputs.");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateMyPatientProfile({
        dateOfBirth: parsed.data.dateOfBirth || null,
        gender: parsed.data.gender || undefined,
        address: parsed.data.address,
        city: parsed.data.city,
        state: parsed.data.state,
        emergencyContact: parsed.data.emergencyContact,
        medicalHistory: parsed.data.medicalHistory
      });
      setProfileState(updated);
      setSuccess("Your patient profile has been updated securely.");
    } catch (err) {
      setError(extractApiError(err, "Unable to save profile updates."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenShell>
      <Text style={styles.title}>Edit Patient Profile</Text>
      <Text style={styles.subtitle}>
        Your private care notes and emergency details are accessible only to you.
      </Text>

      <AlertBanner type="error" message={error} />
      <AlertBanner type="success" message={success} />

      <Card>
        <Input
          label="Date of Birth (YYYY-MM-DD)"
          placeholder="1992-08-15"
          value={dateOfBirth}
          onChangeText={setDateOfBirth}
        />

        <Text style={styles.fieldLabel}>Gender (Optional)</Text>
        <View style={styles.genderRow}>
          {GENDER_OPTIONS.map((opt) => {
            const active = gender === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => setGender(active ? "" : opt.value)}
                style={[styles.genderChip, active && styles.genderChipActive]}
              >
                <Text
                  style={[
                    styles.genderText,
                    active && styles.genderTextActive
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Input
          label="Home Address"
          placeholder="Street and apartment number"
          value={address}
          onChangeText={setAddress}
        />
        <Input label="City" placeholder="City" value={city} onChangeText={setCity} />
        <Input
          label="State"
          placeholder="State"
          value={stateName}
          onChangeText={setStateName}
        />
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Emergency Contact (Optional)</Text>
        <Input
          label="Contact Name"
          placeholder="Name"
          value={ecName}
          onChangeText={setEcName}
        />
        <Input
          label="Relationship"
          placeholder="Spouse, Parent, Sibling..."
          value={ecRelationship}
          onChangeText={setEcRelationship}
        />
        <Input
          label="Contact Phone"
          placeholder="+91 9876543210"
          keyboardType="phone-pad"
          value={ecPhone}
          onChangeText={setEcPhone}
        />
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Private Medical & Care Notes</Text>
        <Input
          label="Medical History / Mobility Notes"
          placeholder="Add surgery dates, mobility notes, or allergies..."
          multiline
          value={medicalHistory}
          onChangeText={setMedicalHistory}
        />
        <Button
          testID="save-patient-profile-button"
          title="Save Profile"
          loading={saving}
          onPress={handleSave}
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
  fieldLabel: {
    ...typography.caption,
    color: colors.slate[700],
    fontWeight: "600",
    marginBottom: spacing.sm
  },
  genderRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.md
  },
  genderChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white
  },
  genderChipActive: {
    backgroundColor: colors.brand[600],
    borderColor: colors.brand[600]
  },
  genderText: {
    ...typography.small,
    color: colors.slate[700]
  },
  genderTextActive: {
    color: colors.white,
    fontWeight: "600"
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md
  }
});
