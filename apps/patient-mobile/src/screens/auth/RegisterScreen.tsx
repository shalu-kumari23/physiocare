import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AlertBanner } from "../../components/AlertBanner";
import { BrandHeader } from "../../components/BrandHeader";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { ScreenShell } from "../../components/ScreenShell";
import { useAuth } from "../../hooks/useAuth";
import type { AuthStackParamList } from "../../navigation/types";
import { colors, spacing, typography } from "../../theme/tokens";
import { extractApiError } from "../../utils/formatters";
import { patientRegisterSchema } from "../../utils/validators";

type Props = NativeStackScreenProps<AuthStackParamList, "Register">;

export function RegisterScreen({ navigation }: Props) {
  const { register } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setError("");
    setFieldErrors({});

    const parsed = patientRegisterSchema.safeParse({
      fullName,
      email,
      phone,
      password,
      confirmPassword
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "");
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        password: parsed.data.password
      });
    } catch (err) {
      setError(extractApiError(err, "Registration failed. Please review your details."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenShell>
      <View style={styles.brandWrap}>
        <BrandHeader subtitle="Patient Registration" />
      </View>

      <Text style={styles.title}>Create patient account</Text>
      <Text style={styles.subtitle}>
        Book home physiotherapy visits with verified clinicians.
      </Text>

      <AlertBanner type="error" message={error} />

      <Card>
        <Input
          label="Full Name"
          placeholder="Your full name"
          value={fullName}
          onChangeText={setFullName}
          error={fieldErrors.fullName}
        />

        <Input
          label="Email Address"
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={setEmail}
          error={fieldErrors.email}
        />

        <Input
          label="Phone Number"
          placeholder="+91 9876543210"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
          error={fieldErrors.phone}
        />

        <Input
          label="Password"
          placeholder="At least 8 chars with letter & number"
          isPassword
          value={password}
          onChangeText={setPassword}
          error={fieldErrors.password}
        />

        <Input
          label="Confirm Password"
          placeholder="Re-enter your password"
          isPassword
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          error={fieldErrors.confirmPassword}
        />

        <Button
          testID="register-submit-button"
          title="Create Account"
          onPress={handleSubmit}
          loading={submitting}
        />
      </Card>

      <View style={styles.footerRow}>
        <Text style={styles.footerText}>Already registered?</Text>
        <Pressable onPress={() => navigation.navigate("Login")}>
          <Text style={styles.footerLink}>Sign In</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  brandWrap: {
    marginBottom: spacing.xl
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    marginBottom: spacing.xs
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.lg
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.xs + 2,
    marginTop: spacing.md
  },
  footerText: {
    ...typography.caption,
    color: colors.textSecondary
  },
  footerLink: {
    ...typography.caption,
    color: colors.brand[600],
    fontWeight: "700"
  }
});
