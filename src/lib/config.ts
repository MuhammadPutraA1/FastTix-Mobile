import Constants from "expo-constants";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const CUSTOM_API_URL_KEY = "fasttix_custom_api_url";

export function normalizeApiBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (/\/api$/i.test(trimmed)) {
    return trimmed;
  }
  return `${trimmed}/api`;
}

export function getAutoDetectedApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    return normalizeApiBaseUrl(envUrl);
  }

  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as unknown as { expoGoConfig?: { debuggerHost?: string } })
      .expoGoConfig?.debuggerHost ||
    "";

  if (hostUri) {
    const cleanHost = hostUri.split(":")[0]?.trim();
    if (cleanHost && cleanHost !== "127.0.0.1" && cleanHost !== "localhost") {
      return `http://${cleanHost}:8081/api`;
    }
  }

  if (Platform.OS === "android") {
    return "http://10.0.2.2:8081/api";
  }

  return "http://localhost:8081/api";
}

let activeApiBaseUrl = getAutoDetectedApiBaseUrl();

export function getApiBaseUrl(): string {
  return activeApiBaseUrl;
}

export async function initApiBaseUrl(): Promise<string> {
  try {
    await AsyncStorage.removeItem(CUSTOM_API_URL_KEY);
  } catch {
    // Ignore cleanup errors for deprecated custom URL override.
  }
  activeApiBaseUrl = getAutoDetectedApiBaseUrl();
  return activeApiBaseUrl;
}
