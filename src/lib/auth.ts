import { getApiBaseUrl } from "./config";
import { mobileStorage } from "./storage";

export interface User {
  id: number;
  nama: string;
  email: string;
  no_hp?: string;
  avatar_url?: string | null;
  role_id: number;
  role?: string;
  created_at?: string;
  updated_at?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  token: string;
  refresh_token: string;
  user: User;
}

export interface RegisterPayload {
  nama: string;
  email: string;
  password: string;
  no_hp?: string;
}

export interface RegisterResponse {
  message: string;
  user?: User;
}

export interface RefreshResponse {
  message: string;
  token: string;
  refresh_token?: string;
}

export interface ProfileResponse {
  message: string;
  user: User;
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
  confirm_password: string;
}

export interface ChangePasswordResponse {
  message: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ForgotPasswordResponse {
  message: string;
}

export interface ResetPasswordPayload {
  email: string;
  otp: string;
  new_password: string;
  confirm_password: string;
}

export interface ResetPasswordResponse {
  message: string;
}

export interface MobileImageUploadAsset {
  uri: string;
  name: string;
  type: string;
}

let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;
let memoryUser: User | null = null;
let refreshPromise: Promise<string | null> | null = null;
let cachedProfileResponse: { data: ProfileResponse; timestamp: number } | null =
  null;
let inflightProfilePromise: Promise<ProfileResponse> | null = null;
const PROFILE_CACHE_TTL_MS = 60_000;

type UserListener = (user: User | null) => void;
const userListeners = new Set<UserListener>();

function emitUserChanged(user: User | null) {
  for (const listener of userListeners) {
    listener(user);
  }
}

export function subscribeUserUpdates(listener: UserListener): () => void {
  userListeners.add(listener);
  return () => {
    userListeners.delete(listener);
  };
}

export function isValidEmailFormat(email: string): boolean {
  return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(
    email.trim()
  );
}

export function getUtf8ByteLength(text: string): number {
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x80) {
      bytes += 1;
    } else if (code < 0x800) {
      bytes += 2;
    } else if (code >= 0xd800 && code <= 0xdbff) {
      bytes += 4;
      i++;
    } else {
      bytes += 3;
    }
  }
  return bytes;
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return "Password minimal 8 karakter.";
  }
  if (getUtf8ByteLength(password) > 72) {
    return "Password maksimal 72 byte.";
  }
  return null;
}

