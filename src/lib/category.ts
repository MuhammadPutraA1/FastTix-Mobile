import { getApiBaseUrl } from "./config";

export interface EventCategory {
  id: number;
  nama_kategori: string;
  slug: string;
  deskripsi?: string;
  created_at?: string;
  updated_at?: string;
}

interface EventCategoryListResponse {
  message: string;
  total: number;
  data: EventCategory[];
}

const CACHE_TTL_MS = 60_000;
let memoryCache: { data: EventCategory[]; timestamp: number } | null = null;
let inflightRequest: Promise<EventCategory[]> | null = null;

export const categoryService = {
  getCached(): EventCategory[] | null {
    return memoryCache?.data || null;
  },

  clearCache(): void {
    memoryCache = null;
  },

  async getAll(options?: {
    throwOnError?: boolean;
    forceRefresh?: boolean;
  }): Promise<EventCategory[]> {
    if (!options?.forceRefresh && memoryCache) {
      if (Date.now() - memoryCache.timestamp < CACHE_TTL_MS) {
        return memoryCache.data;
      }
    }

    if (!options?.forceRefresh && inflightRequest) {
      return inflightRequest;
    }

    const promise = (async () => {
      try {
        const res = await fetch(`${getApiBaseUrl()}/event-categories`);
        const json = (await res.json().catch(() => ({}))) as Partial<EventCategoryListResponse> & {
          message?: string;
        };
        if (!res.ok) {
          throw new Error(
            json.message || "Gagal mengambil daftar kategori event."
          );
        }
        const list = Array.isArray(json.data) ? json.data : [];
        memoryCache = { data: list, timestamp: Date.now() };
        return list;
      } catch (err) {
        if (options?.throwOnError) {
          throw err;
        }
        return memoryCache?.data || [];
      } finally {
        inflightRequest = null;
      }
    })();

    inflightRequest = promise;
    return promise;
  },
};
