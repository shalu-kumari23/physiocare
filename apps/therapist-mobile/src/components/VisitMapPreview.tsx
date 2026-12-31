import React from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { MapPin } from "lucide-react-native";
import { colors, radii, spacing, typography } from "../theme/tokens";

export function VisitMapPreview({
  title,
  subtitle
}: {
  title: string;
  subtitle: string;
}) {
  if (Platform.OS === "web") {
    return (
      <View style={styles.fallbackBox}>
        <MapPin size={22} color={colors.brand[600]} />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.sub}>{subtitle}</Text>
      </View>
    );
  }

  // Native MapView renders on iOS/Android; if native maps provider isn't
  // configured in Expo Go or Jest, we show a clean fallback banner instead of crashing.
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const MapView = require("react-native-maps").default;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Marker } = require("react-native-maps");

    return (
      <View style={styles.mapFrame}>
        <MapView
          style={styles.map}
          initialRegion={{
            latitude: 12.9716,
            longitude: 77.5946,
            latitudeDelta: 0.08,
            longitudeDelta: 0.08
          }}
        >
          <Marker
            coordinate={{ latitude: 12.9716, longitude: 77.5946 }}
            title={title}
            description={subtitle}
          />
        </MapView>
      </View>
    );
  } catch {
    return (
      <View style={styles.fallbackBox}>
        <MapPin size={22} color={colors.brand[600]} />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.sub}>{subtitle}</Text>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  mapFrame: {
    height: 150,
    borderRadius: radii.md,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md
  },
  map: {
    width: "100%",
    height: "100%"
  },
  fallbackBox: {
    backgroundColor: colors.brand[50],
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.brand[200],
    padding: spacing.md,
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: spacing.md
  },
  title: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: "700"
  },
  sub: {
    ...typography.small,
    color: colors.textSecondary,
    textAlign: "center"
  }
});
