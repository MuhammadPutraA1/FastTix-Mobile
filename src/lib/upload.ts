import type { ImagePickerAsset } from "expo-image-picker";
import type { MobileImageUploadAsset } from "./auth";

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_UPLOAD_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

function inferMimeType(asset: ImagePickerAsset): string {
  const rawMime = (asset.mimeType || "").trim().toLowerCase();
  if (rawMime === "image/jpg") return "image/jpeg";
  if (
    ALLOWED_UPLOAD_MIME_TYPES.includes(
      rawMime as (typeof ALLOWED_UPLOAD_MIME_TYPES)[number]
    )
  ) {
    return rawMime;
  }

  const candidateName = (asset.fileName || asset.uri || "").toLowerCase();
  if (candidateName.endsWith(".png")) return "image/png";
  if (candidateName.endsWith(".webp")) return "image/webp";
  if (candidateName.endsWith(".jpg") || candidateName.endsWith(".jpeg")) {
    return "image/jpeg";
  }

  return rawMime || "image/jpeg";
}

function inferExtension(mimeType: string): string {
  if (mimeType === "image/png") return ".png";
  if (mimeType === "image/webp") return ".webp";
  return ".jpg";
}

export function validateAndPrepareImageAsset(asset: ImagePickerAsset): {
  file?: MobileImageUploadAsset;
  error?: string;
} {
  if (!asset.uri) {
    return { error: "File gambar tidak ditemukan." };
  }

  const mimeType = inferMimeType(asset);
  if (
    !ALLOWED_UPLOAD_MIME_TYPES.includes(
      mimeType as (typeof ALLOWED_UPLOAD_MIME_TYPES)[number]
    )
  ) {
    return {
      error: "Format file tidak didukung. Gunakan gambar JPEG, PNG, atau WebP.",
    };
  }

  if (typeof asset.fileSize === "number") {
    if (asset.fileSize <= 0) {
      return { error: "File gambar tidak boleh kosong." };
    }
    if (asset.fileSize > MAX_UPLOAD_SIZE_BYTES) {
      return { error: "Ukuran foto maksimal 5 MB." };
    }
  }

  const rawName = asset.fileName?.trim();
  const ext = inferExtension(mimeType);
  const name = rawName && rawName.includes(".") ? rawName : `avatar-${Date.now()}${ext}`;

  return {
    file: {
      uri: asset.uri,
      name,
      type: mimeType,
    },
  };
}
