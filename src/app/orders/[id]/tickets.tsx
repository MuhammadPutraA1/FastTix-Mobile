import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import RefundStatusCard from "@/components/RefundStatusCard";
import TicketPassCard from "@/components/TicketPassCard";
import { FastTixColors } from "@/constants/fasttix";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { CustomerTicket, Order, orderService } from "@/lib/order";

export default function OrderTicketsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const isValidOrderId = Number.isFinite(orderId) && orderId > 0;

  const [order, setOrder] = useState<Order | null>(null);
  const [tickets, setTickets] = useState<CustomerTicket[]>([]);
  const [loading, setLoading] = useState(isValidOrderId);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(
    isValidOrderId ? null : "ID pesanan tidak valid."
  );

  const loadOrderTickets = useCallback(async () => {
    if (!isValidOrderId) {
      return;
    }

    try {
      const fetchedOrder = await orderService.getMyOrderById(orderId);
      setError(null);
      setOrder(fetchedOrder);

      if (
        fetchedOrder.status.toLowerCase() === "paid" ||
        (fetchedOrder.status.toLowerCase() === "cancelled" &&
          (Boolean(fetchedOrder.paid_at) || Boolean(fetchedOrder.refund)))
      ) {
        const list = await orderService.getMyOrderTickets(orderId);
        setTickets(list);
      } else {
        setTickets([]);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat tiket pesanan."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isValidOrderId, orderId]);

  useEffect(() => {
    if (!isValidOrderId) return;
    let cancelled = false;
    (async () => {
      try {
        const fetchedOrder = await orderService.getMyOrderById(orderId);
        if (cancelled) return;
        setError(null);
        setOrder(fetchedOrder);

        if (
          fetchedOrder.status.toLowerCase() === "paid" ||
          (fetchedOrder.status.toLowerCase() === "cancelled" &&
            (Boolean(fetchedOrder.paid_at) || Boolean(fetchedOrder.refund)))
        ) {
          const list = await orderService.getMyOrderTickets(orderId);
          if (!cancelled) {
            setTickets(list);
          }
        } else {
          setTickets([]);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Gagal memuat tiket pesanan."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isValidOrderId, orderId]);

  const isPaid = order?.status?.toLowerCase() === "paid";
  const isPending = order?.status?.toLowerCase() === "pending";
  const isCancelledEventOrder =
    order?.status?.toLowerCase() === "cancelled" &&
    (Boolean(order?.paid_at) ||
      Boolean(order?.refund) ||
      order?.event?.status?.toLowerCase() === "cancelled");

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
        <Text style={styles.topBarTitle}>E-Ticket Pesanan</Text>
        <Pressable
          onPress={() => router.replace("/(tabs)/tickets")}
          style={styles.allBtn}
        >
          <Text style={styles.allBtnText}>Semua Tiket</Text>
        </Pressable>
      </View>

      {loading && !order ? (
        <View style={styles.centerWrap}>
          <ActivityIndicator size="large" color={FastTixColors.brandBlue} />
          <Text style={styles.centerText}>Memuat QR e-ticket...</Text>
        </View>
      ) : (
        <FlatList
          data={tickets}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadOrderTickets();
              }}
              tintColor={FastTixColors.brandBlue}
            />
          }
          ListHeaderComponent={
            <View style={styles.headerStack}>
              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {order ? (
                <View style={styles.summaryBanner}>
                  <View style={styles.bannerTop}>
                    <View
                      style={[
                        styles.statusIconWrap,
                        isPaid
                          ? styles.paidIconBg
                          : isCancelledEventOrder
                            ? styles.cancelledIconBg
                            : styles.pendingIconBg,
                      ]}
                    >
                      <Ionicons
                        name={
                          isPaid
                            ? "checkmark-circle"
                            : isCancelledEventOrder
                              ? "close-circle"
                              : "time"
                        }
                        size={22}
                        color={
                          isPaid
                            ? FastTixColors.successText
                            : isCancelledEventOrder
                              ? FastTixColors.dangerText
                              : FastTixColors.warningText
                        }
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.bannerTitle}>
                        {isPaid
                          ? "Pembayaran Berhasil"
                          : isCancelledEventOrder
                            ? "Event Dibatalkan · E-Ticket Nonaktif"
                            : isPending
                              ? "Menunggu Pembayaran"
                              : "Status Pesanan: " + order.status.toUpperCase()}
                      </Text>
                      <Text style={styles.bannerCode}>
                        {order.kode_order} · {formatRupiah(order.total_harga)}
                      </Text>
                    </View>
                  </View>

                  {order.paid_at && !isCancelledEventOrder ? (
                    <Text style={styles.bannerMeta}>
                      Terverifikasi pada {formatDateTime(order.paid_at)} ·{" "}
                      {tickets.length} tiket diterbitkan
                    </Text>
                  ) : null}

                  {order.refund ||
                  order.event?.status?.toLowerCase() === "cancelled" ? (
                    <RefundStatusCard
                      refund={order.refund}
                      eventStatus={order.event?.status}
                    />
                  ) : null}

                  {isPending ? (
                    <Pressable
                      onPress={() =>
                        router.replace({
                          pathname: "/orders/[id]/pay",
                          params: { id: String(order.id) },
                        })
                      }
                      style={styles.payNowBtn}
                    >
                      <Text style={styles.payNowBtnText}>Bayar Sekarang</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </View>
          }
          renderItem={({ item, index }) => (
            <TicketPassCard ticket={item} index={index} />
          )}
          ListEmptyComponent={
            isPaid ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>
                  Tiket sedang diproses. Tarik layar untuk memuat ulang.
                </Text>
              </View>
            ) : undefined
          }
        />
      )}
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
  allBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: FastTixColors.brandSoftBlue,
  },
  allBtnText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: FastTixColors.brandBlue,
  },
  centerWrap: {
    flex: 1,
    backgroundColor: FastTixColors.background,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  centerText: {
    fontSize: 13.5,
    color: FastTixColors.textMuted,
  },
  listContent: {
    backgroundColor: FastTixColors.background,
    padding: 16,
    paddingBottom: 28,
    gap: 14,
    flexGrow: 1,
  },
  headerStack: {
    gap: 12,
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
  summaryBanner: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    padding: 15,
    gap: 10,
  },
  bannerTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  statusIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  paidIconBg: {
    backgroundColor: FastTixColors.successBg,
  },
  cancelledIconBg: {
    backgroundColor: FastTixColors.dangerBg,
  },
  pendingIconBg: {
    backgroundColor: FastTixColors.warningBg,
  },
  bannerTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  bannerCode: {
    fontSize: 12,
    fontWeight: "600",
    color: FastTixColors.textMuted,
    marginTop: 2,
  },
  bannerMeta: {
    fontSize: 12,
    color: FastTixColors.successText,
    fontWeight: "600",
  },
  payNowBtn: {
    height: 44,
    borderRadius: 11,
    backgroundColor: FastTixColors.brandBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  payNowBtnText: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "800",
  },
  emptyCard: {
    padding: 20,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: FastTixColors.border,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 13,
    color: FastTixColors.textMuted,
    textAlign: "center",
  },
});
