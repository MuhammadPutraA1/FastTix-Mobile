import type { EventTicket } from "./eventTicket";

export interface NormalizedCatArea {
  label: "CAT 1" | "CAT 2" | "CAT 3";
  rank: 1 | 2 | 3;
}

export interface CustomerTicketDisplayItem {
  ticket: EventTicket;
  displayName: string;
  description: string;
  venueAreaName?: string;
  venueAreaType?: string;
}

export function isInternalRegularCategory(categoryName?: string | null): boolean {
  const normalized = (categoryName || "").trim().toLowerCase();
  return normalized === "regular" || normalized === "reguler";
}

export function normalizeCatArea(
  areaName?: string | null
): NormalizedCatArea | null {
  const normalized = (areaName || "").trim().replace(/\s+/g, " ");
  const match = /^CAT\s*([123])$/i.exec(normalized);
  if (!match) return null;
  const rank = Number(match[1]) as 1 | 2 | 3;
  return {
    label: `CAT ${rank}` as "CAT 1" | "CAT 2" | "CAT 3",
    rank,
  };
}

function getNonRegularCategoryRank(name?: string | null): number {
  const norm = (name || "").trim().toLowerCase();
  if (norm === "vip") return 10;
  if (norm === "vvip") return 11;
  if (norm === "festival") return 12;
  return 20;
}

function getEventTicketSortRank(ticket: EventTicket): number {
  const catName = ticket.kategori?.nama_kategori;
  if (isInternalRegularCategory(catName)) {
    const catArea = normalizeCatArea(ticket.venue_area?.nama_area);
    return catArea ? catArea.rank : 4;
  }
  return getNonRegularCategoryRank(catName);
}

export function sortEventTicketsForDisplay(
  tickets: EventTicket[]
): EventTicket[] {
  return [...tickets].sort((a, b) => {
    const rankA = getEventTicketSortRank(a);
    const rankB = getEventTicketSortRank(b);
    if (rankA !== rankB) return rankA - rankB;
    return a.id - b.id;
  });
}

export function getCustomerSelectableTickets(
  tickets: EventTicket[]
): CustomerTicketDisplayItem[] {
  return sortEventTicketsForDisplay(tickets).map((ticket) => {
    const isRegular = isInternalRegularCategory(ticket.kategori?.nama_kategori);
    const catArea = normalizeCatArea(ticket.venue_area?.nama_area);

    if (isRegular) {
      const displayName = catArea
        ? catArea.label
        : ticket.venue_area?.nama_area || `Tiket #${ticket.id}`;
      return {
        ticket,
        displayName,
        description: "",
        venueAreaName: undefined,
        venueAreaType: ticket.venue_area?.tipe,
      };
    }

    const displayName =
      ticket.kategori?.nama_kategori || `Tiket #${ticket.id}`;
    const rawAreaName = ticket.venue_area?.nama_area?.trim();
    const isDuplicateAreaLabel =
      rawAreaName &&
      rawAreaName.toLowerCase() === displayName.trim().toLowerCase();

    return {
      ticket,
      displayName,
      description: ticket.kategori?.deskripsi || "",
      venueAreaName: isDuplicateAreaLabel ? undefined : rawAreaName,
      venueAreaType: ticket.venue_area?.tipe,
    };
  });
}

export function formatCustomerTicketLabel(rawName?: string | null): string {
  const trimmed = (rawName || "").trim();
  if (!trimmed) return "-";

  const combinedMatch =
    /^(?:regular|reguler)\s*[-–—|:]\s*(CAT\s*[123])$/i.exec(trimmed);
  if (combinedMatch) {
    const cat = normalizeCatArea(combinedMatch[1]);
    return cat ? cat.label : combinedMatch[1].toUpperCase();
  }

  const parts = trimmed.split(/\s*[-–—|:]\s*/);
  if (
    parts.length === 2 &&
    parts[0].trim().toLowerCase() === parts[1].trim().toLowerCase()
  ) {
    return parts[0].trim();
  }

  const directCat = normalizeCatArea(trimmed);
  if (directCat) return directCat.label;

  if (isInternalRegularCategory(trimmed)) {
    return "CAT";
  }

  return trimmed;
}
