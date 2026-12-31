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
  // Ignore in web/Jest environments where notification handler setup is unsupported.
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

export async function notifyLocalBookingUpdate(
  title: string,
  body: string
): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const perm = await Notifications.getPermissionsAsync();
    if (perm.status !== "granted") return;
    await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: null
    });
  } catch {
    // Notification delivery is optional in local/simulator environments.
  }
}
