import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import UserAvatar from "@/components/UserAvatar";
import { FastTixColors } from "@/constants/fasttix";
import { useAuth } from "@/contexts/AuthContext";
import { authService, MobileImageUploadAsset } from "@/lib/auth";
import { validateAndPrepareImageAsset } from "@/lib/upload";

export default function ProfileScreen() {
  const { user, signOut, refreshUser, apiBaseUrl } = useAuth();
  const [nama, setNama] = useState(user?.nama || "");
  const [prevUserNama, setPrevUserNama] = useState(user?.nama || "");
  const [savingName, setSavingName] = useState(false);

  const [pendingAsset, setPendingAsset] = useState<MobileImageUploadAsset | null>(
    null
  );
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [deletingAvatar, setDeletingAvatar] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  if ((user?.nama || "") !== prevUserNama) {
    const latest = user?.nama || "";
    setPrevUserNama(latest);
    setNama(latest);
  }

  useEffect(() => {
    void refreshUser().catch(() => {});
  }, [refreshUser]);

  const handlePickAvatar = async () => {
    setFeedback(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setFeedback({
        type: "error",
        message: "Izin akses galeri foto dibutuhkan untuk mengunggah avatar.",
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (result.canceled || !result.assets[0]) {
      return;
    }

    const prepared = validateAndPrepareImageAsset(result.assets[0]);
    if (prepared.error || !prepared.file) {
      setFeedback({
        type: "error",
        message: prepared.error || "File foto tidak valid.",
      });
      return;
    }

    setPendingAsset(prepared.file);
  };

  const handleSaveAvatar = async () => {
    if (!pendingAsset) return;
    try {
      setUploadingAvatar(true);
      setFeedback(null);
      const hasExisting = Boolean(user?.avatar_url?.trim());
      const res = await authService.uploadAvatar(pendingAsset, hasExisting);
      setPendingAsset(null);
      setFeedback({
        type: "success",
        message:
          res.message ||
          (hasExisting
            ? "Foto profil berhasil diperbarui."
            : "Foto profil berhasil diunggah."),
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Gagal mengunggah foto profil.",
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleDeleteAvatar = () => {
    if (!user?.avatar_url?.trim()) return;
    Alert.alert(
      "Hapus Foto Profil",
      "Apakah Anda yakin ingin menghapus foto profil saat ini?",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: async () => {
            try {
              setDeletingAvatar(true);
              setFeedback(null);
              const res = await authService.deleteAvatar();
              setPendingAsset(null);
              setFeedback({
                type: "success",
                message: res.message || "Foto profil berhasil dihapus.",
              });
            } catch (err) {
              setFeedback({
                type: "error",
                message:
                  err instanceof Error
                    ? err.message
                    : "Gagal menghapus foto profil.",
              });
            } finally {
              setDeletingAvatar(false);
            }
          },
        },
      ]
    );
  };

  const handleSaveName = async () => {
    const clean = nama.trim();
    if (!clean) {
      setFeedback({ type: "error", message: "Nama lengkap wajib diisi." });
      return;
    }

    try {
      setSavingName(true);
      setFeedback(null);
      const res = await authService.updateProfile(clean);
      setFeedback({
        type: "success",
        message: res.message || "Profil berhasil diperbarui.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Gagal memperbarui profil.",
      });
    } finally {
      setSavingName(false);
    }
  };

  const handleLogout = () => {
    Alert.alert("Keluar Akun", "Apakah Anda yakin ingin keluar dari FastTix?", [
      { text: "Batal", style: "cancel" },
      {
        text: "Keluar",
        style: "destructive",
        onPress: () => {
          void signOut();
        },
      },
    ]);
  };

  const activeAvatarUri = pendingAsset?.uri || user?.avatar_url || null;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Identity Header */}
        <View style={styles.identityBanner}>
          <View style={styles.bannerTopBg} />
          <View style={styles.identityInner}>
            <UserAvatar
              name={user?.nama || user?.email}
              avatarUrl={activeAvatarUri}
              size={84}
              backgroundColor={FastTixColors.brandSoftBlue}
              textColor={FastTixColors.brandBlue}
              borderColor="#FFFFFF"
              borderWidth={4}
            />

            <Text style={styles.userName}>{user?.nama || "Customer"}</Text>
            <Text style={styles.userEmail}>{user?.email || "-"}</Text>

            <View style={styles.avatarBtnRow}>
              {!pendingAsset ? (
                <>
                  <Pressable
                    onPress={handlePickAvatar}
                    disabled={uploadingAvatar || deletingAvatar}
                    style={styles.outlinePillBtn}
                  >
                    <Ionicons
                      name="image-outline"
                      size={15}
                      color={FastTixColors.textPrimary}
                    />
                    <Text style={styles.outlinePillText}>
                      {user?.avatar_url?.trim()
                        ? "Ganti Foto"
                        : "Unggah Foto"}
                    </Text>
                  </Pressable>
                  {user?.avatar_url?.trim() ? (
                    <Pressable
                      onPress={handleDeleteAvatar}
                      disabled={uploadingAvatar || deletingAvatar}
                      style={styles.dangerPillBtn}
                    >
                      <Text style={styles.dangerPillText}>
                        {deletingAvatar ? "Menghapus..." : "Hapus Foto"}
                      </Text>
                    </Pressable>
                  ) : null}
                </>
              ) : (
                <>
                  <Pressable
                    onPress={handleSaveAvatar}
                    disabled={uploadingAvatar}
                    style={styles.primaryPillBtn}
                  >
                    {uploadingAvatar ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <Text style={styles.primaryPillText}>Simpan Foto</Text>
                    )}
                  </Pressable>
                  <Pressable
                    onPress={() => setPendingAsset(null)}
                    disabled={uploadingAvatar}
                    style={styles.outlinePillBtn}
                  >
                    <Text style={styles.outlinePillText}>Batal</Text>
                  </Pressable>
                </>
              )}
            </View>

            <Text style={styles.avatarHint}>
              {pendingAsset
                ? `Preview "${pendingAsset.name}". Ketuk Simpan Foto untuk mengunggah.`
                : "Mendukung JPEG, PNG, atau WebP (maks 5 MB)."}
            </Text>
          </View>
        </View>

        {feedback ? (
          <View
            style={[
              styles.feedbackBox,
              feedback.type === "success"
                ? styles.feedbackSuccess
                : styles.feedbackError,
            ]}
          >
            <Text
              style={[
                styles.feedbackText,
                feedback.type === "success"
                  ? styles.feedbackSuccessText
                  : styles.feedbackErrorText,
              ]}
            >
              {feedback.message}
            </Text>
          </View>
        ) : null}

        {/* Edit Name Form */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Informasi Akun</Text>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Nama Lengkap</Text>
            <TextInput
              style={styles.input}
              value={nama}
              onChangeText={setNama}
              placeholder="Nama lengkap"
              placeholderTextColor={FastTixColors.textSubtle}
              editable={!savingName}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Email</Text>
            <View style={styles.readonlyBox}>
              <Text style={styles.readonlyText}>{user?.email || "-"}</Text>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Nomor HP</Text>
            <View style={styles.readonlyBox}>
              <Text style={styles.readonlyText}>{user?.no_hp || "-"}</Text>
            </View>
          </View>

          <Pressable
            onPress={handleSaveName}
            disabled={savingName}
            style={[styles.saveBtn, savingName ? styles.btnDisabled : null]}
          >
            {savingName ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.saveBtnText}>Simpan Perubahan Nama</Text>
            )}
          </Pressable>
        </View>

        {/* Account Actions */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Menu Akun & Bantuan</Text>

          <Pressable
            onPress={() => router.push("/change-password")}
            style={styles.menuRow}
          >
            <View style={styles.menuLeft}>
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={FastTixColors.brandBlue}
              />
              <Text style={styles.menuLabel}>Ubah Password</Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={FastTixColors.textSubtle}
            />
          </Pressable>

          <Pressable
            onPress={() => router.push("/contact-us")}
            style={styles.menuRow}
          >
            <View style={styles.menuLeft}>
              <Ionicons
                name="help-circle-outline"
                size={19}
                color={FastTixColors.brandBlue}
              />
              <Text style={styles.menuLabel}>Hubungi Kami</Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={FastTixColors.textSubtle}
            />
          </Pressable>

          <View style={styles.serverInfoRow}>
            <Ionicons
              name="server-outline"
              size={16}
              color={FastTixColors.textMuted}
            />
            <Text style={styles.serverInfoText} numberOfLines={1}>
              API: {apiBaseUrl}
            </Text>
          </View>
        </View>

        <Pressable onPress={handleLogout} style={styles.logoutBtn}>
          <Ionicons
            name="log-out-outline"
            size={18}
            color={FastTixColors.dangerText}
          />
          <Text style={styles.logoutBtnText}>Keluar dari Akun</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: FastTixColors.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 14,
  },
  identityBanner: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    overflow: "hidden",
  },
  bannerTopBg: {
    height: 76,
    backgroundColor: FastTixColors.brandDark,
  },
  identityInner: {
    marginTop: -42,
    paddingHorizontal: 18,
    paddingBottom: 18,
    alignItems: "center",
    gap: 6,
  },
  userName: {
    fontSize: 18,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
    marginTop: 4,
  },
  userEmail: {
    fontSize: 12.5,
    color: FastTixColors.textMuted,
  },
  avatarBtnRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
  },
  outlinePillBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    backgroundColor: "#FFFFFF",
  },
  outlinePillText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: FastTixColors.textPrimary,
  },
  primaryPillBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: FastTixColors.brandBlue,
  },
  primaryPillText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  dangerPillBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: FastTixColors.dangerBorder,
    backgroundColor: FastTixColors.dangerBg,
  },
  dangerPillText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: FastTixColors.dangerText,
  },
  avatarHint: {
    fontSize: 11,
    color: FastTixColors.textSubtle,
    textAlign: "center",
    marginTop: 4,
  },
  feedbackBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  feedbackSuccess: {
    backgroundColor: FastTixColors.successBg,
    borderColor: FastTixColors.successBorder,
  },
  feedbackError: {
    backgroundColor: FastTixColors.dangerBg,
    borderColor: FastTixColors.dangerBorder,
  },
  feedbackText: {
    fontSize: 12.5,
    fontWeight: "600",
  },
  feedbackSuccessText: {
    color: FastTixColors.successText,
  },
  feedbackErrorText: {
    color: FastTixColors.dangerText,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    padding: 16,
    gap: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  fieldGroup: {
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: FastTixColors.textSecondary,
  },
  input: {
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 13,
    fontSize: 13.5,
    color: FastTixColors.textPrimary,
  },
  readonlyBox: {
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: FastTixColors.borderLight,
    backgroundColor: FastTixColors.surfaceMuted,
    paddingHorizontal: 13,
    justifyContent: "center",
  },
  readonlyText: {
    fontSize: 13.5,
    color: FastTixColors.textSecondary,
  },
  saveBtn: {
    height: 44,
    borderRadius: 11,
    backgroundColor: FastTixColors.brandDark,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  saveBtnText: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "700",
  },
  btnDisabled: {
    opacity: 0.65,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: FastTixColors.borderLight,
  },
  menuLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  menuLabel: {
    fontSize: 13.5,
    fontWeight: "700",
    color: FastTixColors.textPrimary,
  },
  serverInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 4,
  },
  serverInfoText: {
    flex: 1,
    fontSize: 11.5,
    color: FastTixColors.textMuted,
  },
  logoutBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: FastTixColors.dangerBorder,
    backgroundColor: FastTixColors.dangerBg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  logoutBtnText: {
    fontSize: 14,
    fontWeight: "800",
    color: FastTixColors.dangerText,
  },
});
