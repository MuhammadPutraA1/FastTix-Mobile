import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { FastTixColors } from "@/constants/fasttix";
import { isValidEmailFormat, User } from "@/lib/auth";
import { formatRupiah } from "@/lib/format";
import { calculateOrderAdminFee, Order, orderService } from "@/lib/order";

export interface SelectableTicketLine {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

interface CheckoutModalProps {
  visible: boolean;
  eventName: string;
  user: User | null;
  selectedItems: SelectableTicketLine[];
  onClose: () => void;
  onOrderCreated: (order: Order) => void;
}

export default function CheckoutModal({
  visible,
  eventName,
  user,
  selectedItems,
  onClose,
  onOrderCreated,
}: CheckoutModalProps) {
  const [namaPemesan, setNamaPemesan] = useState(user?.nama || "");
  const [emailPemesan, setEmailPemesan] = useState(user?.email || "");
  const [noHp, setNoHp] = useState(user?.no_hp || "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const subtotal = selectedItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const adminFee = calculateOrderAdminFee(subtotal);
  const totalHarga = subtotal + adminFee;

  const handleConfirmOrder = async () => {
    setError(null);
    const cleanName = namaPemesan.trim();
    const cleanEmail = emailPemesan.trim().toLowerCase();
    const cleanPhone = noHp.trim();

    if (!cleanName) {
      setError("Nama pemesan wajib diisi.");
      return;
    }
    if (!cleanEmail || !isValidEmailFormat(cleanEmail)) {
      setError("Masukkan alamat email pemesan yang valid.");
      return;
    }
    if (!/^\+?[0-9]{10,15}$/.test(cleanPhone)) {
      setError("Nomor HP harus 10–15 digit angka.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await orderService.create({
        nama_pemesan: cleanName,
        email_pemesan: cleanEmail,
        no_hp: cleanPhone,
        items: selectedItems.map((item) => ({
          event_ticket_id: item.id,
          quantity: item.quantity,
        })),
      });

      if (res.data) {
        onOrderCreated(res.data);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat membuat pesanan."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Konfirmasi Pembelian</Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {eventName}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              disabled={submitting}
              style={styles.closeBtn}
            >
              <Ionicons
                name="close"
                size={20}
                color={FastTixColors.textPrimary}
              />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {error ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.summaryCard}>
              <Text style={styles.sectionLabel}>RINCIAN TIKET</Text>
              {selectedItems.map((item) => (
                <View key={item.id} style={styles.itemRow}>
                  <Text style={styles.itemName}>
                    {item.name} × {item.quantity}
                  </Text>
                  <Text style={styles.itemPrice}>
                    {formatRupiah(item.price * item.quantity)}
                  </Text>
                </View>
              ))}
              <View style={styles.divider} />
              <View style={styles.itemRow}>
                <Text style={styles.feeLabel}>Subtotal</Text>
                <Text style={styles.feeVal}>{formatRupiah(subtotal)}</Text>
              </View>
              <View style={styles.itemRow}>
                <Text style={styles.feeLabel}>Biaya Layanan (5%)</Text>
                <Text style={styles.feeVal}>{formatRupiah(adminFee)}</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.itemRow}>
                <Text style={styles.totalLabel}>Total Pembayaran</Text>
                <Text style={styles.totalVal}>{formatRupiah(totalHarga)}</Text>
              </View>
            </View>

            <View style={styles.formSection}>
              <Text style={styles.sectionLabel}>DATA PEMESAN</Text>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Nama Lengkap</Text>
                <TextInput
                  style={styles.input}
                  value={namaPemesan}
                  onChangeText={setNamaPemesan}
                  placeholder="Nama lengkap pemesan"
                  placeholderTextColor={FastTixColors.textSubtle}
                  editable={!submitting}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Email</Text>
                <TextInput
                  style={styles.input}
                  value={emailPemesan}
                  onChangeText={setEmailPemesan}
                  placeholder="nama@email.com"
                  placeholderTextColor={FastTixColors.textSubtle}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={!submitting}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Nomor HP</Text>
                <TextInput
                  style={styles.input}
                  value={noHp}
                  onChangeText={setNoHp}
                  placeholder="081234567890"
                  placeholderTextColor={FastTixColors.textSubtle}
                  keyboardType="phone-pad"
                  editable={!submitting}
                />
              </View>
            </View>

            <View style={styles.infoNote}>
              <Ionicons
                name="time-outline"
                size={15}
                color={FastTixColors.brandBlue}
              />
              <Text style={styles.infoNoteText}>
                Pesanan berlaku 15 menit setelah dibuat. Kursi untuk area seating
                dialokasikan otomatis setelah pembayaran terverifikasi.
              </Text>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              onPress={onClose}
              disabled={submitting}
              style={styles.cancelBtn}
            >
              <Text style={styles.cancelBtnText}>Batal</Text>
            </Pressable>
            <Pressable
              onPress={handleConfirmOrder}
              disabled={submitting}
              style={[
                styles.confirmBtn,
                submitting ? styles.btnDisabled : null,
              ]}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.confirmBtnText}>Buat Pesanan & Bayar</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
    overflow: "hidden",
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: FastTixColors.borderLight,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  title: {
    fontSize: 17,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: FastTixColors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: FastTixColors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    padding: 20,
    gap: 16,
  },
  errorBanner: {
    backgroundColor: FastTixColors.dangerBg,
    borderWidth: 1,
    borderColor: FastTixColors.dangerBorder,
    borderRadius: 12,
    padding: 12,
  },
  errorBannerText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: FastTixColors.dangerText,
  },
  summaryCard: {
    backgroundColor: FastTixColors.surfaceMuted,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    padding: 14,
    gap: 8,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: FastTixColors.textSubtle,
    letterSpacing: 0.5,
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  itemName: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: FastTixColors.textPrimary,
  },
  itemPrice: {
    fontSize: 13,
    fontWeight: "700",
    color: FastTixColors.textPrimary,
  },
  feeLabel: {
    fontSize: 12.5,
    color: FastTixColors.textSecondary,
  },
  feeVal: {
    fontSize: 12.5,
    fontWeight: "600",
    color: FastTixColors.textPrimary,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  totalVal: {
    fontSize: 15,
    fontWeight: "800",
    color: FastTixColors.brandBlue,
  },
  divider: {
    height: 1,
    backgroundColor: FastTixColors.border,
    marginVertical: 2,
  },
  formSection: {
    gap: 12,
  },
  fieldGroup: {
    gap: 5,
  },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: "700",
    color: FastTixColors.textPrimary,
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
  infoNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: FastTixColors.brandSoftBlue,
    borderWidth: 1,
    borderColor: FastTixColors.brandSoftBlueBorder,
    borderRadius: 12,
    padding: 12,
  },
  infoNoteText: {
    flex: 1,
    fontSize: 11.5,
    color: FastTixColors.brandDark,
    lineHeight: 17,
  },
  footer: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: FastTixColors.borderLight,
    backgroundColor: "#FFFFFF",
  },
  cancelBtn: {
    height: 46,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: FastTixColors.textSecondary,
  },
  confirmBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: FastTixColors.brandBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmBtnText: {
    fontSize: 13.5,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  btnDisabled: {
    opacity: 0.65,
  },
});
