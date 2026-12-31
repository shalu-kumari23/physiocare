import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const TOKEN_KEY = "physiocare_patient_jwt";
let inMemoryToken: string | null = null;

async function isSecureStoreSupported(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
}

export async function getSecureToken(): Promise<string | null> {
  if (await isSecureStoreSupported()) {
    try {
      return await SecureStore.getItemAsync(TOKEN_KEY);
    } catch {
      return inMemoryToken;
    }
  }
  return inMemoryToken;
}

export async function setSecureToken(token: string | null): Promise<void> {
  inMemoryToken = token;
  if (await isSecureStoreSupported()) {
    try {
      if (token) {
        await SecureStore.setItemAsync(TOKEN_KEY, token);
      } else {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
      }
    } catch {
      // Keep in-memory token if keystore access fails in non-standard runtimes.
    }
  }
}
