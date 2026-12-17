import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  authService,
  subscribeUserUpdates,
  User,
} from "@/lib/auth";
import {
  getApiBaseUrl,
  initApiBaseUrl,
  setCustomApiBaseUrl,
} from "@/lib/config";

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  apiBaseUrl: string;
  signIn: (email: string, password: string) => Promise<User>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
  updateApiBaseUrl: (rawUrl: string | null) => Promise<string>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [apiBaseUrl, setApiBaseUrl] = useState<string>(() => getApiBaseUrl());

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const resolvedUrl = await initApiBaseUrl();
        // Enforce login-first policy on every cold app launch as requested.
        await authService.clearSession();
        if (active) {
          setApiBaseUrl(resolvedUrl);
          setUser(null);
          setIsAuthenticated(false);
        }
      } finally {
        if (active) {
          setIsBootstrapping(false);
        }
      }
    })();

    const unsubscribe = subscribeUserUpdates((nextUser) => {
      if (!active) return;
      setUser(nextUser);
      if (!nextUser) {
        setIsAuthenticated(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const loginRes = await authService.login({ email, password });
    let activeUser = loginRes.user;
    try {
      const profileRes = await authService.getProfile({ forceRefresh: true });
      if (profileRes?.user) {
        activeUser = profileRes.user;
      }
    } catch {
      // Keep login user payload if profile refresh temporarily fails.
    }
    setUser(activeUser);
    setIsAuthenticated(true);
    return activeUser;
  }, []);

  const signOut = useCallback(async () => {
    await authService.logout();
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  const refreshUser = useCallback(async () => {
    const res = await authService.getProfile({ forceRefresh: true });
    if (res?.user) {
      setUser(res.user);
      return res.user;
    }
    return null;
  }, []);

  const updateApiBaseUrl = useCallback(async (rawUrl: string | null) => {
    const nextUrl = await setCustomApiBaseUrl(rawUrl);
    setApiBaseUrl(nextUrl);
    return nextUrl;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isBootstrapping,
        apiBaseUrl,
        signIn,
        signOut,
        refreshUser,
        updateApiBaseUrl,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
