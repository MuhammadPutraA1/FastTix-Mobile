import React, { useEffect, useRef, useState } from "react";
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
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import FastTixLogo from "@/components/FastTixLogo";
import { FastTixColors } from "@/constants/fasttix";
import { authService, isValidEmailFormat } from "@/lib/auth";

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleSubmit = async () => {
    setError(null);
    setSuccessMsg(null);
    const normalized = email.trim().toLowerCase();

    if (!normalized || !isValidEmailFormat(normalized)) {
      setError("Masukkan alamat email terdaftar yang valid.");
      return;
    }

    try {
      setIsLoading(true);
      const res = await authService.forgotPassword({ email: normalized });
      setSuccessMsg(
        res.message ||
          "Jika email terdaftar di sistem kami, kode OTP 6 digit telah dikirim ke email Anda."
      );
      timerRef.current = setTimeout(() => {
        router.push({
          pathname: "/(auth)/verify-otp",
          params: { email: normalized },
        });
      }, 1100);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengirim permintaan OTP. Silakan coba lagi."
      );
    } finally {
      setIsLoading(false);
    }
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
          <View style={styles.topBar}>
            <Pressable onPress={() => router.back()} style={styles.backBtn}>
              <Ionicons
                name="arrow-back"
                size={20}
                color={FastTixColors.textPrimary}
              />
            </Pressable>
            <FastTixLogo size="md" />
          </View>

          <View style={styles.body}>
            <Text style={styles.title}>Forgot Password</Text>
            <Text style={styles.subtitle}>
              Masukkan alamat email akun Anda. Kami akan mengirimkan kode OTP 6
              digit untuk mengatur ulang password.
            </Text>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {successMsg ? (
              <View style={styles.successBox}>
                <Text style={styles.successText}>{successMsg}</Text>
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

            <Pressable
              onPress={handleSubmit}
              disabled={isLoading}
              style={[styles.primaryBtn, isLoading ? styles.btnDisabled : null]}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.primaryBtnText}>Send OTP Code</Text>
              )}
            </Pressable>

            <Pressable
              onPress={() => router.replace("/(auth)/login")}
              style={styles.backLoginBtn}
            >
              <Text style={styles.linkText}>Kembali ke Sign in</Text>
            </Pressable>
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
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 28,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    gap: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: FastTixColors.textMuted,
    lineHeight: 19,
  },
  errorBox: {
    backgroundColor: FastTixColors.dangerBg,
    borderWidth: 1,
    borderColor: FastTixColors.dangerBorder,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: FastTixColors.dangerText,
  },
  successBox: {
    backgroundColor: FastTixColors.successBg,
    borderWidth: 1,
    borderColor: FastTixColors.successBorder,
    borderRadius: 12,
    padding: 12,
  },
  successText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: FastTixColors.successText,
  },
  fieldGroup: {
    gap: 6,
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
    paddingHorizontal: 14,
    fontSize: 14,
    color: FastTixColors.textPrimary,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: FastTixColors.brandBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  btnDisabled: {
    opacity: 0.65,
  },
  backLoginBtn: {
    alignItems: "center",
    paddingVertical: 8,
  },
  linkText: {
    fontSize: 13,
    fontWeight: "800",
    color: FastTixColors.brandBlue,
  },
});
