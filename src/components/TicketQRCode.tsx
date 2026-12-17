import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import QRCode from "qrcode";
import Svg, { Path, Rect } from "react-native-svg";
import { FastTixColors } from "@/constants/fasttix";

interface TicketQRCodeProps {
  value: string;
  size?: number;
}

export default function TicketQRCode({ value, size = 180 }: TicketQRCodeProps) {
  const normalized = (value || "").trim();

  const qrSvg = useMemo(() => {
    if (!normalized) return null;
    try {
      const qr = QRCode.create(normalized, {
        errorCorrectionLevel: "M",
      });
      const count = qr.modules.size;
      const data = qr.modules.data;
      const margin = 2;
      const total = count + margin * 2;
      let path = "";

      for (let row = 0; row < count; row++) {
        for (let col = 0; col < count; col++) {
          if (data[row * count + col]) {
            path += `M${col + margin} ${row + margin}h1v1h-1z`;
          }
        }
      }

      return { total, path };
    } catch {
      return null;
    }
  }, [normalized]);

  if (!normalized || !qrSvg) {
    return (
      <View style={[styles.fallbackBox, { width: size, height: size }]}>
        <Text style={styles.fallbackText}>QR belum tersedia</Text>
      </View>
    );
  }

  return (
    <View style={styles.frame}>
      <Svg
        width={size}
        height={size}
        viewBox={`0 0 ${qrSvg.total} ${qrSvg.total}`}
      >
        <Rect
          x="0"
          y="0"
          width={qrSvg.total}
          height={qrSvg.total}
          fill="#FFFFFF"
        />
        <Path d={qrSvg.path} fill="#0F172A" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    padding: 10,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: FastTixColors.border,
  },
  fallbackBox: {
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: FastTixColors.border,
    backgroundColor: FastTixColors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
  },
  fallbackText: {
    fontSize: 11,
    color: FastTixColors.textSubtle,
    fontWeight: "600",
    textAlign: "center",
  },
});
