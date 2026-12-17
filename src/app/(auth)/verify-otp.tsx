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
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import FastTixLogo from "@/components/FastTixLogo";
import { FastTixColors } from "@/constants/fasttix";
import {
  authService,
  isValidEmailFormat,
  validatePasswordStrength,
} from "@/lib/auth";

export default function VerifyOtpScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(
    (typeof params.email === "string" ? params.email : "").trim().toLowerCase()
  );
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);

  const [timeLeft, setTimeLeft] = useState(60);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (timeLeft <= 0) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft]);

  const handleSubmit = async () => {
    setError(null);
    setSuccessMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otp.replace(/\D/g, "");

    if (!cleanEmail || !isValidEmailFormat(cleanEmail)) {
      setError("Masukkan email terdaftar yang valid.");
      return;
    }
    if (cleanOtp.length !== 6) {
      setError("Kode OTP harus tepat 6 digit angka.");
      return;
    }

    const pwdErr = validatePasswordStrength(newPassword);
    if (pwdErr) {
      setError(pwdErr);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Konfirmasi password baru tidak sama.");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await authService.resetPassword({
        email: cleanEmail,
        otp: cleanOtp,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setSuccessMsg(
        res.message ||
          "Password berhasil direset. Mengalihkan ke halaman login..."
      );
      redirectTimerRef.current = setTimeout(() => {
        router.replace("/(auth)/login");
      }, 1200);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memverifikasi OTP. Silakan coba lagi."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !isValidEmailFormat(cleanEmail)) {
      setError("Masukkan email valid untuk mengirim ulang OTP.");
      return;
    }
    try {
      setIsResending(true);
      setError(null);
      const res = await authService.forgotPassword({ email: cleanEmail });
      setSuccessMsg(res.message || "Permintaan OTP ulang telah dikirim.");
      setTimeLeft(60);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengirim ulang OTP."
      );
    } finally {
      setIsResending(false);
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
            <Text style={styles.title}>Verify OTP & Reset Password</Text>
            <Text style={styles.subtitle}>
              Masukkan kode OTP 6 digit dari email Anda beserta password baru.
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
                editable={!isSubmitting}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Kode OTP (6 Digit)</Text>
              <TextInput
                style={[styles.input, styles.otpInput]}
                value={otp}
                onChangeText={(txt) => setOtp(txt.replace(/\D/g, "").slice(0, 6))}
                placeholder="123456"
                placeholderTextColor={FastTixColors.textSubtle}
                keyboardType="number-pad"
                maxLength={6}
                editable={!isSubmitting}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Password Baru</Text>
              <View style={styles.passwordWrap}>
                <TextInput
                  style={styles.passwordInput}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="Minimal 8 karakter"
                  placeholderTextColor={FastTixColors.textSubtle}
                  secureTextEntry={!showNewPwd}
                  autoCapitalize="none"
                  editable={!isSubmitting}
                />
                <Pressable
                  onPress={() => setShowNewPwd((prev) => !prev)}
                  style={styles.eyeBtn}
                >
                  <Ionicons
                    name={showNewPwd ? "eye-off-outline" : "eye-outline"}
                    size={20}
                    color={FastTixColors.textMuted}
                  />
                </Pressable>
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Konfirmasi Password Baru</Text>
              <View style={styles.passwordWrap}>
                <TextInput
                  style={styles.passwordInput}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Ulangi password baru"
                  placeholderTextColor={FastTixColors.textSubtle}
                  secureTextEntry={!showConfirmPwd}
                  autoCapitalize="none"
                  editable={!isSubmitting}
                />
                <Pressable
                  onPress={() => setShowConfirmPwd((prev) => !prev)}
                  style={styles.eyeBtn}
                >
                  <Ionicons
                    name={showConfirmPwd ? "eye-off-outline" : "eye-outline"}
                    size={20}
                    color={FastTixColors.textMuted}
                  />
                </Pressable>
              </View>
            </View>

            <Pressable
              onPress={handleSubmit}
              disabled={isSubmitting}
              style={[
                styles.primaryBtn,
                isSubmitting ? styles.btnDisabled : null,
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.primaryBtnText}>Reset Password</Text>
              )}
            </Pressable>

            <View style={styles.resendRow}>
              <Pressable
                onPress={handleResend}
                disabled={timeLeft > 0 || isResending}
              >
                <Text
                  style={[
                    styles.resendText,
                    timeLeft > 0 ? styles.resendDisabled : null,
                  ]}
                >
                  {isResending
                    ? "Mengirim ulang..."
                    : timeLeft > 0
                    ? `Kirim ulang OTP dalam ${timeLeft}s`
                    : "Kirim ulang kode OTP"}
                </Text>
              </Pressable>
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
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 24,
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
    gap: 15,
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
  otpInput: {
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: 6,
    textAlign: "center",
  },
  passwordWrap: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FastTixColors.border,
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
  resendRow: {
    alignItems: "center",
    marginTop: 4,
  },
  resendText: {
    fontSize: 13,
    fontWeight: "800",
    color: FastTixColors.brandBlue,
  },
  resendDisabled: {
    color: FastTixColors.textMuted,
    fontWeight: "600",
  },
});
