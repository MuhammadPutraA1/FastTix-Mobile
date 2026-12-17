import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import CheckoutModal, { SelectableTicketLine } from "@/components/CheckoutModal";
import VenueLayoutSection from "@/components/VenueLayoutSection";
import { FastTixColors } from "@/constants/fasttix";
import { useAuth } from "@/contexts/AuthContext";
import { BackendEvent, eventService } from "@/lib/event";
import { EventTicket, eventTicketService } from "@/lib/eventTicket";
import { formatDateLong, formatEventTime, formatRupiah } from "@/lib/format";
import { getCustomerSelectableTickets } from "@/lib/ticketDisplay";

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const eventId = typeof id === "string" ? id : "";
  const { user } = useAuth();

  const [event, setEvent] = useState<BackendEvent | null>(() =>
    eventId ? eventService.getCachedById(eventId) : null
  );
  const [tickets, setTickets] = useState<EventTicket[]>(() =>
    eventId ? eventTicketService.getCachedByEventId(eventId) || [] : []
  );
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(!event);
  const [loadingTickets, setLoadingTickets] = useState(tickets.length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const loadDetail = useCallback(
    async (forceRefresh = false) => {
      if (!eventId) return;
      try {
        const [evData, ticketData] = await Promise.all([
          eventService.getById(eventId, { forceRefresh, throwOnError: true }),
          eventTicketService.getByEventId(eventId, { forceRefresh }),
        ]);
        setError(null);
        setEvent(evData);
        setTickets(ticketData);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal memuat detail konser."
        );
      } finally {
        setLoading(false);
        setLoadingTickets(false);
        setRefreshing(false);
      }
    },
    [eventId]
  );

  useEffect(() => {
    if (!eventId) return;
    let cancelled = false;
    (async () => {
      try {
        const [evData, ticketData] = await Promise.all([
          eventService.getById(eventId, { throwOnError: true }),
          eventTicketService.getByEventId(eventId),
        ]);
        if (cancelled) return;
        setError(null);
        setEvent(evData);
        setTickets(ticketData);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Gagal memuat detail konser."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setLoadingTickets(false);
          setRefreshing(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  const statusLower = (event?.status || "").trim().toLowerCase();
  const isEventPurchasable =
    Boolean(event?.penjualan_dibuka) &&
    (statusLower === "upcoming" || statusLower === "ongoing");

  const selectableTickets = useMemo(
    () => getCustomerSelectableTickets(tickets),
    [tickets]
  );

  const layoutAreas = useMemo(
    () =>
      selectableTickets.map((item) => {
        const remaining = Math.max(0, item.ticket.kuota - item.ticket.terjual);
        return {
          id: item.ticket.id,
          name: item.displayName,
          price: item.ticket.harga,
          available: isEventPurchasable && remaining > 0,
          remainingQuota: remaining,
          venueAreaName: item.ticket.venue_area?.nama_area || item.displayName,
          venueAreaType: item.venueAreaType,
        };
      }),
    [selectableTickets, isEventPurchasable]
  );

  const selectedLines: SelectableTicketLine[] = useMemo(() => {
    const lines: SelectableTicketLine[] = [];
    for (const item of selectableTickets) {
      const qty = quantities[item.ticket.id] || 0;
      if (qty > 0) {
        lines.push({
          id: item.ticket.id,
          name: item.displayName,
          price: item.ticket.harga,
          quantity: qty,
        });
      }
    }
    return lines;
  }, [selectableTickets, quantities]);

  const totalSelectedQty = selectedLines.reduce(
    (sum, item) => sum + item.quantity,
    0
  );
  const selectedSubtotal = selectedLines.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const adjustQuantity = (ticketId: number, delta: number, maxQuota: number) => {
    setQuantities((prev) => {
      const current = prev[ticketId] || 0;
      const next = Math.max(0, Math.min(maxQuota, current + delta));
      if (next === 0) {
        const copy = { ...prev };
        delete copy[ticketId];
        return copy;
      }
      return { ...prev, [ticketId]: next };
    });
  };

  const handleOpenMaps = () => {
    if (!event?.venue) return;
    const query = [
      event.venue.nama,
      event.venue.alamat,
      event.venue.kota,
      event.venue.provinsi,
    ]
      .filter(Boolean)
      .join(", ");
    if (!query) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      query
    )}`;
    void Linking.openURL(url);
  };

  const performerNames = (event?.performers || [])
    .map((p) => p.singer?.nama_penyanyi || p.band?.nama_band)
    .filter((name): name is string => Boolean(name));

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons
            name="arrow-back"
            size={20}
            color={FastTixColors.textPrimary}
          />
        </Pressable>
        <Text style={styles.topBarTitle} numberOfLines={1}>
          Detail Konser
        </Text>
        <View style={{ width: 38 }} />
      </View>

      {loading && !event ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={FastTixColors.brandBlue} />
          <Text style={styles.centerText}>Memuat detail konser...</Text>
        </View>
      ) : error && !event ? (
        <View style={styles.centerState}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            onPress={() => void loadDetail(true)}
            style={styles.retryBtn}
          >
            <Text style={styles.retryBtnText}>Coba Lagi</Text>
          </Pressable>
        </View>
      ) : event ? (
        <>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  void loadDetail(true);
                }}
                tintColor={FastTixColors.brandBlue}
              />
            }
          >
            {/* Event Poster */}
            <View style={styles.posterWrap}>
              {event.foto ? (
                <Image
                  source={{ uri: event.foto }}
                  style={styles.posterImg}
                  contentFit="cover"
                />
              ) : (
                <View style={styles.posterPlaceholder}>
                  <Ionicons
                    name="musical-notes-outline"
                    size={42}
                    color={FastTixColors.brandBlue}
                  />
                </View>
              )}
            </View>

            {/* Title & Category */}
            <View style={styles.sectionCard}>
              {event.category?.nama_kategori ? (
                <View style={styles.catBadge}>
                  <Text style={styles.catBadgeText}>
                    {event.category.nama_kategori}
                  </Text>
                </View>
              ) : null}

              <Text style={styles.eventTitle}>{event.nama_konser}</Text>

              {event.organizer?.nama_organizer ? (
                <View style={styles.orgRow}>
                  <View style={styles.orgIcon}>
                    <Text style={styles.orgIconText}>
                      {event.organizer.nama_organizer.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View>
                    <Text style={styles.orgSub}>Penyelenggara</Text>
                    <Text style={styles.orgName}>
                      {event.organizer.nama_organizer}
                    </Text>
                  </View>
                </View>
              ) : null}

              <View style={styles.metaBlock}>
                <View style={styles.metaRow}>
                  <Ionicons
                    name="calendar-outline"
                    size={16}
                    color={FastTixColors.brandBlue}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.metaLabel}>Tanggal & Waktu</Text>
                    <Text style={styles.metaValue}>
                      {formatDateLong(event.tanggal_mulai)} ·{" "}
                      {formatEventTime(event.tanggal_mulai)}
                    </Text>
                  </View>
                </View>

                <View style={styles.metaRow}>
                  <Ionicons
                    name="location-outline"
                    size={16}
                    color={FastTixColors.brandBlue}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.metaLabel}>Lokasi Venue</Text>
                    <Text style={styles.metaValue}>
                      {event.venue?.nama || "Lokasi diumumkan"}
                    </Text>
                    {event.venue ? (
                      <Text style={styles.metaSub}>
                        {[
                          event.venue.alamat,
                          event.venue.kota,
                          event.venue.provinsi,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </Text>
                    ) : null}
                  </View>
                  {event.venue ? (
                    <Pressable onPress={handleOpenMaps} style={styles.mapBtn}>
                      <Text style={styles.mapBtnText}>Maps</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            </View>

            {/* Performers Lineup */}
            {performerNames.length > 0 ? (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Lineup Penampil</Text>
                <View style={styles.performerRow}>
                  {performerNames.map((name) => (
                    <View key={name} style={styles.performerPill}>
                      <Ionicons
                        name="mic-outline"
                        size={13}
                        color={FastTixColors.brandDark}
                      />
                      <Text style={styles.performerText}>{name}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {/* Description */}
            {event.deskripsi ? (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Tentang Konser</Text>
                <Text style={styles.descText}>{event.deskripsi}</Text>
              </View>
            ) : null}

            {/* Venue Layout Section */}
            <VenueLayoutSection
              venueName={event.venue?.nama}
              layoutImageUrl={event.venue?.layout_image_url}
              areas={layoutAreas}
            />

            {/* Ticket Category & Area Selector */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Pilih Kategori & Jumlah Tiket</Text>

              {!isEventPurchasable ? (
                <View style={styles.closedBanner}>
                  <Text style={styles.closedBannerText}>
                    {statusLower === "cancelled"
                      ? "Event ini telah dibatalkan."
                      : !event.penjualan_dibuka
                      ? "Penjualan tiket saat ini sedang ditutup oleh penyelenggara."
                      : "Penjualan tiket untuk event ini belum/sudah berakhir."}
                  </Text>
                </View>
              ) : null}

              {loadingTickets && selectableTickets.length === 0 ? (
                <ActivityIndicator
                  size="small"
                  color={FastTixColors.brandBlue}
                />
              ) : selectableTickets.length === 0 ? (
                <Text style={styles.emptyTicketsText}>
                  Kategori tiket belum tersedia untuk event ini.
                </Text>
              ) : (
                <View style={styles.ticketsList}>
                  {selectableTickets.map((item) => {
                    const remaining = Math.max(
                      0,
                      item.ticket.kuota - item.ticket.terjual
                    );
                    const qty = quantities[item.ticket.id] || 0;
                    const soldOut = remaining <= 0;
                    const canSelect = isEventPurchasable && !soldOut;

                    return (
                      <View
                        key={item.ticket.id}
                        style={[
                          styles.ticketRowCard,
                          qty > 0 ? styles.ticketRowCardSelected : null,
                        ]}
                      >
                        <View style={{ flex: 1, gap: 3 }}>
                          <View style={styles.ticketHeaderRow}>
                            <Text style={styles.ticketName}>
                              {item.displayName}
                            </Text>
                            {item.venueAreaType ? (
                              <View style={styles.ticketTypeBadge}>
                                <Text style={styles.ticketTypeText}>
                                  {item.venueAreaType.toLowerCase() === "seating"
                                    ? "Seating"
                                    : "Standing"}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                          {item.venueAreaName ? (
                            <Text style={styles.ticketAreaSub}>
                              Area: {item.venueAreaName}
                            </Text>
                          ) : null}
                          {item.description ? (
                            <Text style={styles.ticketDesc}>
                              {item.description}
                            </Text>
                          ) : null}
                          <Text style={styles.ticketPrice}>
                            {formatRupiah(item.ticket.harga)}
                          </Text>
                          <Text
                            style={[
                              styles.ticketQuota,
                              soldOut ? styles.ticketSoldOut : null,
                            ]}
                          >
                            {soldOut
                              ? "Tiket Habis"
                              : `Tersisa ${remaining.toLocaleString("id-ID")} tiket`}
                          </Text>
                        </View>

                        <View style={styles.stepper}>
                          <Pressable
                            onPress={() =>
                              adjustQuantity(item.ticket.id, -1, remaining)
                            }
                            disabled={!canSelect || qty <= 0}
                            style={[
                              styles.stepBtn,
                              !canSelect || qty <= 0
                                ? styles.stepBtnDisabled
                                : null,
                            ]}
                          >
                            <Text style={styles.stepBtnText}>−</Text>
                          </Pressable>
                          <Text style={styles.qtyValue}>{qty}</Text>
                          <Pressable
                            onPress={() =>
                              adjustQuantity(item.ticket.id, 1, remaining)
                            }
                            disabled={!canSelect || qty >= remaining}
                            style={[
                              styles.stepBtn,
                              !canSelect || qty >= remaining
                                ? styles.stepBtnDisabled
                                : null,
                            ]}
                          >
                            <Text style={styles.stepBtnText}>+</Text>
                          </Pressable>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </ScrollView>

          {/* Bottom Sticky Checkout Bar */}
          <View style={styles.bottomBar}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bottomSummaryLabel}>
                {totalSelectedQty > 0
                  ? `${totalSelectedQty} tiket dipilih`
                  : "Belum ada tiket dipilih"}
              </Text>
              <Text style={styles.bottomSummaryPrice}>
                {formatRupiah(selectedSubtotal)}
              </Text>
            </View>
            <Pressable
              onPress={() => setCheckoutOpen(true)}
              disabled={totalSelectedQty <= 0 || !isEventPurchasable}
              style={[
                styles.buyBtn,
                totalSelectedQty <= 0 || !isEventPurchasable
                  ? styles.buyBtnDisabled
                  : null,
              ]}
            >
              <Text style={styles.buyBtnText}>Beli Sekarang</Text>
            </Pressable>
          </View>

          <CheckoutModal
            visible={checkoutOpen}
            eventName={event.nama_konser}
            user={user}
            selectedItems={selectedLines}
            onClose={() => setCheckoutOpen(false)}
            onOrderCreated={(order) => {
              setCheckoutOpen(false);
              setQuantities({});
              eventTicketService.clearCache(eventId);
              router.replace({
                pathname: "/orders/[id]/pay",
                params: { id: String(order.id) },
              });
            }}
          />
        </>
      ) : null}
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
    backgroundColor: "#FFFFFF",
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
    marginHorizontal: 8,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
    backgroundColor: FastTixColors.background,
  },
  centerText: {
    fontSize: 13.5,
    color: FastTixColors.textMuted,
  },
  errorText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: FastTixColors.dangerText,
    textAlign: "center",
  },
  retryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: FastTixColors.brandBlue,
  },
  retryBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  scrollContent: {
    backgroundColor: FastTixColors.background,
    padding: 16,
    paddingBottom: 28,
    gap: 14,
  },
  posterWrap: {
    height: 210,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: FastTixColors.brandSoftBlue,
    borderWidth: 1,
    borderColor: FastTixColors.border,
  },
  posterImg: {
    width: "100%",
    height: "100%",
  },
  posterPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    padding: 15,
    gap: 12,
  },
  catBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: FastTixColors.brandSoftBlue,
    borderWidth: 1,
    borderColor: FastTixColors.brandSoftBlueBorder,
  },
  catBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: FastTixColors.brandBlue,
  },
  eventTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
    lineHeight: 26,
  },
  orgRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  orgIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: FastTixColors.brandBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  orgIconText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  orgSub: {
    fontSize: 10.5,
    color: FastTixColors.textMuted,
  },
  orgName: {
    fontSize: 13.5,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  metaBlock: {
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: FastTixColors.borderLight,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  metaLabel: {
    fontSize: 11,
    color: FastTixColors.textMuted,
    fontWeight: "600",
  },
  metaValue: {
    fontSize: 13,
    fontWeight: "700",
    color: FastTixColors.textPrimary,
    marginTop: 1,
  },
  metaSub: {
    fontSize: 11.5,
    color: FastTixColors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  mapBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: FastTixColors.brandSoftBlue,
    borderWidth: 1,
    borderColor: FastTixColors.brandSoftBlueBorder,
  },
  mapBtnText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: FastTixColors.brandBlue,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  performerRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  performerPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: FastTixColors.surfaceMuted,
    borderWidth: 1,
    borderColor: FastTixColors.border,
  },
  performerText: {
    fontSize: 12,
    fontWeight: "700",
    color: FastTixColors.textPrimary,
  },
  descText: {
    fontSize: 13,
    color: FastTixColors.textSecondary,
    lineHeight: 20,
  },
  closedBanner: {
    backgroundColor: FastTixColors.warningBg,
    borderWidth: 1,
    borderColor: FastTixColors.warningBorder,
    borderRadius: 12,
    padding: 12,
  },
  closedBannerText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: FastTixColors.warningText,
  },
  emptyTicketsText: {
    fontSize: 13,
    color: FastTixColors.textMuted,
  },
  ticketsList: {
    gap: 10,
  },
  ticketRowCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    backgroundColor: FastTixColors.surfaceMuted,
  },
  ticketRowCardSelected: {
    borderColor: FastTixColors.brandBlue,
    backgroundColor: FastTixColors.brandSoftBlue,
  },
  ticketHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  ticketName: {
    fontSize: 14.5,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  ticketTypeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: FastTixColors.border,
  },
  ticketTypeText: {
    fontSize: 10,
    fontWeight: "700",
    color: FastTixColors.textSecondary,
  },
  ticketAreaSub: {
    fontSize: 11.5,
    color: FastTixColors.textSecondary,
  },
  ticketDesc: {
    fontSize: 11.5,
    color: FastTixColors.textMuted,
  },
  ticketPrice: {
    fontSize: 14,
    fontWeight: "800",
    color: FastTixColors.brandDark,
    marginTop: 2,
  },
  ticketQuota: {
    fontSize: 11,
    color: FastTixColors.textMuted,
  },
  ticketSoldOut: {
    color: FastTixColors.dangerText,
    fontWeight: "700",
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FastTixColors.brandBlue,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  stepBtnDisabled: {
    borderColor: FastTixColors.border,
    opacity: 0.45,
  },
  stepBtnText: {
    fontSize: 16,
    fontWeight: "800",
    color: FastTixColors.brandBlue,
  },
  qtyValue: {
    minWidth: 22,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  bottomBar: {
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: FastTixColors.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  bottomSummaryLabel: {
    fontSize: 11.5,
    color: FastTixColors.textMuted,
  },
  bottomSummaryPrice: {
    fontSize: 16,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  buyBtn: {
    paddingHorizontal: 20,
    height: 46,
    borderRadius: 12,
    backgroundColor: FastTixColors.brandBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  buyBtnDisabled: {
    opacity: 0.45,
  },
  buyBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
});
