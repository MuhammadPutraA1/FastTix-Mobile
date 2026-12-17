import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { FastTixColors } from "@/constants/fasttix";

interface FastTixLogoProps {
  size?: "sm" | "md" | "lg";
  light?: boolean;
}

export default function FastTixLogo({
  size = "md",
  light = false,
}: FastTixLogoProps) {
  const fontSize = size === "lg" ? 28 : size === "sm" ? 19 : 23;
  const textColor = light ? "#FFFFFF" : FastTixColors.brandDeep;

  return (
    <View style={styles.row}>
      <Text style={[styles.wordmark, { fontSize, color: textColor }]}>
        FastT
        <Text style={styles.amber}>i</Text>
        x
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  wordmark: {
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  amber: {
    color: FastTixColors.brandAmber,
  },
});
