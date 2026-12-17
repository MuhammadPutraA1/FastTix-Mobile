import React, { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { FastTixColors } from "@/constants/fasttix";
import { formatRupiah } from "@/lib/format";

export interface VenueLayoutAreaItem {
  id: number | string;
  name: string;
  price: number;
  available: boolean;
  remainingQuota?: number;
  venueAreaName?: string;
  venueAreaType?: string;
}

interface VenueLayoutSectionProps {
  venueName?: string;
  layoutImageUrl?: string | null;
  areas: VenueLayoutAreaItem[];
}

export default function VenueLayoutSection({
  venueName,
  layoutImageUrl,
  areas,
}: VenueLayoutSectionProps) {
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);

  const normalizedUrl = layoutImageUrl?.trim() || "";
  const hasLayoutImage =
    normalizedUrl.length > 0 && brokenUrl !== normalizedUrl;

  const hasSeating = areas.some(
    (a) => (a.venueAreaType || "").trim().toLowerCase() === "seating"
  );

  const openZoom = () => {
    setZoomScale(1);
    setIsZoomOpen(true);
  };

  return (
    <>
      <View style={styles.card}>
        <View style={styles.header}>
          <View style={styles.headerTextCol}>
            <Text style={styles.title}>Denah Venue & Area Tiket</Text>
            <Text style={styles.subtitle}>
              {venueName
                ? `Tata letak area ${venueName} sebelum memilih tiket.`
                : "Lihat tata letak area venue sebelum memilih tiket."}
            </Text>
          </View>
          {hasLayoutImage ? (
            <Pressable onPress={openZoom} style={styles.zoomBtn}>
              <Ionicons
                name="search-outline"
                size={14}
                color={FastTixColors.brandBlue}
              />
              <Text style={styles.zoomBtnText}>Perbesar Denah</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.body}>
          {hasLayoutImage ? (
            <Pressable
              onPress={openZoom}
              style={styles.imageCard}
              accessibilityRole="button"
              accessibilityLabel="Perbesar denah venue"
            >
              <Image
                source={{ uri: normalizedUrl }}
                style={styles.layoutImage}
                contentFit="contain"
                onError={() => setBrokenUrl(normalizedUrl)}
              />
              <View style={styles.imageFooter}>
                <Text style={styles.imageHint}>
                  Ketuk gambar untuk memperbesar denah
                </Text>
                {hasSeating ? (
                  <Text style={styles.autoSeatNote}>
                    Kursi seating dialokasikan otomatis
                  </Text>
                ) : null}
              </View>
            </Pressable>
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>Denah venue belum tersedia</Text>
              <Text style={styles.emptySub}>
                Anda tetap dapat memilih area tiket yang tersedia di bawah ini.
              </Text>
            </View>
          )}

          {areas.length > 0 ? (
            <View style={styles.areaListWrap}>
              <Text style={styles.areaHeading}>
                AREA TIKET TERSEDIA ({areas.length})
              </Text>
              <View style={styles.areaGrid}>
                {areas.map((area) => {
                  const isSeating =
                    (area.venueAreaType || "").toLowerCase() === "seating";
                  const soldOut =
                    !area.available ||
                    (typeof area.remainingQuota === "number" &&
                      area.remainingQuota <= 0);
                  return (
                    <View
                      key={String(area.id)}
                      style={[
                        styles.areaItem,
                        soldOut ? styles.areaItemSoldOut : null,
                      ]}
                    >
                      <View style={styles.areaItemTop}>
                        <Text style={styles.areaName} numberOfLines={1}>
                          {area.venueAreaName || area.name}
                        </Text>
                        <View
                          style={[
                            styles.typePill,
                            isSeating ? styles.typeSeating : styles.typeStanding,
                          ]}
                        >
                          <Text
                            style={[
                              styles.typePillText,
                              isSeating
                                ? styles.typeSeatingText
                                : styles.typeStandingText,
                            ]}
                          >
                            {isSeating ? "Seating" : "Standing"}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.areaItemBottom}>
                        <Text style={styles.areaQuota}>
                          {soldOut
                            ? "Tiket habis"
                            : typeof area.remainingQuota === "number"
                            ? `Tersisa ${area.remainingQuota.toLocaleString("id-ID")} tiket`
                            : "Tersedia"}
                        </Text>
                        <Text style={styles.areaPrice}>
                          {formatRupiah(area.price)}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>
      </View>

      <Modal
        visible={isZoomOpen && hasLayoutImage}
        transparent
        animationType="fade"
        onRequestClose={() => setIsZoomOpen(false)}
      >
        <View style={styles.zoomModalContainer}>
          <View style={styles.zoomModalBar}>
            <View style={{ flex: 1 }}>
              <Text style={styles.zoomModalTitle} numberOfLines={1}>
                {venueName ? `Denah ${venueName}` : "Denah Venue"}
              </Text>
              <Text style={styles.zoomModalPercent}>
                Zoom {Math.round(zoomScale * 100)}%
              </Text>
            </View>
            <View style={styles.zoomControls}>
              <Pressable
                onPress={() =>
                  setZoomScale((prev) => Math.max(1, +(prev - 0.5).toFixed(1)))
                }
                style={styles.zoomCtrlBtn}
              >
                <Text style={styles.zoomCtrlText}>-</Text>
              </Pressable>
              <Pressable
                onPress={() => setZoomScale(1)}
                style={styles.zoomCtrlBtn}
              >
                <Text style={styles.zoomCtrlText}>Reset</Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  setZoomScale((prev) => Math.min(3, +(prev + 0.5).toFixed(1)))
                }
                style={styles.zoomCtrlBtn}
              >
                <Text style={styles.zoomCtrlText}>+</Text>
              </Pressable>
              <Pressable
                onPress={() => setIsZoomOpen(false)}
                style={styles.zoomCloseBtn}
              >
                <Text style={styles.zoomCloseBtnText}>Tutup</Text>
              </Pressable>
            </View>
          </View>

          <ScrollView
            style={styles.zoomScroll}
            contentContainerStyle={styles.zoomScrollContent}
            horizontal
            showsHorizontalScrollIndicator
          >
            <ScrollView
              contentContainerStyle={styles.zoomInnerScroll}
              showsVerticalScrollIndicator
            >
              <Image
                source={{ uri: normalizedUrl }}
                style={{
                  width: 340 * zoomScale,
                  height: 360 * zoomScale,
                }}
                contentFit="contain"
              />
            </ScrollView>
          </ScrollView>
        </View>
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
  },
  header: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: FastTixColors.borderLight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  headerTextCol: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  subtitle: {
    fontSize: 11.5,
    color: FastTixColors.textMuted,
    marginTop: 2,
  },
  zoomBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    backgroundColor: FastTixColors.surfaceMuted,
  },
  zoomBtnText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: FastTixColors.textPrimary,
  },
  body: {
    padding: 14,
    gap: 14,
  },
  imageCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    backgroundColor: FastTixColors.surfaceMuted,
    overflow: "hidden",
  },
  layoutImage: {
    width: "100%",
    height: 220,
    backgroundColor: "#F8FAFC",
  },
  imageFooter: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: FastTixColors.surface,
    borderTopWidth: 1,
    borderTopColor: FastTixColors.borderLight,
    gap: 2,
  },
  imageHint: {
    fontSize: 11,
    color: FastTixColors.textMuted,
  },
  autoSeatNote: {
    fontSize: 11,
    fontWeight: "700",
    color: FastTixColors.brandBlue,
  },
  emptyBox: {
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: FastTixColors.border,
    backgroundColor: FastTixColors.surfaceMuted,
    padding: 16,
    alignItems: "center",
  },
  emptyTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: FastTixColors.textSecondary,
  },
  emptySub: {
    fontSize: 11.5,
    color: FastTixColors.textMuted,
    marginTop: 4,
    textAlign: "center",
  },
  areaListWrap: {
    gap: 8,
  },
  areaHeading: {
    fontSize: 11,
    fontWeight: "700",
    color: FastTixColors.textSubtle,
    letterSpacing: 0.5,
  },
  areaGrid: {
    gap: 8,
  },
  areaItem: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    backgroundColor: FastTixColors.surfaceMuted,
    padding: 11,
    gap: 6,
  },
  areaItemSoldOut: {
    opacity: 0.65,
  },
  areaItemTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  areaName: {
    flex: 1,
    fontSize: 13,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  typePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  typeSeating: {
    backgroundColor: FastTixColors.brandSoftBlue,
    borderColor: FastTixColors.brandSoftBlueBorder,
  },
  typeStanding: {
    backgroundColor: FastTixColors.warningBg,
    borderColor: FastTixColors.warningBorder,
  },
  typePillText: {
    fontSize: 10,
    fontWeight: "700",
  },
  typeSeatingText: {
    color: FastTixColors.brandBlue,
  },
  typeStandingText: {
    color: FastTixColors.warningText,
  },
  areaItemBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  areaQuota: {
    fontSize: 11.5,
    color: FastTixColors.textMuted,
  },
  areaPrice: {
    fontSize: 13,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  zoomModalContainer: {
    flex: 1,
    backgroundColor: "#0F172A",
    paddingTop: 42,
  },
  zoomModalBar: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  zoomModalTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: FastTixColors.textPrimary,
  },
  zoomModalPercent: {
    fontSize: 11,
    color: FastTixColors.textMuted,
  },
  zoomControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  zoomCtrlBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: FastTixColors.border,
    backgroundColor: FastTixColors.surfaceMuted,
  },
  zoomCtrlText: {
    fontSize: 12,
    fontWeight: "700",
    color: FastTixColors.textPrimary,
  },
  zoomCloseBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: FastTixColors.textPrimary,
  },
  zoomCloseBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  zoomScroll: {
    flex: 1,
    backgroundColor: "#F1F5F9",
  },
  zoomScrollContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  zoomInnerScroll: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
