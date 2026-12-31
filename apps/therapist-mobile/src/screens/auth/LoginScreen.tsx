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
import { loginSchema } from "../../utils/validators";

type Props = NativeStackScreenProps<AuthStackParamList, "Login">;

export function LoginScreen({ navigation }: Props) {
  const { login, sessionMessage, clearSessionMessage } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setError("");
    clearSessionMessage();
    setFieldErrors({});

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "");
        if (key && !next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      return;
    }

    setSubmitting(true);
    try {
      await login(parsed.data);
    } catch (err) {
      setError(extractApiError(err, "Unable to sign in. Check your credentials."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenShell>
      <View style={styles.brandWrap}>
        <BrandHeader subtitle="Clinician Sign In" />
      </View>

      <Text style={styles.title}>Clinician Sign In</Text>
      <Text style={styles.subtitle}>
        Access your physiotherapy schedule, services, and assigned visits.
      </Text>

      <AlertBanner type="warning" message={sessionMessage} />
      <AlertBanner type="error" message={error} />

      <Card>
        <Input
          label="Email Address"
          placeholder="clinician@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={setEmail}
          error={fieldErrors.email}
        />

        <Input
          label="Password"
          placeholder="Enter your password"
          isPassword
          value={password}
          onChangeText={setPassword}
          error={fieldErrors.password}
        />

        <Button
          testID="therapist-login-submit"
          title="Sign In"
          onPress={handleSubmit}
          loading={submitting}
        />
      </Card>

      <View style={styles.footerRow}>
        <Text style={styles.footerText}>Joining as a physiotherapist?</Text>
        <Pressable onPress={() => navigation.navigate("Register")}>
          <Text style={styles.footerLink}>Register Clinician Account</Text>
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
