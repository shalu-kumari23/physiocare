import * as Linking from "expo-linking";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true
    })
  });
} catch {
  // Ignore when running outside native device notification runtime.
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === "granted") return true;
    const next = await Notifications.requestPermissionsAsync();
    return next.status === "granted";
  } catch {
    return false;
  }
}

export async function requestForegroundLocationPermission(): Promise<boolean> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === Location.PermissionStatus.GRANTED;
  } catch {
    return false;
  }
}

export async function openMapsNavigation(query: string): Promise<boolean> {
  const trimmed = query.trim();
  if (!trimmed) return false;
  const encoded = encodeURIComponent(trimmed);
  const url = Platform.select({
    ios: `http://maps.apple.com/?q=${encoded}`,
    android: `https://www.google.com/maps/search/?api=1&query=${encoded}`,
    default: `https://www.google.com/maps/search/?api=1&query=${encoded}`
  });
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}
