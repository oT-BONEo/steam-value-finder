/**
 * Simuliert einen 429 Rate-Limited Fehler mit anschliessendem Erfolg.
 * Wird im steamApi.test.ts verwendet, um Retry-Logik zu testen.
 */
export const RATE_LIMITED_RESPONSE = {
  status: 429,
  headers: {
    "Retry-After": "1",
  },
  body: "Too Many Requests",
};

/**
 * Erfolgreiche Antwort nach Rate-Limit.
 */
export const RATE_LIMITED_SUCCESS_RESPONSE = {
  status: 200,
  body: JSON.stringify({ appid: 730, name: "Counter-Strike 2", success: true }),
};

/**
 * Appdetails mit 429 auf erstem Request, dann Erfolg.
 * Simuliert das Verhalten fuer die Tests.
 */
export const RATE_LIMITED_SEQUENCE = [
  { status: 429, headers: { "Retry-After": "1" }, body: "Too Many Requests" },
  { status: 200, body: JSON.stringify({ "730": { success: true, data: { name: "Counter-Strike 2", steam_appid: 730, type: "game", is_free: true, short_description: "A shooter game.", developers: ["Valve"], publishers: ["Valve"], categories: [], genres: [], platforms: { windows: true, mac: false, linux: false }, release_date: { coming_soon: false, date: "27. Sep. 2023" } } } }) },
];
