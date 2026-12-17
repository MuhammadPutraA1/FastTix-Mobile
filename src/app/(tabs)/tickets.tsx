import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import TicketPassCard from "@/components/TicketPassCard";
import { FastTixColors } from "@/constants/fasttix";
import { CustomerTicket, orderService } from "@/lib/order";

type TicketFilter = "unused" | "used" | "all";

export default function MyTicketsScreen() {
  const [tickets, setTickets] = useState<CustomerTicket[]>([]);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [filter, setFilter] = useState<TicketFilter>("unused");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAllTickets = useCallback(async () => {
    try {
      setError(null);
      const firstPage = await orderService.getMyOrders(1, 50);
      const allOrders = [...firstPage.data];

      const totalPages = firstPage.pagination?.total_pages || 1;
      if (totalPages > 1) {
        const remaining = Array.from(
          { length: Math.min(totalPages - 1, 9) },
          (_, i) => i + 2
        );
        const batches = await Promise.all(
          remaining.map((p) => orderService.getMyOrders(p, 50))
        );
        for (const batch of batches) {
          allOrders.push(...batch.data);
        }
      }

      const pendingOnline = allOrders.filter(
        (o) =>
          o.status.toLowerCase() === "pending" &&
          (o.sales_channel || "online") === "online"
      ).length;

      const ticketOrders = allOrders.filter(
        (o) =>
          o.status.toLowerCase() === "paid" ||
          (o.status.toLowerCase() === "cancelled" &&
            (Boolean(o.paid_at) || Boolean(o.refund)))
      );
      const ticketBatches = await Promise.all(
        ticketOrders.map((o) => orderService.getMyOrderTickets(o.id))
      );

      setTickets(ticketBatches.flat());
      setPendingOrdersCount(pendingOnline);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat daftar e-ticket Anda."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void fetchAllTickets();
    }, [fetchAllTickets])
  );

  const counts = useMemo(() => {
    const unused = tickets.filter(
      (t) => t.status.trim().toLowerCase() === "valid"
    ).length;
    const used = tickets.filter(
      (t) => t.status.trim().toLowerCase() === "used"
    ).length;
    return { unused, used, all: tickets.length };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    if (filter === "unused") {
      return tickets.filter((t) => t.status.trim().toLowerCase() === "valid");
    }
    if (filter === "used") {
      return tickets.filter((t) => t.status.trim().toLowerCase() === "used");
    }
    return tickets;
  }, [tickets, filter]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Tiket Saya</Text>
          <Text style={styles.headerSub}>
            E-ticket QR untuk check-in di pintu masuk venue
          </Text>
        </View>
        <Pressable
          onPress={() => {
            setRefreshing(true);
            void fetchAllTickets();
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

      <View style={styles.filterBar}>
        {(
          [
            { key: "unused", label: `Belum Dipakai (${counts.unused})` },
            { key: "used", label: `Sudah Dipakai (${counts.used})` },
            { key: "all", label: `Semua (${counts.all})` },
          ] as const
        ).map((tab) => {
          const active = filter === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setFilter(tab.key)}
              style={[styles.filterTab, active ? styles.filterTabActive : null]}
            >
              <Text
                style={[
                  styles.filterTabText,
                  active ? styles.filterTabTextActive : null,
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={filteredTickets}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void fetchAllTickets();
            }}
            tintColor={FastTixColors.brandBlue}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerNotices}>
            {pendingOrdersCount > 0 ? (
              <Pressable
                onPress={() => router.push("/(tabs)/transactions")}
                style={styles.pendingBanner}
              >
                <Ionicons
                  name="time-outline"
                  size={18}
                  color={FastTixColors.warningText}
                />
                <Text style={styles.pendingBannerText}>
                  Ada {pendingOrdersCount} pesanan menunggu pembayaran. Ketuk
                  untuk membayar dan menerbitkan QR e-ticket.
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={FastTixColors.warningText}
                />
              </Pressable>
            ) : null}

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {loading && tickets.length === 0 ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator
                  size="large"
                  color={FastTixColors.brandBlue}
                />
                <Text style={styles.loadingText}>Memuat QR e-ticket...</Text>
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item, index }) => (
          <TicketPassCard
            ticket={item}
            index={index}
            onPressOrder={(orderId) =>
              router.push({
                pathname: "/orders/[id]/tickets",
                params: { id: String(orderId) },
              })
            }
          />
        )}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyCard}>
              <Ionicons
                name="ticket-outline"
                size={36}
                color={FastTixColors.textSubtle}
              />
              <Text style={styles.emptyTitle}>
                {filter === "unused"
                  ? "Belum ada tiket aktif"
                  : filter === "used"
                  ? "Belum ada tiket yang sudah check-in"
                  : "Anda belum memiliki tiket"}
              </Text>
              <Text style={styles.emptySub}>
                Beli tiket konser impianmu, lalu QR e-ticket akan otomatis muncul
                di sini setelah pembayaran lunas.
              </Text>
              <Pressable
                onPress={() => router.push("/(tabs)/explore")}
                style={styles.exploreBtn}
              >
                <Text style={styles.exploreBtnText}>Cari Konser</Text>
              </Pressable>
            </View>
          ) : undefined
        }
      />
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
  filterBar: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: FastTixColors.borderLight,
  },
  filterTab: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    backgroundColor: "#FFFFFF",
  },
  filterTabActive: {
    backgroundColor: FastTixColors.brandBlue,
    borderColor: FastTixColors.brandBlue,
  },
  filterTabText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: FastTixColors.textSecondary,
  },
  filterTabTextActive: {
    color: "#FFFFFF",
  },
  listContent: {
    backgroundColor: FastTixColors.background,
    padding: 16,
    paddingBottom: 28,
    gap: 14,
    flexGrow: 1,
  },
  headerNotices: {
    gap: 10,
  },
  pendingBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: FastTixColors.warningBg,
    borderWidth: 1,
    borderColor: FastTixColors.warningBorder,
    borderRadius: 14,
    padding: 12,
  },
  pendingBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: FastTixColors.warningText,
    lineHeight: 17,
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
    lineHeight: 18,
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
});
