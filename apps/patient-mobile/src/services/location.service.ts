import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import type { SavedPatientAddress } from "../types/api";

function getStorageKey(userId: string): string {
  return `physiocare_patient_addresses_${userId}`;
}

export async function getSavedAddresses(
  userId: string
): Promise<SavedPatientAddress[]> {
  try {
    const raw = await AsyncStorage.getItem(getStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveAddressesList(
  userId: string,
  addresses: SavedPatientAddress[]
): Promise<void> {
  await AsyncStorage.setItem(getStorageKey(userId), JSON.stringify(addresses));
}

export interface DetectedLocationResult {
  granted: boolean;
  address?: string;
  city?: string;
  state?: string;
  latitude?: number;
  longitude?: number;
  message?: string;
}

export async function requestCurrentAddressOnce(): Promise<DetectedLocationResult> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== Location.PermissionStatus.GRANTED) {
      return {
        granted: false,
        message:
          "Location permission was not granted. You can enter your visit address manually."
      };
    }

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced
    });

    const { latitude, longitude } = position.coords;
    const geocodes = await Location.reverseGeocodeAsync({ latitude, longitude });
    const first = geocodes?.[0];

    const streetParts = [first?.name, first?.street, first?.district].filter(
      Boolean
    );

    return {
      granted: true,
      address: streetParts.join(", "),
      city: first?.city || first?.subregion || "",
      state: first?.region || "",
      latitude,
      longitude
    };
  } catch {
    return {
      granted: false,
      message:
        "Unable to fetch device coordinates right now. Enter your address manually."
    };
  }
}
