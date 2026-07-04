import type { SteamWishlistResponse, WishlistItem } from "@/types/steam";

/**
 * Eine oeffentliche Wishlist mit 5 normalen Spielen.
 * Repraesentiert eine typische Steam-Wunschliste.
 */
export const PUBLIC_WISHLIST_ITEMS: WishlistItem[] = [
  { appid: 730, priority: 1, dateAdded: "2024-01-15T10:00:00.000Z" },      // Counter-Strike 2
  { appid: 570, priority: 2, dateAdded: "2024-02-20T14:30:00.000Z" },       // Dota 2
  { appid: 1172470, priority: 3, dateAdded: "2024-03-10T09:00:00.000Z" },   // Apex Legends
  { appid: 892970, priority: 4, dateAdded: "2024-04-05T16:00:00.000Z" },    // Valheim
  { appid: 1245620, priority: 5, dateAdded: "2024-05-12T11:00:00.000Z" },   // Elden Ring
];

export const PUBLIC_WISHLIST_RESPONSE: { items: WishlistItem[]; count: number } = {
  items: PUBLIC_WISHLIST_ITEMS,
  count: PUBLIC_WISHLIST_ITEMS.length,
};

export const STEAM_WISHLIST_API_RESPONSE: SteamWishlistResponse = {
  response: {
    items: [
      { appid: 730, priority: 1, date_added: 1705312800 },
      { appid: 570, priority: 2, date_added: 1708438200 },
      { appid: 1172470, priority: 3, date_added: 1710056400 },
      { appid: 892970, priority: 4, date_added: 1712332800 },
      { appid: 1245620, priority: 5, date_added: 1715514000 },
    ],
  },
};