export const authService = {
  getAccessTokenSync(): string | null {
    return memoryAccessToken;
  },

  async getAccessToken(): Promise<string | null> {
    if (memoryAccessToken) return memoryAccessToken;
    memoryAccessToken = await mobileStorage.getAccessToken();
    return memoryAccessToken;
  },

  async getRefreshToken(): Promise<string | null> {
    if (memoryRefreshToken) return memoryRefreshToken;
    memoryRefreshToken = await mobileStorage.getRefreshToken();
    return memoryRefreshToken;
  },

  getUserSync(): User | null {
    return memoryUser;
  },

  isCustomer(user?: User | null): boolean {
    const target = user === undefined ? memoryUser : user;
    const role = target?.role?.trim().toLowerCase() || "";
    return role === "customer";
  },

  getCacheScope(): string {
    return memoryUser?.id ? `user:${memoryUser.id}` : "anon";
  },

  syncUser(user: User, message = "OK"): User {
    const normalized: User = {
      ...user,
      avatar_url: user.avatar_url ? user.avatar_url : null,
    };
    memoryUser = normalized;
    cachedProfileResponse = {
      data: { message, user: normalized },
      timestamp: Date.now(),
    };
    void mobileStorage.saveUserJson(JSON.stringify(normalized));
    emitUserChanged(normalized);
    return normalized;
  },

  async clearSession(): Promise<void> {
    memoryAccessToken = null;
    memoryRefreshToken = null;
    memoryUser = null;
    cachedProfileResponse = null;
    inflightProfilePromise = null;
    refreshPromise = null;
    await mobileStorage.clearSessionStorage();
    emitUserChanged(null);
  },

  async login(payload: LoginPayload): Promise<LoginResponse> {
    const baseUrl = getApiBaseUrl();
    const res = await fetch(`${baseUrl}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errorMsg =
        res.status === 429
          ? data.message ||
            "Terlalu banyak percobaan login. Silakan coba lagi nanti."
          : data.message || "Email atau password salah.";
      throw new Error(errorMsg);
    }

    const loginData = data as LoginResponse;
    const role = loginData.user?.role?.trim().toLowerCase() || "";
    if (role !== "customer") {
      throw new Error(
        "Aplikasi mobile ini khusus untuk akun Customer. Silakan gunakan Dashboard Web untuk Admin/Organizer."
      );
    }

    memoryAccessToken = loginData.token;
    memoryRefreshToken = loginData.refresh_token || null;
    memoryUser = {
      ...loginData.user,
      avatar_url: loginData.user.avatar_url || null,
    };
    cachedProfileResponse = null;

    await mobileStorage.saveTokens(
      loginData.token,
      loginData.refresh_token || null
    );
    await mobileStorage.saveUserJson(JSON.stringify(memoryUser));
    emitUserChanged(memoryUser);

    return loginData;
  },

  async register(payload: RegisterPayload): Promise<RegisterResponse> {
    const baseUrl = getApiBaseUrl();
    const res = await fetch(`${baseUrl}/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        nama: payload.nama.trim(),
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
        no_hp: payload.no_hp?.trim() || "",
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errorMsg =
        res.status === 429
          ? data.message ||
            "Terlalu banyak permintaan registrasi. Silakan coba lagi nanti."
          : data.message || "Terjadi kesalahan saat registrasi.";
      throw new Error(errorMsg);
    }

    return data as RegisterResponse;
  },

  async refreshToken(): Promise<string | null> {
    const currentRefreshToken = await this.getRefreshToken();
    if (!currentRefreshToken) {
      await this.clearSession();
      return null;
    }

    if (refreshPromise) {
      return refreshPromise;
    }

    refreshPromise = (async () => {
      try {
        const res = await fetch(`${getApiBaseUrl()}/refresh`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ refresh_token: currentRefreshToken }),
        });

        if (!res.ok) {
          if (res.status === 400 || res.status === 401 || res.status === 403) {
            await this.clearSession();
          }
          return null;
        }

        const data: RefreshResponse = await res.json();
        if (data.token) {
          memoryAccessToken = data.token;
          if (data.refresh_token) {
            memoryRefreshToken = data.refresh_token;
          }
          await mobileStorage.saveTokens(
            data.token,
            data.refresh_token || currentRefreshToken
          );
          return data.token;
        }

        await this.clearSession();
        return null;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();

    return refreshPromise;
  },

  async authFetch(url: string, options: RequestInit = {}): Promise<Response> {
    const token = await this.getAccessToken();

    const headers = new Headers(options.headers || {});
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    let response = await fetch(url, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      const newToken = await this.refreshToken();
      if (newToken) {
        const retryHeaders = new Headers(options.headers || {});
        retryHeaders.set("Authorization", `Bearer ${newToken}`);
        response = await fetch(url, {
          ...options,
          headers: retryHeaders,
        });
      }
    }

    return response;
  },

  async getProfile(options?: {
    forceRefresh?: boolean;
  }): Promise<ProfileResponse> {
    if (!options?.forceRefresh && cachedProfileResponse) {
      if (Date.now() - cachedProfileResponse.timestamp < PROFILE_CACHE_TTL_MS) {
        return cachedProfileResponse.data;
      }
    }

    if (inflightProfilePromise) {
      return inflightProfilePromise;
    }

    inflightProfilePromise = (async () => {
      try {
        const res = await this.authFetch(`${getApiBaseUrl()}/profile`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.message || "Gagal mengambil profil.");
        }

        const profileResp = data as ProfileResponse;
        if (profileResp.user) {
          profileResp.user = this.syncUser(
            profileResp.user,
            profileResp.message || "OK"
          );
        }
        return profileResp;
      } finally {
        inflightProfilePromise = null;
      }
    })();

    return inflightProfilePromise;
  },

  async updateProfile(nama: string): Promise<ProfileResponse> {
    const res = await this.authFetch(`${getApiBaseUrl()}/profile`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ nama: nama.trim() }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || "Gagal memperbarui profil.");
    }

    const profileResp = data as ProfileResponse;
    if (profileResp.user) {
      profileResp.user = this.syncUser(
        profileResp.user,
        profileResp.message || "OK"
      );
    }
    return profileResp;
  },

  async uploadAvatar(
    asset: MobileImageUploadAsset,
    replace = false
  ): Promise<ProfileResponse> {
    const formData = new FormData();
    formData.append("file", {
      uri: asset.uri,
      name: asset.name,
      type: asset.type,
    } as unknown as Blob);

    const res = await this.authFetch(`${getApiBaseUrl()}/profile/avatar`, {
      method: replace ? "PUT" : "POST",
      body: formData,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(
        data.message || "Gagal mengunggah foto profil. Silakan coba lagi."
      );
    }

    const profileResp = data as ProfileResponse;
    if (profileResp.user) {
      profileResp.user = this.syncUser(
        profileResp.user,
        profileResp.message || "OK"
      );
    }
    return profileResp;
  },

  async deleteAvatar(): Promise<ProfileResponse> {
    const res = await this.authFetch(`${getApiBaseUrl()}/profile/avatar`, {
      method: "DELETE",
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(
        data.message || "Gagal menghapus foto profil. Silakan coba lagi."
      );
    }

    const profileResp = data as ProfileResponse;
    if (profileResp.user) {
      profileResp.user = this.syncUser(
        { ...profileResp.user, avatar_url: null },
        profileResp.message || "OK"
      );
    }
    return profileResp;
  },

  async logout(): Promise<void> {
    const refreshToken = await this.getRefreshToken();
    await this.clearSession();
    if (!refreshToken) {
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);
    void (async () => {
      try {
        await fetch(`${getApiBaseUrl()}/logout`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ refresh_token: refreshToken }),
          signal: controller.signal,
        });
      } catch {
        // Ignore network errors on logout; local session is already cleared.
      } finally {
        clearTimeout(timeoutId);
      }
    })();
  },

  async changePassword(
    payload: ChangePasswordPayload
  ): Promise<ChangePasswordResponse> {
    const res = await this.authFetch(`${getApiBaseUrl()}/change-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 429) {
        throw new Error(
          data.message ||
            "Terlalu banyak percobaan ubah password. Silakan coba lagi nanti."
        );
      }
      throw new Error(data.message || "Gagal memperbarui password.");
    }

    return data as ChangePasswordResponse;
  },

  async forgotPassword(
    payload: ForgotPasswordPayload
  ): Promise<ForgotPasswordResponse> {
    const res = await fetch(`${getApiBaseUrl()}/forgot-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: payload.email.trim().toLowerCase() }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 429) {
        throw new Error(
          data.message ||
            "Terlalu banyak permintaan OTP. Silakan tunggu beberapa menit."
        );
      }
      throw new Error(data.message || "Gagal mengirim permintaan OTP.");
    }

    return data as ForgotPasswordResponse;
  },

  async resetPassword(
    payload: ResetPasswordPayload
  ): Promise<ResetPasswordResponse> {
    const res = await fetch(`${getApiBaseUrl()}/reset-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: payload.email.trim().toLowerCase(),
        otp: payload.otp.trim(),
        new_password: payload.new_password,
        confirm_password: payload.confirm_password,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 429) {
        throw new Error(
          data.message ||
            "Batas percobaan OTP tercapai. Silakan minta kode OTP baru."
        );
      }
      throw new Error(
        data.message || "Gagal mereset password. Periksa kembali kode OTP Anda."
      );
    }

    return data as ResetPasswordResponse;
  },
};
