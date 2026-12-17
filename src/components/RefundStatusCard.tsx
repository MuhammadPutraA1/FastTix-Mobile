import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { FastTixColors } from "@/constants/fasttix";
import { formatDateTime, formatRupiah } from "@/lib/format";
import {
  OrderRefundSummary,
  getRefundChannelLabel,
  getRefundStatusInfo,
} from "@/lib/order";

interface RefundStatusCardProps {
  refund?: OrderRefundSummary | null;
  eventStatus?: string;
  compact?: boolean;
}

export default function RefundStatusCard({
  refund,
  eventStatus,
  compact = false,
}: RefundStatusCardProps) {
  const isEventCancelled =
    (eventStatus || "").trim().toLowerCase() === "cancelled";

  if (!refund && !isEventCancelled) {
    return null;
  }

  const st = getRefundStatusInfo(refund?.status || "pending");

  return (
    <View style={[styles.box, compact ? styles.boxCompact : null]}>
      <View style={styles.topRow}>
        <Text style={styles.title}>
          {isEventCancelled
            ? "Event Dibatalkan · Status Refund"
            : "Status Pengembalian Dana"}
        </Text>
        {refund ? (
          <View
            style={[
              styles.badge,
              { backgroundColor: st.bg, borderColor: st.border },
            ]}
          >
            <Text style={[styles.badgeText, { color: st.text }]}>
              {st.label}
            </Text>
          </View>
        ) : null}
      </View>

      {!refund ? (
        <Text style={styles.descText}>
          Event telah dibatalkan oleh penyelenggara. Order yang sudah lunas
          diproses melalui pencatatan pengembalian dana.
        </Text>
      ) : (
        <View style={styles.rows}>
          <Text style={styles.metaText}>
            Nominal:{" "}
            <Text style={styles.boldText}>
              {formatRupiah(refund.total_refund_amount)}
            </Text>{" "}
            ({getRefundChannelLabel(refund.refund_channel)})
          </Text>

          <Text style={styles.codeText}>Kode Refund: {refund.refund_key}</Text>

          {refund.reason ? (
            <Text style={styles.metaText}>Alasan: {refund.reason}</Text>
          ) : null}

          {refund.midtrans_refund_id ? (
            <Text style={styles.refText}>
              Midtrans Refund ID: {refund.midtrans_refund_id}
            </Text>
          ) : refund.manual_reference ? (
            <Text style={styles.refText}>
              Referensi Manual: {refund.manual_reference}
            </Text>
          ) : null}

          <Text style={styles.timeText}>
            {refund.processed_at
              ? `Selesai diproses: ${formatDateTime(refund.processed_at)}`
              : `Diajukan: ${formatDateTime(refund.requested_at)}`}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: FastTixColors.dangerBg,
    borderWidth: 1,
    borderColor: FastTixColors.dangerBorder,
    borderRadius: 14,
    padding: 13,
    gap: 8,
  },
  boxCompact: {
    borderRadius: 10,
    padding: 10,
    gap: 6,
  },
  topRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  title: {
    fontSize: 12.5,
    fontWeight: "800",
    color: FastTixColors.dangerText,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: "700",
  },
  descText: {
    fontSize: 11.5,
    color: FastTixColors.dangerText,
    lineHeight: 17,
  },
  rows: {
    gap: 4,
  },
  metaText: {
    fontSize: 11.5,
    color: FastTixColors.textSecondary,
    lineHeight: 16,
  },
  boldText: {
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  codeText: {
    fontSize: 11,
    fontWeight: "600",
    color: FastTixColors.textMuted,
  },
  refText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: FastTixColors.successText,
  },
  timeText: {
    fontSize: 10.5,
    color: FastTixColors.textMuted,
    marginTop: 2,
  },
});
