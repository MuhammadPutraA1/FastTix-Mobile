import React, { useState } from "react";
import {
  Linking,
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
import { FastTixColors } from "@/constants/fasttix";

export default function ContactUsScreen() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState<"partnership" | "ticket_issue">(
    "ticket_issue"
  );
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = () => {
    if (!name.trim() || !email.trim() || !message.trim()) {
      return;
    }
    setSubmitted(true);
    setName("");
    setEmail("");
    setMessage("");
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons
            name="arrow-back"
            size={20}
            color={FastTixColors.textPrimary}
          />
        </Pressable>
        <Text style={styles.topBarTitle}>Hubungi Kami</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.infoCard}>
          <Text style={styles.heading}>Contact FastTix Support</Text>
          <Text style={styles.desc}>
            Butuh bantuan terkait tiket, pembayaran, atau kerja sama event?
            Hubungi kami melalui kanal di bawah ini.
          </Text>

          <View style={styles.contactRow}>
            <Ionicons
              name="home-outline"
              size={18}
              color={FastTixColors.brandBlue}
            />
            <Text style={styles.contactText}>
              Griya Karanganyar 2, Jl. Karanganyar Raya Blok A1, Wedomartani,
              Ngemplak, Sleman, D.I. Yogyakarta 55584
            </Text>
          </View>

          <Pressable
            onPress={() => void Linking.openURL("https://wa.me/6282137676220")}
            style={styles.contactRow}
          >
            <Ionicons
              name="logo-whatsapp"
              size={18}
              color={FastTixColors.successText}
            />
            <Text style={styles.contactLink}>+62 821-3767-6220 (WhatsApp)</Text>
          </Pressable>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.formHeading}>Kirim Pesan Cepat</Text>

          {submitted ? (
            <View style={styles.successBox}>
              <Text style={styles.successText}>
                Terima kasih! Pesan Anda telah diterima tim kami.
              </Text>
            </View>
          ) : null}

          <View style={styles.subjectRow}>
            {(
              [
                { key: "ticket_issue", label: "Kendala Tiket" },
                { key: "partnership", label: "Kerja Sama" },
              ] as const
            ).map((opt) => (
              <Pressable
                key={opt.key}
                onPress={() => setSubject(opt.key)}
                style={[
                  styles.subjectChip,
                  subject === opt.key ? styles.subjectChipActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.subjectText,
                    subject === opt.key ? styles.subjectTextActive : null,
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Nama lengkap"
            placeholderTextColor={FastTixColors.textSubtle}
          />
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor={FastTixColors.textSubtle}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <TextInput
            style={[styles.input, styles.textArea]}
            value={message}
            onChangeText={setMessage}
            placeholder="Tulis pesan Anda..."
            placeholderTextColor={FastTixColors.textSubtle}
            multiline
            textAlignVertical="top"
          />

          <Pressable onPress={handleSubmit} style={styles.submitBtn}>
            <Text style={styles.submitBtnText}>Kirim Pesan</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  topBar: {
    height: 54,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: FastTixColors.borderLight,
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
  topBarTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 15,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  scrollContent: {
    backgroundColor: FastTixColors.background,
    padding: 16,
    gap: 14,
    flexGrow: 1,
  },
  infoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    padding: 16,
    gap: 12,
  },
  heading: {
    fontSize: 18,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  desc: {
    fontSize: 12.5,
    color: FastTixColors.textMuted,
    lineHeight: 18,
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  contactText: {
    flex: 1,
    fontSize: 12.5,
    color: FastTixColors.textSecondary,
    lineHeight: 18,
  },
  contactLink: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: FastTixColors.brandBlue,
  },
  formHeading: {
    fontSize: 15.5,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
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
  subjectRow: {
    flexDirection: "row",
    gap: 8,
  },
  subjectChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    backgroundColor: "#FFFFFF",
  },
  subjectChipActive: {
    backgroundColor: FastTixColors.brandSoftBlue,
    borderColor: FastTixColors.brandSoftBlueBorder,
  },
  subjectText: {
    fontSize: 12,
    fontWeight: "700",
    color: FastTixColors.textSecondary,
  },
  subjectTextActive: {
    color: FastTixColors.brandBlue,
  },
  input: {
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    paddingHorizontal: 13,
    fontSize: 13.5,
    color: FastTixColors.textPrimary,
    backgroundColor: "#FFFFFF",
  },
  textArea: {
    height: 100,
    paddingTop: 12,
  },
  submitBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: FastTixColors.brandBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
});
