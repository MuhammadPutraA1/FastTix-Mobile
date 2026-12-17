import { getApiBaseUrl } from "./config";

export interface TicketCategory {
  id: number;
  nama_kategori: string;
  deskripsi?: string;
}

export interface VenueArea {
  id: number;
  venue_id: number;
  nama_area: string;
  tipe: "standing" | "seating" | string;
  kapasitas: number;
}

export interface EventTicket {
  id: number;
  event_id: number;
  kategori_id: number;
  venue_area_id: number;
  harga: number;
  kuota: number;
  terjual: number;
  created_at?: string;
  updated_at?: string;
  kategori?: TicketCategory;
  venue_area?: VenueArea;
}

const CACHE_TTL_MS = 60_000;
const ticketCache = new Map<string, { data: EventTicket[]; timestamp: number }>();
const inflightList = new Map<string, Promise<EventTicket[]>>();
const inflightPrice = new Map<number, Promise<number | null>>();

export function formatStartingPrice(price: number | null | undefined): string {
  if (price === undefined) return "Memuat harga...";
  if (price === null) return "Belum tersedia";
  if (price === 0) return "Gratis";
  return `Rp${price.toLocaleString("id-ID")}`;
}

export const eventTicketService = {
  getCachedByEventId(eventId: number | string): EventTicket[] | null {
    const key = String(eventId).trim();
    if (!key) return null;
    return ticketCache.get(key)?.data || null;
  },

  clearCache(eventId?: number | string): void {
    if (eventId !== undefined) {
      ticketCache.delete(String(eventId).trim());
      return;
    }
    ticketCache.clear();
  },

  async getByEventId(
    eventId: number | string,
    options?: { throwOnError?: boolean; forceRefresh?: boolean }
  ): Promise<EventTicket[]> {
    const key = String(eventId).trim();
    if (!key) return [];

    if (!options?.forceRefresh) {
      const cached = ticketCache.get(key);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
        return cached.data;
      }
      const existing = inflightList.get(key);
      if (existing) return existing;
    }

    const promise = (async () => {
      try {
        const res = await fetch(`${getApiBaseUrl()}/events/${key}/tickets`);
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json.message || "Gagal mengambil daftar tiket event.");
        }
        const list = Array.isArray(json.data) ? (json.data as EventTicket[]) : [];
        ticketCache.set(key, { data: list, timestamp: Date.now() });
        return list;
      } catch (err) {
        if (options?.throwOnError) {
          throw err;
        }
        return ticketCache.get(key)?.data || [];
      } finally {
        inflightList.delete(key);
      }
    })();

    inflightList.set(key, promise);
    return promise;
  },

  async getStartingPrice(eventId: number): Promise<number | null> {
    const existing = inflightPrice.get(eventId);
    if (existing) return existing;

    const promise = (async () => {
      try {
        const tickets = await this.getByEventId(eventId, { forceRefresh: true });
        if (tickets.length === 0) return null;
        return tickets.reduce(
          (min, t) => (t.harga < min ? t.harga : min),
          tickets[0].harga
        );
      } finally {
        inflightPrice.delete(eventId);
      }
    })();

    inflightPrice.set(eventId, promise);
    return promise;
  },

  async getStartingPricesMap(
    eventIds: number[]
  ): Promise<Record<number, number | null>> {
    const uniqueIds = Array.from(
      new Set(eventIds.filter((id) => Number.isInteger(id) && id > 0))
    );
    if (uniqueIds.length === 0) return {};

    const results = await Promise.all(
      uniqueIds.map(async (id) => {
        const price = await this.getStartingPrice(id);
        return [id, price] as const;
      })
    );

    return Object.fromEntries(results);
  },
};
