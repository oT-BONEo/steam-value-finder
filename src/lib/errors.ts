export class SteamAPIError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 500,
    public readonly code: string = "STEAM_API_ERROR"
  ) {
    super(message);
    this.name = "SteamAPIError";
  }
}

export class InvalidSteamIdError extends SteamAPIError {
  constructor() {
    super(
      "Eine Steam64-ID besteht aus genau 17 Ziffern.",
      400,
      "INVALID_STEAM_ID"
    );
    this.name = "InvalidSteamIdError";
  }
}

export class WishlistPrivateError extends SteamAPIError {
  constructor() {
    super(
      "Die Wunschliste ist nicht oeffentlich erreichbar.",
      404,
      "WISHLIST_PRIVATE"
    );
    this.name = "WishlistPrivateError";
  }
}

export class WishlistEmptyError extends SteamAPIError {
  constructor() {
    super(
      "Diese oeffentliche Wunschliste enthaelt keine Spiele.",
      404,
      "WISHLIST_EMPTY"
    );
    this.name = "WishlistEmptyError";
  }
}

export class RateLimitError extends SteamAPIError {
  constructor() {
    super(
      "Steam begrenzt gerade die Anzahl der Anfragen. Versuche es spaeter erneut.",
      429,
      "RATE_LIMIT"
    );
    this.name = "RateLimitError";
  }
}

export class SteamUnavailableError extends SteamAPIError {
  constructor() {
    super(
      "Die Steam-Daten konnten momentan nicht geladen werden.",
      503,
      "STEAM_UNAVAILABLE"
    );
    this.name = "SteamUnavailableError";
  }
}

export function errorToResponse(error: unknown): Response {
  if (error instanceof SteamAPIError) {
    return Response.json(
      { error: error.message, code: error.code },
      { status: error.statusCode }
    );
  }
  if (error instanceof Error) {
    return Response.json(
      { error: "Ein unerwarteter Fehler ist aufgetreten.", code: "UNKNOWN_ERROR" },
      { status: 500 }
    );
  }
  return Response.json(
    { error: "Ein unerwarteter Fehler ist aufgetreten.", code: "UNKNOWN_ERROR" },
    { status: 500 }
  );
}
