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
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import FastTixLogo from "@/components/FastTixLogo";
import { FastTixColors } from "@/constants/fasttix";
import {
  authService,
  isValidEmailFormat,
  validatePasswordStrength,
} from "@/lib/auth";

export default function RegisterScreen() {
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [noHp, setNoHp] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleRegister = async () => {
    setError(null);
    setSuccessMsg(null);

    const cleanName = nama.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = noHp.trim();

    if (!cleanName) {
      setError("Nama lengkap wajib diisi.");
      return;
    }
    if (!cleanEmail || !isValidEmailFormat(cleanEmail)) {
      setError("Masukkan alamat email yang valid.");
      return;
    }
    if (cleanPhone && !/^\+?[0-9]{10,15}$/.test(cleanPhone)) {
      setError("Nomor HP harus terdiri dari 10–15 digit angka.");
      return;
    }
    const pwdErr = validatePasswordStrength(password);
    if (pwdErr) {
      setError(pwdErr);
      return;
    }

    try {
      setIsLoading(true);
      const res = await authService.register({
        nama: cleanName,
        email: cleanEmail,
        password,
        no_hp: cleanPhone,
      });
      setSuccessMsg(
        res.message || "Registrasi berhasil! Mengalihkan ke halaman login..."
      );
      setTimeout(() => {
        router.replace("/(auth)/login");
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat registrasi."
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
            <Pressable
              onPress={() => router.back()}
              style={styles.backBtn}
              accessibilityLabel="Kembali ke login"
            >
              <Ionicons
                name="arrow-back"
                size={20}
                color={FastTixColors.textPrimary}
              />
            </Pressable>
            <FastTixLogo size="md" />
          </View>

          <View style={styles.formContainer}>
            <View style={styles.headerBlock}>
              <Text style={styles.title}>Create your account</Text>
              <Text style={styles.subtitle}>
                Daftar akun customer untuk memesan tiket konser favoritmu.
              </Text>
            </View>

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
              <Text style={styles.label}>Nama Lengkap</Text>
              <TextInput
                style={styles.input}
                value={nama}
                onChangeText={setNama}
                placeholder="Nama lengkap"
                placeholderTextColor={FastTixColors.textSubtle}
                editable={!isLoading}
              />
            </View>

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
              <Text style={styles.label}>Nomor HP</Text>
              <TextInput
                style={styles.input}
                value={noHp}
                onChangeText={setNoHp}
                placeholder="081234567890"
                placeholderTextColor={FastTixColors.textSubtle}
                keyboardType="phone-pad"
                editable={!isLoading}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.passwordWrap}>
                <TextInput
                  style={styles.passwordInput}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Minimal 8 karakter"
                  placeholderTextColor={FastTixColors.textSubtle}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  editable={!isLoading}
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  style={styles.eyeBtn}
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
              onPress={handleRegister}
              disabled={isLoading}
              style={[styles.primaryBtn, isLoading ? styles.btnDisabled : null]}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.primaryBtnText}>Create Account</Text>
              )}
            </Pressable>

            <View style={styles.footerRow}>
              <Text style={styles.footerPrompt}>Sudah punya akun? </Text>
              <Pressable onPress={() => router.replace("/(auth)/login")}>
                <Text style={styles.linkText}>Sign in</Text>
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
  formContainer: {
    gap: 15,
  },
  headerBlock: {
    gap: 4,
    marginBottom: 4,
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
    marginTop: 6,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  btnDisabled: {
    opacity: 0.65,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 6,
  },
  footerPrompt: {
    fontSize: 13,
    color: FastTixColors.textMuted,
  },
  linkText: {
    fontSize: 13,
    fontWeight: "800",
    color: FastTixColors.brandBlue,
  },
});
