import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import FastTixLogo from "@/components/FastTixLogo";
import UserAvatar from "@/components/UserAvatar";
import { FastTixColors } from "@/constants/fasttix";
import { useAuth } from "@/contexts/AuthContext";
import { categoryService, EventCategory } from "@/lib/category";
import { BackendEvent, eventService } from "@/lib/event";
import { formatDateLong } from "@/lib/format";

const HERO_BANNERS = [
  {
    id: "1",
    source: require("../../../assets/images/banner/fasttix-akhir-tahun.png"),
    label: "Tutup tahun di barisan depan",
  },
  {
    id: "2",
    source: require("../../../assets/images/banner/fasttix-tiket.png"),
    label: "Tiket ngebut, langsung dapat e-ticket",
  },
  {
    id: "3",
    source: require("../../../assets/images/banner/fasttix-jual.png"),
    label: "Temukan konser & festival favoritmu",
  },
];

const SCREEN_WIDTH = Dimensions.get("window").width;
const BANNER_WIDTH = Math.max(280, SCREEN_WIDTH - 32);

export default function HomeScreen() {
  const { user } = useAuth();
  const [events, setEvents] = useState<BackendEvent[]>(() =>
    eventService.getCached() || []
  );
  const [categories, setCategories] = useState<EventCategory[]>(() =>
    categoryService.getCached() || []
  );
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [loading, setLoading] = useState(events.length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeBanner, setActiveBanner] = useState(0);
  const bannerScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const loadData = useCallback(async (forceRefresh = false) => {
    try {
      const [evList, catList] = await Promise.all([
        eventService.getAll(undefined, { forceRefresh, throwOnError: true }),
        categoryService.getAll({ forceRefresh }),
      ]);
      setError(null);
      const publicEvents = evList.filter((e) => {
        const s = (e.status || "").trim().toLowerCase();
        return s !== "draft" && s !== "cancelled";
      });
      setEvents(publicEvents);
      setCategories(catList);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat daftar event dari server."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [evList, catList] = await Promise.all([
          eventService.getAll(undefined, { throwOnError: true }),
          categoryService.getAll(),
        ]);
        if (cancelled) return;
        setError(null);
        const publicEvents = evList.filter((e) => {
          const s = (e.status || "").trim().toLowerCase();
          return s !== "draft" && s !== "cancelled";
        });
        setEvents(publicEvents);
        setCategories(catList);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Gagal memuat daftar event dari server."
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
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveBanner((prev) => {
        const next = (prev + 1) % HERO_BANNERS.length;
        bannerScrollRef.current?.scrollTo({
          x: next * BANNER_WIDTH,
          animated: true,
        });
        return next;
      });
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const filteredEvents =
    selectedCategory === "All"
      ? events
      : events.filter(
          (ev) =>
            (ev.category?.nama_kategori || "").toLowerCase() ===
            selectedCategory.toLowerCase()
        );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {/* Top FastTix Blue Header */}
      <View style={styles.topHeader}>
        <FastTixLogo size="md" light />

        <View style={styles.topHeaderActions}>
          <Pressable
            onPress={() => router.push("/(tabs)/explore")}
            style={styles.searchPill}
          >
            <Ionicons name="search-outline" size={16} color="#E2E8F0" />
            <Text style={styles.searchPillText} numberOfLines={1}>
              Cari konser...
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/(tabs)/profile")}
            accessibilityLabel="Buka profil"
          >
            <UserAvatar
              name={user?.nama || user?.email}
              avatarUrl={user?.avatar_url}
              size={36}
              backgroundColor="#0F2274"
              borderColor="rgba(255,255,255,0.65)"
              borderWidth={2}
            />
          </Pressable>
        </View>
      </View>

      <FlatList
        data={filteredEvents}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadData(true);
            }}
            tintColor={FastTixColors.brandBlue}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerSections}>
            {/* Hero Banner Slider */}
            <View style={styles.sliderWrap}>
              <ScrollView
                ref={bannerScrollRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => {
                  const index = Math.round(
                    e.nativeEvent.contentOffset.x / BANNER_WIDTH
                  );
                  if (index >= 0 && index < HERO_BANNERS.length) {
                    setActiveBanner(index);
                  }
                }}
              >
                {HERO_BANNERS.map((banner) => (
                  <View key={banner.id} style={styles.bannerSlide}>
                    <Image
                      source={banner.source}
                      style={styles.bannerImg}
                      contentFit="cover"
                      transition={200}
                    />
                  </View>
                ))}
              </ScrollView>
              <View style={styles.dotsRow}>
                {HERO_BANNERS.map((banner, idx) => (
                  <View
                    key={banner.id}
                    style={[
                      styles.dot,
                      idx === activeBanner ? styles.dotActive : null,
                    ]}
                  />
                ))}
              </View>
            </View>

            {/* Quick Greeting & Shortcuts */}
            <View style={styles.welcomeRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.greetingText}>
                  Halo, {user?.nama?.split(" ")[0] || "Concertgoers"}
                </Text>
                <Text style={styles.greetingSub}>
                  Siap nonton konser apa minggu ini?
                </Text>
              </View>
              <Pressable
                onPress={() => router.push("/(tabs)/tickets")}
                style={styles.quickTicketBtn}
              >
                <Ionicons
                  name="qr-code-outline"
                  size={15}
                  color={FastTixColors.brandBlue}
                />
                <Text style={styles.quickTicketBtnText}>QR Tiket</Text>
              </Pressable>
            </View>

            {/* Category Filter Chips */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Kategori Konser</Text>
              <Pressable onPress={() => router.push("/(tabs)/explore")}>
                <Text style={styles.seeAllText}>Explore Semua →</Text>
              </Pressable>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryList}
            >
              <Pressable
                onPress={() => setSelectedCategory("All")}
                style={[
                  styles.catChip,
                  selectedCategory === "All" ? styles.catChipActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.catChipText,
                    selectedCategory === "All"
                      ? styles.catChipTextActive
                      : null,
                  ]}
                >
                  Semua
                </Text>
              </Pressable>
              {categories.map((cat) => {
                const active =
                  selectedCategory.toLowerCase() ===
                  cat.nama_kategori.toLowerCase();
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => setSelectedCategory(cat.nama_kategori)}
                    style={[
                      styles.catChip,
                      active ? styles.catChipActive : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.catChipText,
                        active ? styles.catChipTextActive : null,
                      ]}
                    >
                      {cat.nama_kategori}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                Event Terbaru ({filteredEvents.length})
              </Text>
            </View>

            {error ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{error}</Text>
                <Pressable
                  onPress={() => void loadData(true)}
                  style={styles.retryBtn}
                >
                  <Text style={styles.retryBtnText}>Coba Lagi</Text>
                </Pressable>
              </View>
            ) : null}

            {loading && filteredEvents.length === 0 ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator
                  size="large"
                  color={FastTixColors.brandBlue}
                />
                <Text style={styles.loadingText}>Memuat konser terbaru...</Text>
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => {
          const locationText = [item.venue?.nama, item.venue?.kota]
            .filter(Boolean)
            .join(", ");
          const orgName = item.organizer?.nama_organizer || "FastTix Event";
          const salesOpen = item.penjualan_dibuka !== false;

          return (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/events/[id]",
                  params: { id: String(item.id) },
                })
              }
              style={styles.eventCard}
            >
              <View style={styles.eventImageWrap}>
                {item.foto ? (
                  <Image
                    source={{ uri: item.foto }}
                    style={styles.eventImage}
                    contentFit="cover"
                    transition={200}
                  />
                ) : (
                  <View style={styles.eventImagePlaceholder}>
                    <Ionicons
                      name="musical-notes-outline"
                      size={32}
                      color={FastTixColors.brandBlue}
                    />
                  </View>
                )}
                {item.category?.nama_kategori ? (
                  <View style={styles.categoryBadge}>
                    <Text style={styles.categoryBadgeText}>
                      {item.category.nama_kategori}
                    </Text>
                  </View>
                ) : null}
                <View
                  style={[
                    styles.statusTag,
                    salesOpen ? styles.statusTagOpen : styles.statusTagClosed,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusTagText,
                      salesOpen
                        ? styles.statusTagOpenText
                        : styles.statusTagClosedText,
                    ]}
                  >
                    {salesOpen ? "Tiket Dibuka" : "Penjualan Ditutup"}
                  </Text>
                </View>
              </View>

              <View style={styles.eventBody}>
                <Text style={styles.eventDate}>
                  {formatDateLong(item.tanggal_mulai)}
                </Text>
                <Text style={styles.eventTitle} numberOfLines={2}>
                  {item.nama_konser}
                </Text>
                {item.deskripsi ? (
                  <Text style={styles.eventDesc} numberOfLines={2}>
                    {item.deskripsi}
                  </Text>
                ) : null}
                <View style={styles.eventFooter}>
                  <View style={styles.locRow}>
                    <Ionicons
                      name="location-outline"
                      size={13}
                      color={FastTixColors.textMuted}
                    />
                    <Text style={styles.locText} numberOfLines={1}>
                      {locationText || "Lokasi diumumkan"}
                    </Text>
                  </View>
                  <View style={styles.orgRow}>
                    <View style={styles.orgAvatar}>
                      <Text style={styles.orgAvatarText}>
                        {orgName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <Text style={styles.orgName} numberOfLines={1}>
                      {orgName}
                    </Text>
                  </View>
                </View>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>Belum ada event tersedia</Text>
              <Text style={styles.emptySub}>
                Coba ganti kategori filter atau tarik layar untuk memuat ulang.
              </Text>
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
    backgroundColor: FastTixColors.brandDark,
  },
  topHeader: {
    backgroundColor: FastTixColors.brandDark,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  topHeaderActions: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 10,
  },
  searchPill: {
    flex: 1,
    maxWidth: 190,
    height: 36,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  searchPillText: {
    color: "#E2E8F0",
    fontSize: 12.5,
    fontWeight: "500",
  },
  listContent: {
    backgroundColor: FastTixColors.background,
    padding: 16,
    paddingBottom: 28,
    gap: 14,
    flexGrow: 1,
  },
  headerSections: {
    gap: 14,
    marginBottom: 4,
  },
  sliderWrap: {
    gap: 8,
  },
  bannerSlide: {
    width: BANNER_WIDTH,
    aspectRatio: 1600 / 480,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: FastTixColors.brandSoftBlue,
  },
  bannerImg: {
    width: "100%",
    height: "100%",
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#CBD5E1",
  },
  dotActive: {
    width: 20,
    backgroundColor: FastTixColors.brandBlue,
  },
  welcomeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    padding: 14,
  },
  greetingText: {
    fontSize: 15,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  greetingSub: {
    fontSize: 12,
    color: FastTixColors.textMuted,
    marginTop: 2,
  },
  quickTicketBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: FastTixColors.brandSoftBlue,
    borderWidth: 1,
    borderColor: FastTixColors.brandSoftBlueBorder,
  },
  quickTicketBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: FastTixColors.brandBlue,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  seeAllText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: FastTixColors.brandBlue,
  },
  categoryList: {
    gap: 8,
    paddingRight: 8,
  },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: FastTixColors.border,
  },
  catChipActive: {
    backgroundColor: FastTixColors.brandBlue,
    borderColor: FastTixColors.brandBlue,
  },
  catChipText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: FastTixColors.textSecondary,
  },
  catChipTextActive: {
    color: "#FFFFFF",
  },
  errorBanner: {
    backgroundColor: FastTixColors.dangerBg,
    borderWidth: 1,
    borderColor: FastTixColors.dangerBorder,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  errorBannerText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: FastTixColors.dangerText,
  },
  retryBtn: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: FastTixColors.dangerText,
  },
  retryBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  loadingWrap: {
    paddingVertical: 28,
    alignItems: "center",
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: FastTixColors.textMuted,
  },
  eventCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  eventImageWrap: {
    height: 165,
    backgroundColor: FastTixColors.brandSoftBlue,
    position: "relative",
  },
  eventImage: {
    width: "100%",
    height: "100%",
  },
  eventImagePlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(15, 23, 42, 0.72)",
  },
  categoryBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  statusTag: {
    position: "absolute",
    top: 10,
    right: 10,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusTagOpen: {
    backgroundColor: FastTixColors.successBg,
    borderColor: FastTixColors.successBorder,
  },
  statusTagClosed: {
    backgroundColor: FastTixColors.dangerBg,
    borderColor: FastTixColors.dangerBorder,
  },
  statusTagText: {
    fontSize: 10.5,
    fontWeight: "700",
  },
  statusTagOpenText: {
    color: FastTixColors.successText,
  },
  statusTagClosedText: {
    color: FastTixColors.dangerText,
  },
  eventBody: {
    padding: 14,
    gap: 6,
  },
  eventDate: {
    fontSize: 11.5,
    fontWeight: "700",
    color: FastTixColors.brandBlue,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
    lineHeight: 22,
  },
  eventDesc: {
    fontSize: 12.5,
    color: FastTixColors.textSecondary,
    lineHeight: 18,
  },
  eventFooter: {
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: FastTixColors.borderLight,
    gap: 6,
  },
  locRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  locText: {
    flex: 1,
    fontSize: 12,
    color: FastTixColors.textMuted,
  },
  orgRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  orgAvatar: {
    width: 22,
    height: 22,
    borderRadius: 6,
    backgroundColor: FastTixColors.brandBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  orgAvatarText: {
    color: "#FFFFFF",
    fontSize: 10.5,
    fontWeight: "800",
  },
  orgName: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    color: FastTixColors.textPrimary,
  },
  emptyBox: {
    padding: 28,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: FastTixColors.border,
    alignItems: "center",
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: FastTixColors.textPrimary,
  },
  emptySub: {
    fontSize: 12,
    color: FastTixColors.textMuted,
    marginTop: 4,
    textAlign: "center",
  },
});
