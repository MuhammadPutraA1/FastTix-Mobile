import { getApiBaseUrl } from "./config";
import { EventCategory } from "./category";

export interface EventVenue {
  id: number;
  nama: string;
  alamat?: string;
  kota?: string;
  provinsi?: string;
  kapasitas_total?: number;
  kapasitas?: number;
  layout_image_url?: string | null;
}

export interface EventOrganizer {
  id: number;
  nama_organizer: string;
  email?: string;
  status?: string;
}

export interface EventPerformer {
  id: number;
  event_id?: number;
  singer_id?: number;
  band_id?: number;
  singer?: {
    id?: number;
    nama_penyanyi: string;
    foto?: string;
  };
  band?: {
    id?: number;
    nama_band: string;
    foto?: string;
  };
}

export interface BackendEvent {
  id: number;
  nama_konser: string;
  deskripsi?: string;
  tanggal_mulai: string;
  tanggal_selesai?: string;
  foto?: string;
  status: string;
  penjualan_dibuka?: boolean;
  organizer_id?: number;
  venue_id?: number;
  category_id?: number;
  created_at?: string;
  updated_at?: string;
  venue?: EventVenue;
  organizer?: EventOrganizer;
  category?: EventCategory;
  performers?: EventPerformer[];
}

interface EventListResponse {
  message: string;
  total: number;
  data: BackendEvent[];
}

interface EventDetailResponse {
  message: string;
  data: BackendEvent;
}

const CACHE_TTL_MS = 60_000;
const listCache = new Map<string, { data: BackendEvent[]; timestamp: number }>();
const detailCache = new Map<string, { data: BackendEvent; timestamp: number }>();
const inflightList = new Map<string, Promise<BackendEvent[]>>();
const inflightDetail = new Map<string, Promise<BackendEvent | null>>();

export const eventService = {
  getCached(status?: string): BackendEvent[] | null {
    const key = status ? `status:${status.toLowerCase()}` : "all";
    return listCache.get(key)?.data || null;
  },

  getCachedById(id: number | string): BackendEvent | null {
    const key = String(id).trim();
    if (!key) return null;
    const direct = detailCache.get(key)?.data;
    if (direct) return direct;
    const all = listCache.get("all")?.data;
    return all?.find((e) => String(e.id) === key) || null;
  },

  clearCache(): void {
    listCache.clear();
    detailCache.clear();
  },

  async getAll(
    status?: string,
    options?: { throwOnError?: boolean; forceRefresh?: boolean }
  ): Promise<BackendEvent[]> {
    const key = status ? `status:${status.toLowerCase()}` : "all";

    if (!options?.forceRefresh) {
      const cached = listCache.get(key);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
        return cached.data;
      }
      const existing = inflightList.get(key);
      if (existing) return existing;
    }

    const promise = (async () => {
      try {
        const query = status ? `?status=${encodeURIComponent(status)}` : "";
        const res = await fetch(`${getApiBaseUrl()}/events${query}`);
        const json = (await res.json().catch(() => ({}))) as Partial<EventListResponse> & {
          message?: string;
        };
        if (!res.ok) {
          throw new Error(json.message || "Gagal mengambil daftar event.");
        }
        const list = Array.isArray(json.data) ? json.data : [];
        listCache.set(key, { data: list, timestamp: Date.now() });
        return list;
      } catch (err) {
        if (options?.throwOnError) {
          throw err;
        }
        return listCache.get(key)?.data || [];
      } finally {
        inflightList.delete(key);
      }
    })();

    inflightList.set(key, promise);
    return promise;
  },

  async getById(
    id: number | string,
    options?: { forceRefresh?: boolean; throwOnError?: boolean }
  ): Promise<BackendEvent | null> {
    const key = String(id).trim();
    if (!key) return null;

    if (!options?.forceRefresh) {
      const cached = detailCache.get(key);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
        return cached.data;
      }
      const existing = inflightDetail.get(key);
      if (existing) return existing;
    }

    const promise = (async () => {
      try {
        const res = await fetch(`${getApiBaseUrl()}/events/${key}`);
        const json = (await res.json().catch(() => ({}))) as Partial<EventDetailResponse> & {
          message?: string;
        };
        if (!res.ok) {
          throw new Error(json.message || "Event tidak ditemukan.");
        }
        const detail = json.data || null;
        if (detail) {
          detailCache.set(key, { data: detail, timestamp: Date.now() });
        }
        return detail;
      } catch (err) {
        if (options?.throwOnError) {
          throw err;
        }
        return detailCache.get(key)?.data || null;
      } finally {
        inflightDetail.delete(key);
      }
    })();

    inflightDetail.set(key, promise);
    return promise;
  },
};
