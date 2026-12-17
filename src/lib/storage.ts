import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const ACCESS_TOKEN_KEY = "fasttix_access_token";
const REFRESH_TOKEN_KEY = "fasttix_refresh_token";
const USER_PROFILE_KEY = "fasttix_user_profile";

async function setSecureItem(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getSecureItem(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    return AsyncStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function deleteSecureItem(key: string): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const mobileStorage = {
  async saveTokens(accessToken: string, refreshToken?: string | null): Promise<void> {
    await setSecureItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) {
      await setSecureItem(REFRESH_TOKEN_KEY, refreshToken);
    }
  },

  async getAccessToken(): Promise<string | null> {
    try {
      return await getSecureItem(ACCESS_TOKEN_KEY);
    } catch {
      return null;
    }
  },

  async getRefreshToken(): Promise<string | null> {
    try {
      return await getSecureItem(REFRESH_TOKEN_KEY);
    } catch {
      return null;
    }
  },

  async saveUserJson(json: string): Promise<void> {
    try {
      await AsyncStorage.setItem(USER_PROFILE_KEY, json);
    } catch {
      // Ignore non-fatal cache error
    }
  },

  async getUserJson(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(USER_PROFILE_KEY);
    } catch {
      return null;
    }
  },

  async clearSessionStorage(): Promise<void> {
    await Promise.allSettled([
      deleteSecureItem(ACCESS_TOKEN_KEY),
      deleteSecureItem(REFRESH_TOKEN_KEY),
      AsyncStorage.removeItem(USER_PROFILE_KEY),
    ]);
  },
};
