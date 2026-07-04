/**
 * Zentrale Export-Datei fuer alle Test-Fixtures.
 * Ermoeglicht einfache Imports in Tests.
 */

// Basis-Fixtures
export {
  PUBLIC_WISHLIST_ITEMS,
  PUBLIC_WISHLIST_RESPONSE,
  STEAM_WISHLIST_API_RESPONSE,
} from "./wishlist";

export {
  APPDETAILS_SUCCESS,
  getAppDetailsGames,
} from "./appdetails";

export {
  REVIEWS_730,
  REVIEWS_570,
  REVIEWS_1172470,
  REVIEWS_892970,
  REVIEWS_1245620,
  ALL_REVIEWS_RESPONSE,
  REVIEWS_MAP,
} from "./reviews";

// Spezial-Fixtures
export {
  F2P_APPDETAILS,
  F2P_REVIEWS,
  F2P_WISHLIST_ITEM,
} from "./freeToPlay";

export {
  DLC_APPDETAILS,
  DLC_REVIEWS,
  DLC_WISHLIST_ITEM,
} from "./dlc";

export {
  DEMO_APPDETAILS,
  DEMO_REVIEWS,
  DEMO_WISHLIST_ITEM,
} from "./demo";

export {
  EARLY_ACCESS_APPDETAILS,
  EARLY_ACCESS_REVIEWS,
  EARLY_ACCESS_WISHLIST_ITEM,
} from "./earlyAccess";

export {
  FAILED_APP_APPDETAILS,
  FAILED_APP_REVIEWS,
  FAILED_APP_WISHLIST_ITEM,
  FAILED_APP_NORMALIZED,
} from "./failedApp";

export {
  RATE_LIMITED_RESPONSE,
  RATE_LIMITED_SUCCESS_RESPONSE,
  RATE_LIMITED_SEQUENCE,
} from "./rateLimited";
