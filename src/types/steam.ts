// Zentrales Datenmodell fuer Steam Value Finder
// NIEMALS aendern ohne alle abhaengigen Module zu pruefen

export type SteamCategory = {
  id: number;
  description: string;
};

export type SteamGenre = {
  id: string;
  description: string;
};

export type SteamGame = {
  appid: number;
  name: string;
  type: "game" | "dlc" | "demo" | "software" | "unknown";

  storeUrl: string;
  imageUrl: string | null;
  shortDescription: string | null;

  wishlistPriority: number;
  dateAdded: string | null;

  isFree: boolean;
  currentPriceCents: number | null;
  originalPriceCents: number | null;
  discountPercent: number;
  currency: string | null;
  hasKnownPrice: boolean;

  releaseDateText: string | null;
  releaseTimestamp: number | null;
  comingSoon: boolean;
  earlyAccess: boolean;

  genres: SteamGenre[];
  categories: SteamCategory[];

  developers: string[];
  publishers: string[];

  reviewPercent: number | null;
  reviewCount: number | null;
  reviewLabel: string | null;
  metacritic: number | null;

  platforms: {
    windows: boolean;
    mac: boolean;
    linux: boolean;
  };

  fetchStatus: "ok" | "partial" | "failed";
  fetchedAt: string;
};

export type WishlistItem = {
  appid: number;
  priority: number;
  dateAdded: string | null;
};

export type AdditionalCostType = "one-time" | "monthly";

export interface AdditionalCost {
  id: string;
  label: string;
  amount: number; // in Cent
  type: AdditionalCostType;
}

export interface MonthlyCostSettings {
  hoursPerPlayDay: number;
  playDaysPerWeek: number;
  billingMode: "full-months" | "prorated";
}

export type GameUserSettings = {
  manualHours: number | null;
  additionalCosts: number; // Legacy - Summe fuer Abwaertskompatibilitaet
  additionalCostItems: AdditionalCost[];
  monthlyCostSettings: MonthlyCostSettings | null;
  assumedPrice: number | null;
  note: string;
};

export type ValueClass = "godlike" | "good" | "below_target" | "free" | "unknown";

export type PlaytimeProfile = "focused" | "normal" | "completionist";

export type ConfidenceLevel = "high" | "medium" | "low";

export type ShortlistEntry = {
  appid: number;
  note: string;
  addedAt: string;
};

export interface CostBreakdown {
  basePriceCents: number;
  oneTimeCostsCents: number;
  monthlyRateCents: number;
  monthlyTotalCents: number;
  calendarDays: number;
  exactMonths: number;
  billedMonths: number;
  billingMode: "full-months" | "prorated" | null;
}

export type ScoredGame = SteamGame & {
  userSettings: GameUserSettings;
  estimatedHours: number;
  estimatedHoursMin: number;
  estimatedHoursMax: number;
  effectivePriceCents: number;
  costPerHour: number | null;
  valueClass: ValueClass;
  valueLabel: string;
  reasoning: string;
  confidence: ConfidenceLevel;
  usedProfile: PlaytimeProfile;
  costBreakdown: CostBreakdown;
};

// Steam API Raw Response Types
export type SteamWishlistResponse = {
  response?: {
    items?: Array<{
      appid: number;
      priority: number;
      date_added: number;
    }>;
  };
};

export type SteamAppDetailsResponse = {
  [appid: string]: {
    success: boolean;
    data?: {
      type: string;
      name: string;
      steam_appid: number;
      required_age: number;
      is_free: boolean;
      detailed_description: string;
      about_the_game: string;
      short_description: string;
      header_image: string;
      developers: string[];
      publishers: string[];
      categories: Array<{ id: number; description: string }>;
      genres: Array<{ id: string; description: string }>;
      platforms: { windows: boolean; mac: boolean; linux: boolean };
      metacritic?: { score: number };
      release_date: { coming_soon: boolean; date: string };
      price_overview?: {
        currency: string;
        initial: number;
        final: number;
        discount_percent: number;
        final_formatted: string;
      };
    };
  };
};

export type SteamReviewsResponse = {
  success: number;
  query_summary?: {
    total_positive: number;
    total_negative: number;
    total_reviews: number;
    review_score: number;
    review_score_desc: string;
  };
};

// Filter Types
export type PriceRange = {
  min: number;
  max: number;
};

export type ActiveFilters = {
  priceRange: PriceRange | null;
  genres: string[];
  modes: string[];
  status: string[];
  minRating: number | null;
  minReviewCount: number | null;
  showDiscountedOnly: boolean;
  showFreeGames: boolean;
  showUnknownPrice: boolean;
  showDLC: boolean;
  showDemos: boolean;
  showHidden: boolean;
};

export type SortOption =
  | "best_value"
  | "lowest_cost_per_hour"
  | "highest_rating"
  | "highest_review_count"
  | "biggest_discount"
  | "price_asc"
  | "price_desc"
  | "newest_release"
  | "recently_added"
  | "oldest_added";
