import React, { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { FastTixColors } from "@/constants/fasttix";
import { formatDateTime } from "@/lib/format";
import { CustomerTicket, formatTicketSeat } from "@/lib/order";
import { formatCustomerTicketLabel } from "@/lib/ticketDisplay";
import RefundStatusCard from "./RefundStatusCard";
import TicketQRCode from "./TicketQRCode";

interface TicketPassCardProps {
  ticket: CustomerTicket;
  index?: number;
  onPressOrder?: (orderId: number) => void;
}

function getTicketStatusConfig(status: string) {
  switch ((status || "").trim().toLowerCase()) {
    case "used":
      return {
        label: "Sudah Check-In",
        bg: "#F1F5F9",
        border: "#CBD5E1",
        text: "#475569",
      };
    case "cancelled":
      return {
        label: "Dibatalkan",
        bg: FastTixColors.dangerBg,
        border: FastTixColors.dangerBorder,
        text: FastTixColors.dangerText,
      };
    default:
      return {
        label: "Tiket Aktif",
        bg: FastTixColors.successBg,
        border: FastTixColors.successBorder,
        text: FastTixColors.successText,
      };
  }
}

export default function TicketPassCard({
  ticket,
  index,
  onPressOrder,
}: TicketPassCardProps) {
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const statusInfo = getTicketStatusConfig(ticket.status);
  const displayCategory = formatCustomerTicketLabel(ticket.nama_tiket);
  const seatLabel = formatTicketSeat(ticket);
  const isValid = (ticket.status || "").trim().toLowerCase() === "valid";
  const isEventCancelled =
    (ticket.event_status || "").trim().toLowerCase() === "cancelled";
  const canShowQR = isValid && !isEventCancelled && Boolean(ticket.qr_token);

  return (
    <>
      <View style={styles.card}>
        <View style={styles.headerStrip}>
          <View style={styles.headerLeft}>
            <Ionicons name="ticket-outline" size={16} color="#FFFFFF" />
            <Text style={styles.headerBrand}>
              FastTix E-Ticket{typeof index === "number" ? ` #${index + 1}` : ""}
            </Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: statusInfo.bg,
                borderColor: statusInfo.border,
              },
            ]}
          >
            <Text style={[styles.statusText, { color: statusInfo.text }]}>
              {statusInfo.label}
            </Text>
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.infoRow}>
            <View style={styles.metaCol}>
              <Text style={styles.concertTitle} numberOfLines={2}>
                {ticket.nama_konser || "Konser FastTix"}
              </Text>

              <View style={styles.pillsRow}>
                <View style={styles.areaPill}>
                  <Text style={styles.areaPillText}>{displayCategory}</Text>
                </View>
                {seatLabel ? (
                  <View style={styles.seatPill}>
                    <Ionicons
                      name="grid-outline"
                      size={11}
                      color={FastTixColors.brandDark}
                    />
                    <Text style={styles.seatPillText}>{seatLabel}</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.detailList}>
                {ticket.tanggal_mulai ? (
                  <View style={styles.detailLine}>
                    <Ionicons
                      name="calendar-outline"
                      size={13}
                      color={FastTixColors.textMuted}
                    />
                    <Text style={styles.detailText}>
                      {formatDateTime(ticket.tanggal_mulai)}
                    </Text>
                  </View>
                ) : null}
                {ticket.nama_venue ? (
                  <View style={styles.detailLine}>
                    <Ionicons
                      name="location-outline"
                      size={13}
                      color={FastTixColors.textMuted}
                    />
                    <Text style={styles.detailText} numberOfLines={2}>
                      {ticket.nama_venue}
                      {ticket.kota_venue ? `, ${ticket.kota_venue}` : ""}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.codeBox}>
                <Text style={styles.codeLabel}>KODE TIKET</Text>
                <Text style={styles.codeValue}>{ticket.kode_tiket}</Text>
                {ticket.kode_order ? (
                  <Text style={styles.orderCodeSub}>
                    Order: {ticket.kode_order}
                  </Text>
                ) : null}
              </View>
            </View>

            <View style={styles.qrCol}>
              {canShowQR ? (
                <Pressable
                  onPress={() => setQrModalOpen(true)}
                  style={styles.qrTapWrap}
                  accessibilityRole="button"
                  accessibilityLabel="Perbesar QR Code tiket"
                >
                  <TicketQRCode value={ticket.qr_token} size={112} />
                  <View style={styles.zoomHint}>
                    <Ionicons
                      name="expand-outline"
                      size={12}
                      color={FastTixColors.brandBlue}
                    />
                    <Text style={styles.zoomHintText}>Perbesar QR</Text>
                  </View>
                </Pressable>
              ) : (
                <View style={styles.disabledQrBox}>
                  <Ionicons
                    name={
                      (ticket.status || "").trim().toLowerCase() === "used"
                        ? "checkmark-done-outline"
                        : "lock-closed-outline"
                    }
                    size={26}
                    color={FastTixColors.textMuted}
                  />
                  <Text style={styles.disabledQrTitle}>QR Nonaktif</Text>
                  <Text style={styles.disabledQrSub}>{statusInfo.label}</Text>
                </View>
              )}
            </View>
          </View>

          {ticket.used_at ? (
            <View style={styles.usedNotice}>
              <Text style={styles.usedNoticeText}>
                Digunakan pada {formatDateTime(ticket.used_at)}
              </Text>
            </View>
          ) : null}

          {isEventCancelled || ticket.refund ? (
            <RefundStatusCard
              refund={ticket.refund}
              eventStatus={ticket.event_status}
              compact
            />
          ) : null}

          {onPressOrder && ticket.order_id > 0 ? (
            <View style={styles.footerRow}>
              <Text style={styles.helperText}>
                {canShowQR
                  ? "Tunjukkan QR ini ke petugas saat masuk venue"
                  : "Tiket tidak lagi aktif untuk check-in"}
              </Text>
              <Pressable
                onPress={() => onPressOrder(ticket.order_id)}
                style={styles.orderBtn}
              >
                <Text style={styles.orderBtnText}>Detail Order</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>

      <Modal
        visible={canShowQR && qrModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setQrModalOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setQrModalOpen(false)}
        >
          <Pressable
            style={styles.modalCard}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>QR Check-In Tiket</Text>
              <Pressable
                onPress={() => setQrModalOpen(false)}
                style={styles.closeIconBtn}
              >
                <Ionicons
                  name="close"
                  size={20}
                  color={FastTixColors.textPrimary}
                />
              </Pressable>
            </View>

            <Text style={styles.modalConcert} numberOfLines={2}>
              {ticket.nama_konser || "Konser FastTix"}
            </Text>
            <Text style={styles.modalSub}>
              {displayCategory}
              {seatLabel ? ` · ${seatLabel}` : ""}
            </Text>

            <View style={styles.modalQrWrap}>
              <TicketQRCode value={ticket.qr_token} size={236} />
            </View>

            <Text style={styles.modalCode}>{ticket.kode_tiket}</Text>
            <Text style={styles.modalNote}>
              Arahkan kode QR ini ke scanner petugas pintu masuk venue.
            </Text>

            <Pressable
              onPress={() => setQrModalOpen(false)}
              style={styles.modalCloseBtn}
            >
              <Text style={styles.modalCloseBtnText}>Tutup</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: FastTixColors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  headerStrip: {
    backgroundColor: FastTixColors.brandDark,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  headerBrand: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10.5,
    fontWeight: "700",
  },
  body: {
    padding: 14,
    gap: 12,
  },
  infoRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
  },
  metaCol: {
    flex: 1,
    gap: 8,
  },
  concertTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
    lineHeight: 20,
  },
  pillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  areaPill: {
    backgroundColor: FastTixColors.brandSoftBlue,
    borderWidth: 1,
    borderColor: FastTixColors.brandSoftBlueBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  areaPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: FastTixColors.brandBlue,
  },
  seatPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  seatPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: FastTixColors.brandDark,
  },
  detailList: {
    gap: 4,
  },
  detailLine: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 5,
  },
  detailText: {
    flex: 1,
    fontSize: 11.5,
    color: FastTixColors.textSecondary,
    lineHeight: 16,
  },
  codeBox: {
    backgroundColor: FastTixColors.surfaceMuted,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FastTixColors.borderLight,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  codeLabel: {
    fontSize: 9.5,
    fontWeight: "700",
    color: FastTixColors.textSubtle,
    letterSpacing: 0.5,
  },
  codeValue: {
    fontSize: 12,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
    marginTop: 2,
  },
  orderCodeSub: {
    fontSize: 10.5,
    color: FastTixColors.textMuted,
    marginTop: 2,
  },
  qrCol: {
    alignItems: "center",
  },
  qrTapWrap: {
    alignItems: "center",
    gap: 6,
  },
  zoomHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  zoomHintText: {
    fontSize: 11,
    fontWeight: "700",
    color: FastTixColors.brandBlue,
  },
  disabledQrBox: {
    width: 112,
    height: 112,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: FastTixColors.border,
    backgroundColor: FastTixColors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
    gap: 4,
  },
  disabledQrTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: FastTixColors.textPrimary,
    textAlign: "center",
  },
  disabledQrSub: {
    fontSize: 10,
    color: FastTixColors.textMuted,
    textAlign: "center",
  },
  usedNotice: {
    backgroundColor: FastTixColors.surfaceMuted,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: FastTixColors.borderLight,
  },
  usedNoticeText: {
    fontSize: 11.5,
    color: FastTixColors.textSecondary,
    fontWeight: "600",
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: FastTixColors.borderLight,
  },
  helperText: {
    flex: 1,
    fontSize: 11,
    color: FastTixColors.textMuted,
  },
  orderBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: FastTixColors.brandSoftBlueBorder,
    backgroundColor: FastTixColors.brandSoftBlue,
  },
  orderBtnText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: FastTixColors.brandBlue,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.72)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 20,
    alignItems: "center",
  },
  modalHeader: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  closeIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: FastTixColors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  modalConcert: {
    fontSize: 14,
    fontWeight: "700",
    color: FastTixColors.textPrimary,
    textAlign: "center",
  },
  modalSub: {
    fontSize: 12,
    fontWeight: "600",
    color: FastTixColors.brandBlue,
    marginTop: 2,
    textAlign: "center",
  },
  modalQrWrap: {
    marginVertical: 16,
  },
  modalCode: {
    fontSize: 13,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  modalNote: {
    fontSize: 11.5,
    color: FastTixColors.textMuted,
    textAlign: "center",
    marginTop: 4,
    marginBottom: 14,
  },
  modalCloseBtn: {
    width: "100%",
    height: 44,
    borderRadius: 12,
    backgroundColor: FastTixColors.brandDark,
    alignItems: "center",
    justifyContent: "center",
  },
  modalCloseBtnText: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "700",
  },
});
