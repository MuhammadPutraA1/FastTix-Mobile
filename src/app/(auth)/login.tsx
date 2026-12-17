import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Link } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Circle } from "react-native-svg";
import FastTixLogo from "@/components/FastTixLogo";
import { FastTixColors } from "@/constants/fasttix";
import { useAuth } from "@/contexts/AuthContext";
import { isValidEmailFormat } from "@/lib/auth";
import { getAutoDetectedApiBaseUrl } from "@/lib/config";

export default function LoginScreen() {
  const { signIn, apiBaseUrl, updateApiBaseUrl } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState(apiBaseUrl);
  const [serverSavedMsg, setServerSavedMsg] = useState<string | null>(null);

  const handleLogin = async () => {
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError("Email dan password wajib diisi.");
      return;
    }
    if (!isValidEmailFormat(cleanEmail)) {
      setError("Masukkan alamat email yang valid.");
      return;
    }

    try {
      setIsLoading(true);
      await signIn(cleanEmail, password);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal login. Pastikan koneksi backend FastTix aktif."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveServerUrl = async () => {
    const updated = await updateApiBaseUrl(serverUrlInput.trim() || null);
    setServerUrlInput(updated);
    setServerSavedMsg(`Server API aktif: ${updated}`);
  };

  const handleResetServerUrl = async () => {
    const reset = await updateApiBaseUrl(null);
    setServerUrlInput(reset);
    setServerSavedMsg(`Kembali ke deteksi otomatis: ${reset}`);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Decorative Blue Header inspired by Web Left Panel */}
          <View style={styles.heroBanner}>
            <Svg
              style={StyleSheet.absoluteFill}
              viewBox="0 0 400 180"
              preserveAspectRatio="xMidYMid slice"
            >
              <Circle
                cx="60"
                cy="95"
                r="110"
                stroke={FastTixColors.brandRing}
                strokeWidth="26"
                fill="none"
              />
              <Circle
                cx="330"
                cy="155"
                r="145"
                stroke={FastTixColors.brandRing}
                strokeWidth="26"
                fill="none"
              />
            </Svg>
            <FastTixLogo size="lg" light />
            <Text style={styles.heroTagline}>
              Platform Tiket Konser & Event Live
            </Text>
          </View>

          <View style={styles.formContainer}>
            <View style={styles.headerBlock}>
              <Text style={styles.title}>Welcome back!</Text>
              <Text style={styles.subtitle}>
                Masuk dengan akun customer FastTix untuk melihat event, beli
                tiket, dan mengakses QR e-ticket.
              </Text>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color={FastTixColors.dangerText}
                />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="customer@example.com"
                placeholderTextColor={FastTixColors.textSubtle}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoading}
              />
            </View>

            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Password</Text>
                <Link href="/(auth)/forgot-password" asChild>
                  <Pressable disabled={isLoading}>
                    <Text style={styles.linkText}>Forgot password?</Text>
                  </Pressable>
                </Link>
              </View>
              <View style={styles.passwordWrap}>
                <TextInput
                  style={styles.passwordInput}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Masukkan password"
                  placeholderTextColor={FastTixColors.textSubtle}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  editable={!isLoading}
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  style={styles.eyeBtn}
                  accessibilityLabel="Tampilkan atau sembunyikan password"
                >
                  <Ionicons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={20}
                    color={FastTixColors.textMuted}
                  />
                </Pressable>
              </View>
            </View>

            <Pressable
              onPress={handleLogin}
              disabled={isLoading}
              style={[styles.primaryBtn, isLoading ? styles.btnDisabled : null]}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.primaryBtnText}>Sign in</Text>
              )}
            </Pressable>

            <View style={styles.footerLinkRow}>
              <Text style={styles.footerPrompt}>Belum punya akun? </Text>
              <Link href="/(auth)/register" asChild>
                <Pressable disabled={isLoading}>
                  <Text style={styles.linkTextBold}>Daftar sekarang</Text>
                </Pressable>
              </Link>
            </View>

            {/* Backend Server URL Helper for Expo Go LAN/Tunnel Testing */}
            <View style={styles.serverBox}>
              <Pressable
                onPress={() => {
                  setServerUrlInput(apiBaseUrl);
                  setServerSavedMsg(null);
                  setShowServerConfig((prev) => !prev);
                }}
                style={styles.serverToggle}
              >
                <View style={styles.serverToggleLeft}>
                  <Ionicons
                    name="server-outline"
                    size={15}
                    color={FastTixColors.textMuted}
                  />
                  <Text style={styles.serverLabel} numberOfLines={1}>
                    API: {apiBaseUrl}
                  </Text>
                </View>
                <Ionicons
                  name={showServerConfig ? "chevron-up" : "chevron-down"}
                  size={16}
                  color={FastTixColors.textMuted}
                />
              </Pressable>

              {showServerConfig ? (
                <View style={styles.serverPanel}>
                  <Text style={styles.serverHint}>
                    Saat tes dengan Expo Go di HP fisik, pastikan HP & PC berada
                    di Wi-Fi yang sama dan gunakan IP LAN PC (default deteksi:{" "}
                    {getAutoDetectedApiBaseUrl()}).
                  </Text>
                  <TextInput
                    style={styles.serverInput}
                    value={serverUrlInput}
                    onChangeText={setServerUrlInput}
                    placeholder="http://192.168.1.10:8081/api"
                    placeholderTextColor={FastTixColors.textSubtle}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  {serverSavedMsg ? (
                    <Text style={styles.serverSuccess}>{serverSavedMsg}</Text>
                  ) : null}
                  <View style={styles.serverBtnRow}>
                    <Pressable
                      onPress={handleSaveServerUrl}
                      style={styles.serverSaveBtn}
                    >
                      <Text style={styles.serverSaveText}>Simpan URL</Text>
                    </Pressable>
                    <Pressable
                      onPress={handleResetServerUrl}
                      style={styles.serverResetBtn}
                    >
                      <Text style={styles.serverResetText}>Auto</Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: "#FFFFFF",
  },
  heroBanner: {
    height: 156,
    backgroundColor: FastTixColors.brandPanel,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    overflow: "hidden",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    gap: 6,
  },
  heroTagline: {
    color: "rgba(255,255,255,0.88)",
    fontSize: 12.5,
    fontWeight: "600",
  },
  formContainer: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 32,
    gap: 16,
  },
  headerBlock: {
    gap: 4,
    marginBottom: 4,
  },
  title: {
    fontSize: 23,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    color: FastTixColors.textMuted,
    lineHeight: 19,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: FastTixColors.dangerBg,
    borderWidth: 1,
    borderColor: FastTixColors.dangerBorder,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "600",
    color: FastTixColors.dangerText,
  },
  fieldGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: FastTixColors.textPrimary,
  },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    fontSize: 14,
    color: FastTixColors.textPrimary,
  },
  passwordWrap: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
  },
  passwordInput: {
    flex: 1,
    height: "100%",
    paddingHorizontal: 14,
    fontSize: 14,
    color: FastTixColors.textPrimary,
  },
  eyeBtn: {
    paddingHorizontal: 12,
    height: "100%",
    justifyContent: "center",
  },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: FastTixColors.brandBlue,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  btnDisabled: {
    opacity: 0.65,
  },
  footerLinkRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  footerPrompt: {
    fontSize: 13,
    color: FastTixColors.textMuted,
  },
  linkText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: FastTixColors.brandBlue,
  },
  linkTextBold: {
    fontSize: 13,
    fontWeight: "800",
    color: FastTixColors.brandBlue,
  },
  serverBox: {
    marginTop: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    backgroundColor: FastTixColors.surfaceMuted,
    overflow: "hidden",
  },
  serverToggle: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  serverToggleLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  serverLabel: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: "600",
    color: FastTixColors.textSecondary,
  },
  serverPanel: {
    paddingHorizontal: 12,
    paddingBottom: 12,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: FastTixColors.border,
    paddingTop: 10,
  },
  serverHint: {
    fontSize: 11,
    color: FastTixColors.textMuted,
    lineHeight: 16,
  },
  serverInput: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 11,
    fontSize: 12.5,
    color: FastTixColors.textPrimary,
  },
  serverSuccess: {
    fontSize: 11.5,
    fontWeight: "600",
    color: FastTixColors.successText,
  },
  serverBtnRow: {
    flexDirection: "row",
    gap: 8,
  },
  serverSaveBtn: {
    flex: 1,
    height: 36,
    borderRadius: 9,
    backgroundColor: FastTixColors.brandDark,
    alignItems: "center",
    justifyContent: "center",
  },
  serverSaveText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  serverResetBtn: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  serverResetText: {
    color: FastTixColors.textSecondary,
    fontSize: 12,
    fontWeight: "700",
  },
});
