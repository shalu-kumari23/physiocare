export const colors = {
  brand: {
    50: "#F0F9FF",
    100: "#E0F2FE",
    200: "#BAE6FD",
    500: "#0284C7",
    600: "#0369A1",
    700: "#075985"
  },
  teal: {
    50: "#F0FDFA",
    100: "#CCFBF1",
    600: "#0D9488",
    700: "#0F766E"
  },
  slate: {
    50: "#F8FAFC",
    100: "#F1F5F9",
    200: "#E2E8F0",
    300: "#CBD5E1",
    400: "#94A3B8",
    500: "#64748B",
    600: "#475569",
    700: "#334155",
    800: "#1E293B",
    900: "#0F172A"
  },
  success: {
    50: "#ECFDF5",
    100: "#D1FAE5",
    600: "#059669",
    700: "#047857"
  },
  warning: {
    50: "#FFFBEB",
    100: "#FEF3C7",
    600: "#D97706",
    700: "#B45309"
  },
  danger: {
    50: "#FEF2F2",
    100: "#FEE2E2",
    600: "#DC2626",
    700: "#B91C1C"
  },
  purple: {
    50: "#F5F3FF",
    100: "#EDE9FE",
    700: "#6D28D9"
  },
  white: "#FFFFFF",
  background: "#F8FAFC",
  surface: "#FFFFFF",
  border: "#E2E8F0",
  textPrimary: "#0F172A",
  textSecondary: "#475569",
  textMuted: "#64748B"
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999
} as const;

export const typography = {
  h1: { fontSize: 26, fontWeight: "700" as const, lineHeight: 32 },
  h2: { fontSize: 20, fontWeight: "700" as const, lineHeight: 26 },
  h3: { fontSize: 17, fontWeight: "600" as const, lineHeight: 23 },
  body: { fontSize: 15, fontWeight: "400" as const, lineHeight: 22 },
  bodyMedium: { fontSize: 15, fontWeight: "500" as const, lineHeight: 22 },
  caption: { fontSize: 13, fontWeight: "500" as const, lineHeight: 18 },
  small: { fontSize: 12, fontWeight: "500" as const, lineHeight: 16 }
};
