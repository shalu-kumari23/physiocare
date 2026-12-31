import React, { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps
} from "react-native";
import { Eye, EyeOff } from "lucide-react-native";
import { colors, radii, spacing, typography } from "../theme/tokens";

interface InputProps extends TextInputProps {
  label: string;
  error?: string;
  helperText?: string;
  isPassword?: boolean;
}

export function Input({
  label,
  error,
  helperText,
  isPassword = false,
  style,
  ...rest
}: InputProps) {
  const [hidden, setHidden] = useState(isPassword);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputRow, error ? styles.inputError : null]}>
        <TextInput
          placeholderTextColor={colors.slate[400]}
          secureTextEntry={isPassword ? hidden : rest.secureTextEntry}
          accessibilityLabel={label}
          style={[styles.input, rest.multiline && styles.multiline, style]}
          {...rest}
        />
        {isPassword ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Show password" : "Hide password"}
            onPress={() => setHidden((prev) => !prev)}
            style={styles.toggleBtn}
          >
            {hidden ? (
              <Eye size={20} color={colors.slate[500]} />
            ) : (
              <EyeOff size={20} color={colors.slate[500]} />
            )}
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : helperText ? (
        <Text style={styles.helperText}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.md
  },
  label: {
    ...typography.caption,
    color: colors.slate[700],
    fontWeight: "600",
    marginBottom: spacing.xs + 2
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate[300],
    borderRadius: radii.md,
    minHeight: 48
  },
  inputError: {
    borderColor: colors.danger[600]
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2
  },
  multiline: {
    minHeight: 88,
    textAlignVertical: "top"
  },
  toggleBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    justifyContent: "center"
  },
  errorText: {
    ...typography.small,
    color: colors.danger[600],
    marginTop: spacing.xs
  },
  helperText: {
    ...typography.small,
    color: colors.textMuted,
    marginTop: spacing.xs
  }
});
