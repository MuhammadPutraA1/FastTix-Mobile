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
    const saved = await AsyncStorage.getItem(CUSTOM_API_URL_KEY);
    if (saved && saved.trim()) {
      activeApiBaseUrl = normalizeApiBaseUrl(saved);
      return activeApiBaseUrl;
    }
  } catch {
    // Ignore storage read failure and fallback to auto-detected URL.
  }
  activeApiBaseUrl = getAutoDetectedApiBaseUrl();
  return activeApiBaseUrl;
}

export async function setCustomApiBaseUrl(
  rawUrl: string | null
): Promise<string> {
  const clean = rawUrl ? normalizeApiBaseUrl(rawUrl) : "";
  if (!clean) {
    try {
      await AsyncStorage.removeItem(CUSTOM_API_URL_KEY);
    } catch {
      // Ignore storage delete error
    }
    activeApiBaseUrl = getAutoDetectedApiBaseUrl();
    return activeApiBaseUrl;
  }

  await AsyncStorage.setItem(CUSTOM_API_URL_KEY, clean);
  activeApiBaseUrl = clean;
  return activeApiBaseUrl;
}

export async function hasCustomApiBaseUrl(): Promise<boolean> {
  try {
    const saved = await AsyncStorage.getItem(CUSTOM_API_URL_KEY);
    return Boolean(saved && saved.trim());
  } catch {
    return false;
  }
}
