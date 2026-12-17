import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { FastTixColors } from "@/constants/fasttix";

interface UserAvatarProps {
  name?: string | null;
  avatarUrl?: string | null;
  size?: number;
  backgroundColor?: string;
  textColor?: string;
  borderColor?: string;
  borderWidth?: number;
}

export function getUserInitial(name?: string | null): string {
  const trimmed = name?.trim() || "";
  if (!trimmed) return "U";
  return trimmed.charAt(0).toUpperCase();
}

export default function UserAvatar({
  name,
  avatarUrl,
  size = 40,
  backgroundColor = FastTixColors.brandDark,
  textColor = "#FFFFFF",
  borderColor = "#E2E8F0",
  borderWidth = 1,
}: UserAvatarProps) {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const normalizedUrl = avatarUrl?.trim() || "";
  const canShowImage = normalizedUrl.length > 0 && brokenUrl !== normalizedUrl;
  const initial = getUserInitial(name);

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor,
          borderColor,
          borderWidth,
        },
      ]}
    >
      {canShowImage ? (
        <Image
          source={{ uri: normalizedUrl }}
          style={styles.image}
          contentFit="cover"
          transition={150}
          onError={() => setBrokenUrl(normalizedUrl)}
          accessibilityLabel={name ? `Foto profil ${name}` : "Foto profil"}
        />
      ) : (
        <Text
          style={[
            styles.initialText,
            {
              color: textColor,
              fontSize: Math.max(12, Math.round(size * 0.4)),
            },
          ]}
        >
          {initial}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  initialText: {
    fontWeight: "800",
  },
});
