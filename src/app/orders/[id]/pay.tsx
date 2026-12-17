import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import { FastTixColors } from "@/constants/fasttix";
import { formatCountdown, formatDateTime, formatRupiah } from "@/lib/format";
import { Order, orderService, PayOrderData } from "@/lib/order";
import { formatCustomerTicketLabel } from "@/lib/ticketDisplay";

export default function OrderPaymentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const isValidOrderId = Number.isFinite(orderId) && orderId > 0;

  const [order, setOrder] = useState<Order | null>(null);
  const [payData, setPayData] = useState<PayOrderData | null>(null);
  const [loadingOrder, setLoadingOrder] = useState(isValidOrderId);
  const [initiatingPay, setInitiatingPay] = useState(false);
  const [syncingStatus, setSyncingStatus] = useState(false);
  const [webViewOpen, setWebViewOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [error, setError] = useState<string | null>(
    isValidOrderId ? null : "ID pesanan tidak valid."
  );
  const [notice, setNotice] = useState<string | null>(null);

  const goToTickets = useCallback(() => {
    router.replace({
      pathname: "/orders/[id]/tickets",
      params: { id: String(orderId) },
    });
  }, [orderId]);

  const fetchOrder = useCallback(
    async (silent = false): Promise<Order | null> => {
      if (!isValidOrderId) {
        return null;
      }
      try {
        const fetched = await orderService.getMyOrderById(orderId);
        setOrder(fetched);
        if (!silent) setError(null);
        if (fetched.status.toLowerCase() === "paid") {
          goToTickets();
        }
        return fetched;
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof Error
              ? err.message
              : "Gagal memuat detail pembayaran."
          );
        }
        return null;
      } finally {
        setLoadingOrder(false);
      }
    },
    [isValidOrderId, orderId, goToTickets]
  );

  useEffect(() => {
    if (!isValidOrderId) return;
    let cancelled = false;
    (async () => {
      try {
        const fetched = await orderService.getMyOrderById(orderId);
        if (cancelled) return;
        setOrder(fetched);
        setError(null);
        if (fetched.status.toLowerCase() === "paid") {
          goToTickets();
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Gagal memuat detail pembayaran."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingOrder(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isValidOrderId, orderId, goToTickets]);

  useEffect(() => {
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const syncPaymentStatus = useCallback(
    async (silent = false) => {
      try {
        setSyncingStatus(true);
        setError(null);
        if (!silent) setNotice(null);

        const syncRes = await orderService.syncPayment(orderId);
        if (syncRes.data?.order_status?.toLowerCase() === "paid") {
          setWebViewOpen(false);
          goToTickets();
          return;
        }

        const latest = await fetchOrder(true);
        if (latest && latest.status.toLowerCase() === "pending" && !silent) {
          setNotice(
            "Pembayaran masih pending di Midtrans. Selesaikan pembayaran lalu ketuk Cek Status beberapa detik lagi."
          );
        }
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof Error
              ? err.message
              : "Gagal memeriksa status pembayaran ke Midtrans."
          );
        }
      } finally {
        setSyncingStatus(false);
      }
    },
    [orderId, fetchOrder, goToTickets]
  );

  const handleOpenMidtrans = async () => {
    try {
      setInitiatingPay(true);
      setError(null);
      setNotice(null);
      const payment = payData || (await orderService.payOrder(orderId)).data;
      setPayData(payment);
      if (payment?.redirect_url) {
        setWebViewOpen(true);
      } else {
        setError("URL pembayaran Midtrans tidak tersedia.");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memulai transaksi Midtrans Snap."
      );
    } finally {
      setInitiatingPay(false);
    }
  };

  const handleOpenExternalBrowser = async () => {
    try {
      setInitiatingPay(true);
      setError(null);
      const payment = payData || (await orderService.payOrder(orderId)).data;
      setPayData(payment);
      if (payment?.redirect_url) {
        await WebBrowser.openBrowserAsync(payment.redirect_url);
        await syncPaymentStatus(true);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal membuka browser pembayaran Midtrans."
      );
    } finally {
      setInitiatingPay(false);
    }
  };

  const expiredAtMs = order?.expired_at
    ? new Date(order.expired_at).getTime()
    : 0;
  const remainingMs =
    expiredAtMs > 0 ? Math.max(0, expiredAtMs - nowMs) : 0;
  const isPending = order?.status?.toLowerCase() === "pending";
  const isExpiredOrCancelled =
    order?.status?.toLowerCase() === "expired" ||
    order?.status?.toLowerCase() === "cancelled" ||
    (isPending && expiredAtMs > 0 && remainingMs <= 0);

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
        <Text style={styles.topBarTitle}>Pembayaran Pesanan</Text>
        <View style={{ width: 38 }} />
      </View>

      {loadingOrder && !order ? (
        <View style={styles.centerWrap}>
          <ActivityIndicator size="large" color={FastTixColors.brandBlue} />
          <Text style={styles.centerText}>Memuat ringkasan pembayaran...</Text>
        </View>
      ) : !order ? (
        <View style={styles.centerWrap}>
          <Text style={styles.errorText}>
            {error || "Pesanan tidak ditemukan."}
          </Text>
          <Pressable
            onPress={() => router.replace("/(tabs)/transactions")}
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryBtnText}>Lihat Transaksi</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Countdown Banner */}
          {isPending && !isExpiredOrCancelled ? (
            <View style={styles.timerCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.timerLabel}>Selesaikan pembayaran dalam</Text>
                <Text style={styles.timerSub}>
                  Batas akhir: {formatDateTime(order.expired_at)}
                </Text>
              </View>
              <View style={styles.countdownBadge}>
                <Text style={styles.countdownText}>
                  {formatCountdown(remainingMs)}
                </Text>
              </View>
            </View>
          ) : null}

          {isExpiredOrCancelled ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>
                Pesanan ini telah{" "}
                {order.status.toLowerCase() === "cancelled"
                  ? "dibatalkan"
                  : "kedaluwarsa"}
                . Silakan buat pesanan baru dari halaman konser.
              </Text>
            </View>
          ) : null}

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {notice ? (
            <View style={styles.noticeBox}>
              <Text style={styles.noticeText}>{notice}</Text>
            </View>
          ) : null}

          {/* Order Summary Card */}
          <View style={styles.card}>
            <View style={styles.codeHeader}>
              <Text style={styles.kodeOrder}>{order.kode_order}</Text>
              <View style={styles.statusChip}>
                <Text style={styles.statusChipText}>
                  {order.status.toUpperCase()}
                </Text>
              </View>
            </View>

            <Text style={styles.concertTitle}>
              {order.event?.nama_konser || "Pesanan Tiket FastTix"}
            </Text>
            {order.venue?.nama ? (
              <Text style={styles.venueSub}>
                {order.venue.nama}
                {order.venue.kota ? `, ${order.venue.kota}` : ""}
              </Text>
            ) : null}

            <View style={styles.divider} />

            {(order.order_items || []).map((item) => (
              <View key={item.id} style={styles.rowBetween}>
                <Text style={styles.itemText}>
                  {formatCustomerTicketLabel(item.nama_tiket)} × {item.quantity}
                </Text>
                <Text style={styles.itemVal}>
                  {formatRupiah(item.subtotal)}
                </Text>
              </View>
            ))}

            <View style={styles.divider} />

            <View style={styles.rowBetween}>
              <Text style={styles.feeLabel}>Subtotal</Text>
              <Text style={styles.feeVal}>{formatRupiah(order.subtotal)}</Text>
            </View>
            <View style={styles.rowBetween}>
              <Text style={styles.feeLabel}>Biaya Layanan (5%)</Text>
              <Text style={styles.feeVal}>{formatRupiah(order.admin_fee)}</Text>
            </View>
            <View style={styles.rowBetween}>
              <Text style={styles.totalLabel}>Total Tagihan</Text>
              <Text style={styles.totalVal}>
                {formatRupiah(order.total_harga)}
              </Text>
            </View>
          </View>

          {/* Payment Actions */}
          {isPending && !isExpiredOrCancelled ? (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>Metode Pembayaran Midtrans</Text>
              <Text style={styles.helperCopy}>
                Pilih QRIS, Virtual Account, atau e-Wallet melalui halaman
                pembayaran aman Midtrans Snap. Setelah selesai membayar, tekan
                Cek Status untuk menerbitkan QR E-Ticket Anda.
              </Text>

              <Pressable
                onPress={handleOpenMidtrans}
                disabled={initiatingPay}
                style={[
                  styles.primaryBtn,
                  initiatingPay ? styles.btnDisabled : null,
                ]}
              >
                {initiatingPay ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    Bayar Sekarang (Midtrans)
                  </Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => void syncPaymentStatus(false)}
                disabled={syncingStatus}
                style={[
                  styles.secondaryBtn,
                  syncingStatus ? styles.btnDisabled : null,
                ]}
              >
                {syncingStatus ? (
                  <ActivityIndicator
                    color={FastTixColors.brandBlue}
                    size="small"
                  />
                ) : (
                  <Text style={styles.secondaryBtnText}>
                    Cek Status Pembayaran & Terbitkan Tiket
                  </Text>
                )}
              </Pressable>

              <Pressable
                onPress={handleOpenExternalBrowser}
                disabled={initiatingPay}
                style={styles.textActionBtn}
              >
                <Text style={styles.textActionLabel}>
                  Atau buka halaman pembayaran di browser HP
                </Text>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>
      )}

      {/* Midtrans Snap In-App WebView Modal */}
      <Modal
        visible={webViewOpen && Boolean(payData?.redirect_url)}
        animationType="slide"
        onRequestClose={() => {
          setWebViewOpen(false);
          void syncPaymentStatus(true);
        }}
      >
        <SafeAreaView style={styles.webViewSafe} edges={["top", "bottom"]}>
          <View style={styles.webViewHeader}>
            <Pressable
              onPress={() => {
                setWebViewOpen(false);
                void syncPaymentStatus(false);
              }}
              style={styles.webViewCloseBtn}
            >
              <Ionicons
                name="close"
                size={20}
                color={FastTixColors.textPrimary}
              />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={styles.webViewTitle}>Midtrans Snap Checkout</Text>
              <Text style={styles.webViewSub}>{order?.kode_order}</Text>
            </View>
            <Pressable
              onPress={() => {
                setWebViewOpen(false);
                void syncPaymentStatus(false);
              }}
              style={styles.doneBtn}
            >
              <Text style={styles.doneBtnText}>Cek Status</Text>
            </Pressable>
          </View>

          {payData?.redirect_url ? (
            <WebView
              source={{ uri: payData.redirect_url }}
              style={{ flex: 1 }}
              startInLoadingState
              javaScriptEnabled
              domStorageEnabled
              onNavigationStateChange={(navState) => {
                const url = (navState.url || "").toLowerCase();
                if (
                  url.includes("transaction_status=settlement") ||
                  url.includes("transaction_status=capture") ||
                  url.includes("/orders/") && url.includes("/tickets")
                ) {
                  setWebViewOpen(false);
                  void syncPaymentStatus(false);
                }
              }}
            />
          ) : null}
        </SafeAreaView>
      </Modal>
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
  centerWrap: {
    flex: 1,
    backgroundColor: FastTixColors.background,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  centerText: {
    fontSize: 13.5,
    color: FastTixColors.textMuted,
  },
  scrollContent: {
    backgroundColor: FastTixColors.background,
    padding: 16,
    paddingBottom: 32,
    gap: 14,
    flexGrow: 1,
  },
  timerCard: {
    backgroundColor: FastTixColors.warningBg,
    borderWidth: 1,
    borderColor: FastTixColors.warningBorder,
    borderRadius: 16,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  timerLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: FastTixColors.warningText,
  },
  timerSub: {
    fontSize: 11.5,
    color: FastTixColors.warningText,
    marginTop: 2,
  },
  countdownBadge: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: FastTixColors.warningBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  countdownText: {
    fontSize: 16,
    fontWeight: "800",
    color: FastTixColors.warningText,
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
  noticeBox: {
    backgroundColor: FastTixColors.brandSoftBlue,
    borderWidth: 1,
    borderColor: FastTixColors.brandSoftBlueBorder,
    borderRadius: 12,
    padding: 12,
  },
  noticeText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: FastTixColors.brandDark,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    padding: 16,
    gap: 10,
  },
  codeHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  kodeOrder: {
    fontSize: 12.5,
    fontWeight: "800",
    color: FastTixColors.brandBlue,
  },
  statusChip: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: FastTixColors.surfaceMuted,
    borderWidth: 1,
    borderColor: FastTixColors.border,
  },
  statusChipText: {
    fontSize: 10.5,
    fontWeight: "800",
    color: FastTixColors.textSecondary,
  },
  concertTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  venueSub: {
    fontSize: 12.5,
    color: FastTixColors.textMuted,
  },
  divider: {
    height: 1,
    backgroundColor: FastTixColors.borderLight,
    marginVertical: 2,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  itemText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: FastTixColors.textPrimary,
  },
  itemVal: {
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
    fontSize: 14.5,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  totalVal: {
    fontSize: 16,
    fontWeight: "800",
    color: FastTixColors.brandBlue,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  helperCopy: {
    fontSize: 12.5,
    color: FastTixColors.textMuted,
    lineHeight: 18,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: FastTixColors.brandBlue,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 14.5,
    fontWeight: "800",
  },
  secondaryBtn: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FastTixColors.brandSoftBlueBorder,
    backgroundColor: FastTixColors.brandSoftBlue,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  secondaryBtnText: {
    color: FastTixColors.brandBlue,
    fontSize: 13.5,
    fontWeight: "800",
  },
  textActionBtn: {
    alignItems: "center",
    paddingVertical: 6,
  },
  textActionLabel: {
    fontSize: 12.5,
    fontWeight: "700",
    color: FastTixColors.textMuted,
    textDecorationLine: "underline",
  },
  btnDisabled: {
    opacity: 0.6,
  },
  webViewSafe: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  webViewHeader: {
    height: 56,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: FastTixColors.border,
  },
  webViewCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: FastTixColors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  webViewTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  webViewSub: {
    fontSize: 11,
    color: FastTixColors.textMuted,
  },
  doneBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: FastTixColors.brandBlue,
  },
  doneBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
});
