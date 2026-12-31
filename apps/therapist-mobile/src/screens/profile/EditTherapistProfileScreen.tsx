import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AlertBanner } from "../../components/AlertBanner";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { ScreenShell } from "../../components/ScreenShell";
import { useAuth } from "../../hooks/useAuth";
import { updateMyTherapistProfile } from "../../services/therapistApi.service";
import { colors, spacing, typography } from "../../theme/tokens";
import { extractApiError } from "../../utils/formatters";
import { therapistProfileSchema } from "../../utils/validators";

export function EditTherapistProfileScreen() {
  const { profile, setProfileState } = useAuth();

  const [qualification, setQualification] = useState(
    profile?.qualification || ""
  );
  const [specialization, setSpecialization] = useState(
    profile?.specialization || ""
  );
  const [yearsOfExperience, setYearsOfExperience] = useState(
    String(profile?.yearsOfExperience ?? 0)
  );
  const [licenseNumber, setLicenseNumber] = useState(
    profile?.licenseNumber || ""
  );
  const [clinicAddress, setClinicAddress] = useState(
    profile?.clinicAddress || ""
  );
  const [city, setCity] = useState(profile?.city || "");
  const [stateName, setStateName] = useState(profile?.state || "");
  const [consultationFee, setConsultationFee] = useState(
    String(profile?.consultationFee ?? 0)
  );
  const [description, setDescription] = useState(profile?.description || "");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSave = async () => {
    setError("");
    setSuccess("");

    const parsed = therapistProfileSchema.safeParse({
      qualification,
      specialization,
      yearsOfExperience,
      licenseNumber,
      clinicAddress,
      city,
      state: stateName,
      consultationFee,
      description
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Invalid clinician profile.");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateMyTherapistProfile(parsed.data);
      setProfileState(updated);
      setSuccess(
        "Clinician profile updated. Administrators review saved details before verification."
      );
    } catch (err) {
      setError(extractApiError(err, "Unable to update therapist profile."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenShell>
      <Text style={styles.title}>Clinician Credentials & Profile</Text>
      <Text style={styles.subtitle}>
        Your license number is stored securely for admin review and excluded
        from public marketplace cards.
      </Text>

      <AlertBanner type="error" message={error} />
      <AlertBanner type="success" message={success} />

      <Card>
        <Input
          label="Qualification"
          placeholder="MPT (Orthopedics), BPT"
          value={qualification}
          onChangeText={setQualification}
        />
        <Input
          label="Primary Specialization"
          placeholder="Sports Rehabilitation & Orthopedic"
          value={specialization}
          onChangeText={setSpecialization}
        />
        <View style={styles.twoCol}>
          <View style={styles.halfCol}>
            <Input
              label="Years of Experience"
              keyboardType="numeric"
              value={yearsOfExperience}
              onChangeText={setYearsOfExperience}
            />
          </View>
          <View style={styles.halfCol}>
            <Input
              label="Base Consultation Fee"
              keyboardType="numeric"
              value={consultationFee}
              onChangeText={setConsultationFee}
            />
          </View>
        </View>
        <Input
          label="Professional License / Registration Number"
          placeholder="State Physiotherapy Council ID"
          value={licenseNumber}
          onChangeText={setLicenseNumber}
        />
      </Card>

      <Card>
        <Input
          label="Clinic / Practice Base Address"
          placeholder="Street address"
          value={clinicAddress}
          onChangeText={setClinicAddress}
        />
        <View style={styles.twoCol}>
          <View style={styles.halfCol}>
            <Input label="City" value={city} onChangeText={setCity} />
          </View>
          <View style={styles.halfCol}>
            <Input label="State" value={stateName} onChangeText={setStateName} />
          </View>
        </View>
        <Input
          label="Professional Bio"
          placeholder="Share your clinical approach and areas of focus..."
          multiline
          value={description}
          onChangeText={setDescription}
        />
        <Button
          testID="save-therapist-profile-button"
          title="Save Clinician Profile"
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
  twoCol: {
    flexDirection: "row",
    gap: spacing.sm
  },
  halfCol: {
    flex: 1
  }
});
