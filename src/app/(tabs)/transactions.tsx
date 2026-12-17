import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { FastTixColors } from "@/constants/fasttix";
import { formatDateTime, formatRupiah } from "@/lib/format";
import {
  Order,
  getRefundStatusInfo,
  orderService,
} from "@/lib/order";
import { formatCustomerTicketLabel } from "@/lib/ticketDisplay";
import RefundStatusCard from "@/components/RefundStatusCard";

function getOrderBadgeStyle(status: string) {
  switch ((status || "").toLowerCase()) {
    case "paid":
      return {
        label: "Lunas",
        bg: FastTixColors.successBg,
        border: FastTixColors.successBorder,
        text: FastTixColors.successText,
      };
    case "cancelled":
    case "expired":
      return {
        label: status.toLowerCase() === "expired" ? "Kedaluwarsa" : "Dibatalkan",
        bg: FastTixColors.dangerBg,
        border: FastTixColors.dangerBorder,
        text: FastTixColors.dangerText,
      };
    default:
      return {
        label: "Menunggu Bayar",
        bg: FastTixColors.warningBg,
        border: FastTixColors.warningBorder,
        text: FastTixColors.warningText,
      };
  }
}

export default function TransactionsScreen() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const loadOrders = useCallback(async (targetPage = 1) => {
    try {
      setError(null);
      const res = await orderService.getMyOrders(targetPage, 15);
      setOrders(res.data);
      setTotalPages(Math.max(1, res.pagination.total_pages || 1));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat riwayat transaksi."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadOrders(page);
    }, [page, loadOrders])
  );

  const openOrderDetail = async (order: Order) => {
    setSelectedOrder(order);
    try {
      setLoadingDetail(true);
      const detail = await orderService.getMyOrderById(order.id);
      setSelectedOrder(detail);
    } catch {
      // Keep list summary if detail request fails temporarily.
    } finally {
      setLoadingDetail(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Riwayat Transaksi</Text>
          <Text style={styles.headerSub}>
            Pantau status pembayaran dan akses tiket pesanan Anda
          </Text>
        </View>
        <Pressable
          onPress={() => {
            setRefreshing(true);
            void loadOrders(page);
          }}
          style={styles.refreshBtn}
        >
          <Ionicons
            name="refresh-outline"
            size={18}
            color={FastTixColors.brandBlue}
          />
        </Pressable>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadOrders(page);
            }}
            tintColor={FastTixColors.brandBlue}
          />
        }
        ListHeaderComponent={
          <>
            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}
            {loading && orders.length === 0 ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator
                  size="large"
                  color={FastTixColors.brandBlue}
                />
                <Text style={styles.loadingText}>Memuat transaksi...</Text>
              </View>
            ) : null}
          </>
        }
        renderItem={({ item }) => {
          const badge = getOrderBadgeStyle(item.status);
          const isPending = item.status.toLowerCase() === "pending";
          const isPaid = item.status.toLowerCase() === "paid";
          const isCancelledWithRefund =
            item.status.toLowerCase() === "cancelled" &&
            (Boolean(item.paid_at) || Boolean(item.refund));
          const refundBadge = item.refund
            ? getRefundStatusInfo(item.refund.status)
            : null;

          return (
            <Pressable
              onPress={() => void openOrderDetail(item)}
              style={styles.orderCard}
            >
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.orderCode}>{item.kode_order}</Text>
                  <Text style={styles.orderDate}>
                    {formatDateTime(item.created_at)}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: badge.bg, borderColor: badge.border },
                  ]}
                >
                  <Text style={[styles.statusText, { color: badge.text }]}>
                    {badge.label}
                  </Text>
                </View>
              </View>

              <Text style={styles.eventTitle} numberOfLines={2}>
                {item.event?.nama_konser || "Pesanan Tiket FastTix"}
              </Text>

              {item.order_items && item.order_items.length > 0 ? (
                <Text style={styles.itemsLine} numberOfLines={1}>
                  {item.order_items
                    .map(
                      (oi) =>
                        `${formatCustomerTicketLabel(oi.nama_tiket)} ×${oi.quantity}`
                    )
                    .join(" · ")}
                </Text>
              ) : null}

              {item.event?.status?.toLowerCase() === "cancelled" ||
              refundBadge ? (
                <View style={styles.refundPillsRow}>
                  {item.event?.status?.toLowerCase() === "cancelled" ? (
                    <View
                      style={[
                        styles.miniBadge,
                        {
                          backgroundColor: FastTixColors.dangerBg,
                          borderColor: FastTixColors.dangerBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.miniBadgeText,
                          { color: FastTixColors.dangerText },
                        ]}
                      >
                        Event Dibatalkan
                      </Text>
                    </View>
                  ) : null}
                  {refundBadge ? (
                    <View
                      style={[
                        styles.miniBadge,
                        {
                          backgroundColor: refundBadge.bg,
                          borderColor: refundBadge.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.miniBadgeText,
                          { color: refundBadge.text },
                        ]}
                      >
                        Refund: {refundBadge.label}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : null}

              <View style={styles.cardBottom}>
                <View>
                  <Text style={styles.totalLabel}>Total Pembayaran</Text>
                  <Text style={styles.totalValue}>
                    {formatRupiah(item.total_harga)}
                  </Text>
                </View>

                {isPending ? (
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: "/orders/[id]/pay",
                        params: { id: String(item.id) },
                      })
                    }
                    style={styles.payBtn}
                  >
                    <Text style={styles.payBtnText}>Bayar Sekarang</Text>
                  </Pressable>
                ) : isPaid ? (
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: "/orders/[id]/tickets",
                        params: { id: String(item.id) },
                      })
                    }
                    style={styles.ticketBtn}
                  >
                    <Text style={styles.ticketBtnText}>Lihat E-Ticket</Text>
                  </Pressable>
                ) : isCancelledWithRefund ? (
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: "/orders/[id]/tickets",
                        params: { id: String(item.id) },
                      })
                    }
                    style={styles.refundBtn}
                  >
                    <Text style={styles.refundBtnText}>Info Refund</Text>
                  </Pressable>
                ) : (
                  <Text style={styles.detailLink}>Detail →</Text>
                )}
              </View>
            </Pressable>
          );
        }}
        ListFooterComponent={
          totalPages > 1 ? (
            <View style={styles.paginationRow}>
              <Pressable
                onPress={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                style={[styles.pageBtn, page <= 1 ? styles.btnDisabled : null]}
              >
                <Text style={styles.pageBtnText}>Sebelumnya</Text>
              </Pressable>
              <Text style={styles.pageInfo}>
                Hal {page} / {totalPages}
              </Text>
              <Pressable
                onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                style={[
                  styles.pageBtn,
                  page >= totalPages ? styles.btnDisabled : null,
                ]}
              >
                <Text style={styles.pageBtnText}>Berikutnya</Text>
              </Pressable>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyCard}>
              <Ionicons
                name="receipt-outline"
                size={36}
                color={FastTixColors.textSubtle}
              />
              <Text style={styles.emptyTitle}>Belum ada transaksi</Text>
              <Text style={styles.emptySub}>
                Pesanan tiket yang Anda buat akan tercatat di sini.
              </Text>
              <Pressable
                onPress={() => router.push("/(tabs)/explore")}
                style={styles.exploreBtn}
              >
                <Text style={styles.exploreBtnText}>Jelajahi Konser</Text>
              </Pressable>
            </View>
          ) : undefined
        }
      />

      {/* Order Detail Modal */}
      <Modal
        visible={selectedOrder !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedOrder(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Detail Pesanan</Text>
                <Text style={styles.modalSub}>{selectedOrder?.kode_order}</Text>
              </View>
              <Pressable
                onPress={() => setSelectedOrder(null)}
                style={styles.closeBtn}
              >
                <Ionicons
                  name="close"
                  size={20}
                  color={FastTixColors.textPrimary}
                />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody}>
              {loadingDetail ? (
                <ActivityIndicator
                  size="small"
                  color={FastTixColors.brandBlue}
                />
              ) : null}

              {selectedOrder ? (
                <>
                  <View style={styles.detailCard}>
                    <Text style={styles.detailHeading}>
                      {selectedOrder.event?.nama_konser || "Event FastTix"}
                    </Text>
                    <Text style={styles.detailMeta}>
                      Pemesan: {selectedOrder.nama_pemesan} (
                      {selectedOrder.email_pemesan})
                    </Text>
                    <Text style={styles.detailMeta}>
                      Status: {getOrderBadgeStyle(selectedOrder.status).label}
                    </Text>
                    {selectedOrder.expired_at &&
                    selectedOrder.status.toLowerCase() === "pending" ? (
                      <Text style={styles.detailMeta}>
                        Batas bayar: {formatDateTime(selectedOrder.expired_at)}
                      </Text>
                    ) : null}
                    {selectedOrder.paid_at ? (
                      <Text style={styles.detailMeta}>
                        Dibayar pada: {formatDateTime(selectedOrder.paid_at)}
                      </Text>
                    ) : null}
                  </View>

                  {selectedOrder.refund ||
                  selectedOrder.event?.status?.toLowerCase() === "cancelled" ? (
                    <RefundStatusCard
                      refund={selectedOrder.refund}
                      eventStatus={selectedOrder.event?.status}
                    />
                  ) : null}

                  <View style={styles.detailCard}>
                    <Text style={styles.sectionCap}>ITEM PESANAN</Text>
                    {(selectedOrder.order_items || []).map((oi) => (
                      <View key={oi.id} style={styles.priceRow}>
                        <Text style={styles.priceRowLabel}>
                          {formatCustomerTicketLabel(oi.nama_tiket)} ×{" "}
                          {oi.quantity}
                        </Text>
                        <Text style={styles.priceRowVal}>
                          {formatRupiah(oi.subtotal)}
                        </Text>
                      </View>
                    ))}
                    <View style={styles.divider} />
                    <View style={styles.priceRow}>
                      <Text style={styles.priceRowLabel}>Subtotal</Text>
                      <Text style={styles.priceRowVal}>
                        {formatRupiah(selectedOrder.subtotal)}
                      </Text>
                    </View>
                    <View style={styles.priceRow}>
                      <Text style={styles.priceRowLabel}>Biaya Layanan (5%)</Text>
                      <Text style={styles.priceRowVal}>
                        {formatRupiah(selectedOrder.admin_fee)}
                      </Text>
                    </View>
                    <View style={styles.priceRow}>
                      <Text style={styles.totalModalLabel}>Total</Text>
                      <Text style={styles.totalModalVal}>
                        {formatRupiah(selectedOrder.total_harga)}
                      </Text>
                    </View>
                  </View>
                </>
              ) : null}
            </ScrollView>

            {selectedOrder ? (
              <View style={styles.modalFooter}>
                {selectedOrder.status.toLowerCase() === "pending" ? (
                  <Pressable
                    onPress={() => {
                      const targetId = selectedOrder.id;
                      setSelectedOrder(null);
                      router.push({
                        pathname: "/orders/[id]/pay",
                        params: { id: String(targetId) },
                      });
                    }}
                    style={styles.modalPrimaryBtn}
                  >
                    <Text style={styles.modalPrimaryBtnText}>
                      Lanjutkan Pembayaran
                    </Text>
                  </Pressable>
                ) : selectedOrder.status.toLowerCase() === "paid" ||
                  (selectedOrder.status.toLowerCase() === "cancelled" &&
                    (Boolean(selectedOrder.paid_at) ||
                      Boolean(selectedOrder.refund))) ? (
                  <Pressable
                    onPress={() => {
                      const targetId = selectedOrder.id;
                      setSelectedOrder(null);
                      router.push({
                        pathname: "/orders/[id]/tickets",
                        params: { id: String(targetId) },
                      });
                    }}
                    style={styles.modalPrimaryBtn}
                  >
                    <Text style={styles.modalPrimaryBtnText}>
                      {selectedOrder.status.toLowerCase() === "paid"
                        ? "Buka E-Ticket & QR Check-In"
                        : "Lihat Detail Refund & Tiket"}
                    </Text>
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() => setSelectedOrder(null)}
                    style={styles.modalSecondaryBtn}
                  >
                    <Text style={styles.modalSecondaryBtnText}>Tutup</Text>
                  </Pressable>
                )}
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: FastTixColors.borderLight,
    backgroundColor: "#FFFFFF",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  headerSub: {
    fontSize: 12,
    color: FastTixColors.textMuted,
    marginTop: 2,
  },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: FastTixColors.brandSoftBlue,
    borderWidth: 1,
    borderColor: FastTixColors.brandSoftBlueBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    backgroundColor: FastTixColors.background,
    padding: 16,
    paddingBottom: 28,
    gap: 12,
    flexGrow: 1,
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
  loadingWrap: {
    paddingVertical: 32,
    alignItems: "center",
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: FastTixColors.textMuted,
  },
  orderCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    padding: 14,
    gap: 8,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  orderCode: {
    fontSize: 12.5,
    fontWeight: "800",
    color: FastTixColors.brandDark,
  },
  orderDate: {
    fontSize: 11,
    color: FastTixColors.textMuted,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  eventTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  itemsLine: {
    fontSize: 12,
    color: FastTixColors.textSecondary,
  },
  refundPillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  miniBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  miniBadgeText: {
    fontSize: 10.5,
    fontWeight: "700",
  },
  cardBottom: {
    marginTop: 4,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: FastTixColors.borderLight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  totalLabel: {
    fontSize: 10.5,
    color: FastTixColors.textMuted,
  },
  totalValue: {
    fontSize: 14.5,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  payBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: FastTixColors.brandBlue,
  },
  payBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  ticketBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: FastTixColors.successBg,
    borderWidth: 1,
    borderColor: FastTixColors.successBorder,
  },
  ticketBtnText: {
    color: FastTixColors.successText,
    fontSize: 12,
    fontWeight: "700",
  },
  refundBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: FastTixColors.dangerBg,
    borderWidth: 1,
    borderColor: FastTixColors.dangerBorder,
  },
  refundBtnText: {
    color: FastTixColors.dangerText,
    fontSize: 12,
    fontWeight: "700",
  },
  detailLink: {
    fontSize: 12.5,
    fontWeight: "700",
    color: FastTixColors.brandBlue,
  },
  paginationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  pageBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    backgroundColor: "#FFFFFF",
  },
  pageBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: FastTixColors.textPrimary,
  },
  pageInfo: {
    fontSize: 12.5,
    fontWeight: "600",
    color: FastTixColors.textMuted,
  },
  btnDisabled: {
    opacity: 0.45,
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    padding: 28,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
    marginTop: 4,
  },
  emptySub: {
    fontSize: 12.5,
    color: FastTixColors.textMuted,
    textAlign: "center",
  },
  exploreBtn: {
    marginTop: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: FastTixColors.brandBlue,
  },
  exploreBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "86%",
    overflow: "hidden",
  },
  modalHeader: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: FastTixColors.borderLight,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  modalSub: {
    fontSize: 12,
    fontWeight: "700",
    color: FastTixColors.brandBlue,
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
  modalBody: {
    padding: 20,
    gap: 14,
  },
  detailCard: {
    backgroundColor: FastTixColors.surfaceMuted,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    padding: 14,
    gap: 6,
  },
  detailHeading: {
    fontSize: 15,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
    marginBottom: 2,
  },
  detailMeta: {
    fontSize: 12.5,
    color: FastTixColors.textSecondary,
  },
  sectionCap: {
    fontSize: 10.5,
    fontWeight: "700",
    color: FastTixColors.textSubtle,
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  priceRowLabel: {
    flex: 1,
    fontSize: 12.5,
    color: FastTixColors.textSecondary,
  },
  priceRowVal: {
    fontSize: 12.5,
    fontWeight: "700",
    color: FastTixColors.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: FastTixColors.border,
    marginVertical: 4,
  },
  totalModalLabel: {
    fontSize: 14,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  totalModalVal: {
    fontSize: 15,
    fontWeight: "800",
    color: FastTixColors.brandBlue,
  },
  modalFooter: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: FastTixColors.borderLight,
  },
  modalPrimaryBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: FastTixColors.brandBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  modalPrimaryBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  modalSecondaryBtn: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  modalSecondaryBtnText: {
    color: FastTixColors.textPrimary,
    fontSize: 14,
    fontWeight: "700",
  },
});
