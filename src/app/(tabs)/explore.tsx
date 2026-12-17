import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { FastTixColors } from "@/constants/fasttix";
import { categoryService, EventCategory } from "@/lib/category";
import { BackendEvent, eventService } from "@/lib/event";
import {
  eventTicketService,
  formatStartingPrice,
} from "@/lib/eventTicket";
import { formatDateLong } from "@/lib/format";

type SortOption = "soonest" | "price_asc" | "price_desc";

export default function ExploreScreen() {
  const [events, setEvents] = useState<BackendEvent[]>(() =>
    eventService.getCached() || []
  );
  const [categories, setCategories] = useState<EventCategory[]>(() =>
    categoryService.getCached() || []
  );
  const [priceMap, setPriceMap] = useState<Record<number, number | null>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedCity, setSelectedCity] = useState("All");
  const [sortBy, setSortBy] = useState<SortOption>("soonest");
  const [loading, setLoading] = useState(events.length === 0);
  const [refreshing, setRefreshing] = useState(false);

  const loadExplore = useCallback(async (forceRefresh = false) => {
    try {
      const [evList, catList] = await Promise.all([
        eventService.getAll(undefined, { forceRefresh }),
        categoryService.getAll({ forceRefresh }),
      ]);
      const activeEvents = evList.filter((e) => {
        const s = (e.status || "").trim().toLowerCase();
        return s !== "draft" && s !== "cancelled";
      });
      setEvents(activeEvents);
      setCategories(catList);

      const prices = await eventTicketService.getStartingPricesMap(
        activeEvents.map((e) => e.id)
      );
      setPriceMap(prices);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadExplore(false);
  }, [loadExplore]);

  const cities = useMemo(() => {
    const set = new Set<string>();
    for (const ev of events) {
      const kota = ev.venue?.kota?.trim();
      if (kota) set.add(kota);
    }
    return Array.from(set).sort();
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = events.filter((ev) => {
      if (
        selectedCategory !== "All" &&
        (ev.category?.nama_kategori || "").toLowerCase() !==
          selectedCategory.toLowerCase()
      ) {
        return false;
      }
      if (
        selectedCity !== "All" &&
        (ev.venue?.kota || "").toLowerCase() !== selectedCity.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const performers = (ev.performers || [])
          .map((p) => p.singer?.nama_penyanyi || p.band?.nama_band || "")
          .join(" ")
          .toLowerCase();
        const haystack = [
          ev.nama_konser,
          ev.venue?.nama,
          ev.venue?.kota,
          ev.organizer?.nama_organizer,
          performers,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "price_asc" || sortBy === "price_desc") {
        const pA = priceMap[a.id];
        const pB = priceMap[b.id];
        const valA = typeof pA === "number" ? pA : Number.MAX_SAFE_INTEGER;
        const valB = typeof pB === "number" ? pB : Number.MAX_SAFE_INTEGER;
        return sortBy === "price_asc" ? valA - valB : valB - valA;
      }
      return (
        new Date(a.tanggal_mulai).getTime() -
        new Date(b.tanggal_mulai).getTime()
      );
    });
  }, [events, searchQuery, selectedCategory, selectedCity, sortBy, priceMap]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Explore Konser</Text>
        <View style={styles.searchBar}>
          <Ionicons
            name="search-outline"
            size={18}
            color={FastTixColors.textMuted}
          />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Cari konser, artis, atau kota..."
            placeholderTextColor={FastTixColors.textSubtle}
          />
          {searchQuery.length > 0 ? (
            <Pressable onPress={() => setSearchQuery("")}>
              <Ionicons
                name="close-circle"
                size={18}
                color={FastTixColors.textSubtle}
              />
            </Pressable>
          ) : null}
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
              void loadExplore(true);
            }}
            tintColor={FastTixColors.brandBlue}
          />
        }
        ListHeaderComponent={
          <View style={styles.filterGroup}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              <Pressable
                onPress={() => setSelectedCategory("All")}
                style={[
                  styles.chip,
                  selectedCategory === "All" ? styles.chipActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    selectedCategory === "All" ? styles.chipTextActive : null,
                  ]}
                >
                  Semua Kategori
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
                    style={[styles.chip, active ? styles.chipActive : null]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active ? styles.chipTextActive : null,
                      ]}
                    >
                      {cat.nama_kategori}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              <Pressable
                onPress={() => setSelectedCity("All")}
                style={[
                  styles.chipSecondary,
                  selectedCity === "All" ? styles.chipSecondaryActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.chipSecondaryText,
                    selectedCity === "All"
                      ? styles.chipSecondaryTextActive
                      : null,
                  ]}
                >
                  Semua Kota
                </Text>
              </Pressable>
              {cities.map((city) => {
                const active = selectedCity === city;
                return (
                  <Pressable
                    key={city}
                    onPress={() => setSelectedCity(city)}
                    style={[
                      styles.chipSecondary,
                      active ? styles.chipSecondaryActive : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipSecondaryText,
                        active ? styles.chipSecondaryTextActive : null,
                      ]}
                    >
                      {city}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.sortRow}>
              <Text style={styles.resultCount}>
                Menampilkan {filteredEvents.length} konser
              </Text>
              <View style={styles.sortPills}>
                {(
                  [
                    { key: "soonest", label: "Terdekat" },
                    { key: "price_asc", label: "Termurah" },
                    { key: "price_desc", label: "Termahal" },
                  ] as const
                ).map((opt) => (
                  <Pressable
                    key={opt.key}
                    onPress={() => setSortBy(opt.key)}
                    style={[
                      styles.sortPill,
                      sortBy === opt.key ? styles.sortPillActive : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.sortPillText,
                        sortBy === opt.key ? styles.sortPillTextActive : null,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {loading && filteredEvents.length === 0 ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator
                  size="large"
                  color={FastTixColors.brandBlue}
                />
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => {
          const hasPrice = Object.prototype.hasOwnProperty.call(
            priceMap,
            item.id
          );
          const priceLabel = formatStartingPrice(
            hasPrice ? priceMap[item.id] : undefined
          );
          return (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/events/[id]",
                  params: { id: String(item.id) },
                })
              }
              style={styles.card}
            >
              <View style={styles.thumbWrap}>
                {item.foto ? (
                  <Image
                    source={{ uri: item.foto }}
                    style={styles.thumb}
                    contentFit="cover"
                  />
                ) : (
                  <View style={styles.thumbPlaceholder}>
                    <Ionicons
                      name="musical-notes-outline"
                      size={24}
                      color={FastTixColors.brandBlue}
                    />
                  </View>
                )}
              </View>

              <View style={styles.cardBody}>
                <Text style={styles.cardDate}>
                  {formatDateLong(item.tanggal_mulai)}
                </Text>
                <Text style={styles.cardTitle} numberOfLines={2}>
                  {item.nama_konser}
                </Text>
                <Text style={styles.cardVenue} numberOfLines={1}>
                  {[item.venue?.nama, item.venue?.kota]
                    .filter(Boolean)
                    .join(", ") || "Lokasi menyusul"}
                </Text>
                <View style={styles.cardPriceRow}>
                  <Text style={styles.pricePrefix}>Mulai </Text>
                  <Text style={styles.priceValue}>{priceLabel}</Text>
                </View>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>Konser tidak ditemukan</Text>
              <Text style={styles.emptySub}>
                Ubah kata kunci pencarian atau reset filter untuk melihat konser
                lainnya.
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
    backgroundColor: "#FFFFFF",
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: FastTixColors.borderLight,
    gap: 10,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  searchBar: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    backgroundColor: FastTixColors.surfaceMuted,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: FastTixColors.textPrimary,
  },
  listContent: {
    backgroundColor: FastTixColors.background,
    padding: 16,
    paddingBottom: 28,
    gap: 12,
    flexGrow: 1,
  },
  filterGroup: {
    gap: 10,
    marginBottom: 4,
  },
  chipRow: {
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    backgroundColor: "#FFFFFF",
  },
  chipActive: {
    backgroundColor: FastTixColors.brandBlue,
    borderColor: FastTixColors.brandBlue,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "700",
    color: FastTixColors.textSecondary,
  },
  chipTextActive: {
    color: "#FFFFFF",
  },
  chipSecondary: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FastTixColors.borderLight,
    backgroundColor: FastTixColors.surfaceMuted,
  },
  chipSecondaryActive: {
    backgroundColor: FastTixColors.brandSoftBlue,
    borderColor: FastTixColors.brandSoftBlueBorder,
  },
  chipSecondaryText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: FastTixColors.textMuted,
  },
  chipSecondaryTextActive: {
    color: FastTixColors.brandBlue,
    fontWeight: "700",
  },
  sortRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 2,
  },
  resultCount: {
    fontSize: 12,
    fontWeight: "600",
    color: FastTixColors.textMuted,
  },
  sortPills: {
    flexDirection: "row",
    gap: 6,
  },
  sortPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    backgroundColor: "#FFFFFF",
  },
  sortPillActive: {
    borderColor: FastTixColors.brandBlue,
    backgroundColor: FastTixColors.brandSoftBlue,
  },
  sortPillText: {
    fontSize: 11,
    fontWeight: "600",
    color: FastTixColors.textSecondary,
  },
  sortPillTextActive: {
    color: FastTixColors.brandBlue,
    fontWeight: "700",
  },
  loadingWrap: {
    paddingVertical: 28,
    alignItems: "center",
  },
  card: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    overflow: "hidden",
    padding: 10,
    gap: 12,
  },
  thumbWrap: {
    width: 102,
    height: 102,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: FastTixColors.brandSoftBlue,
  },
  thumb: {
    width: "100%",
    height: "100%",
  },
  thumbPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    flex: 1,
    justifyContent: "space-between",
    gap: 4,
  },
  cardDate: {
    fontSize: 11,
    fontWeight: "700",
    color: FastTixColors.brandBlue,
  },
  cardTitle: {
    fontSize: 14.5,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
    lineHeight: 19,
  },
  cardVenue: {
    fontSize: 12,
    color: FastTixColors.textMuted,
  },
  cardPriceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: 2,
  },
  pricePrefix: {
    fontSize: 11,
    color: FastTixColors.textMuted,
  },
  priceValue: {
    fontSize: 13.5,
    fontWeight: "800",
    color: FastTixColors.brandDark,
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
