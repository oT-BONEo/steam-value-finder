import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fetchSteamWithRetry, parallelWithLimit, _setJitterFn, _setTimeoutMs } from "@/lib/steamApi";

describe("fetchSteamWithRetry", () => {
  beforeEach(() => {
    // Deterministic: no jitter
    _setJitterFn(() => 0);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    _setJitterFn(() => Math.random() * 1000);
  });

  it("404 -> exakt 1 Fetch-Aufruf (kein Retry)", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(new Response("Not Found", { status: 404 }));

    await expect(
      fetchSteamWithRetry("https://api.example.com/test")
    ).rejects.toThrow("HTTP 404");

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("429 -> Retry, dann Erfolg", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(
        new Response("Too Many Requests", {
          status: 429,
          headers: { "Retry-After": "0" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), { status: 200 })
      );

    const result = await fetchSteamWithRetry("https://api.example.com/test");
    expect(result).toEqual({ success: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("503 -> Retry, dann Erfolg", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(
        new Response("Service Unavailable", { status: 503 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: "ok" }), { status: 200 })
      );

    const result = await fetchSteamWithRetry("https://api.example.com/test");
    expect(result).toEqual({ data: "ok" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("Netzwerkfehler -> Retry, dann Erfolg", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ recovered: true }), { status: 200 })
      );

    const result = await fetchSteamWithRetry("https://api.example.com/test");
    expect(result).toEqual({ recovered: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("Timeout -> Retry, dann Erfolg", async () => {
    // Reduce timeout to 50ms so the test runs fast without fake timers
    _setTimeoutMs(50);

    let callCount = 0;
    const fetchMock = vi.spyOn(global, "fetch").mockImplementation((_url, options?) => {
      callCount++;
      return new Promise((resolve, reject) => {
        const signal = options?.signal as AbortSignal | undefined;
        if (signal?.aborted) {
          reject(new DOMException("Aborted", "AbortError"));
          return;
        }
        const onAbort = () => reject(new DOMException("Aborted", "AbortError"));
        signal?.addEventListener("abort", onAbort);

        if (callCount > 1) {
          signal?.removeEventListener("abort", onAbort);
          resolve(new Response(JSON.stringify({ recovered: true }), { status: 200 }));
        }
      });
    });

    const result = await fetchSteamWithRetry("https://api.example.com/test");
    expect(result).toEqual({ recovered: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    _setTimeoutMs(15_000); // restore
  });

  it("gibt bei sofortigem Erfolg korrekte JSON-Daten zurueck", async () => {
    const expectedData = { items: [{ appid: 1 }, { appid: 2 }] };
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify(expectedData), { status: 200 })
      );

    const result = await fetchSteamWithRetry("https://api.example.com/test");
    expect(result).toEqual(expectedData);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("MAX_RETRIES = 2: bei 3 Fehlern wird abgebrochen", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockRejectedValue(new TypeError("fetch failed"));

    await expect(
      fetchSteamWithRetry("https://api.example.com/test")
    ).rejects.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(3); // Initial + 2 Retries
  });

  it("500 -> Retry, dann Erfolg", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(
        new Response("Internal Server Error", { status: 500 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ recovered: true }), { status: 200 })
      );

    const result = await fetchSteamWithRetry("https://api.example.com/test");
    expect(result).toEqual({ recovered: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("502 -> Retry, dann Erfolg", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(
        new Response("Bad Gateway", { status: 502 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ recovered: true }), { status: 200 })
      );

    const result = await fetchSteamWithRetry("https://api.example.com/test");
    expect(result).toEqual({ recovered: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("504 -> Retry, dann Erfolg", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(
        new Response("Gateway Timeout", { status: 504 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ recovered: true }), { status: 200 })
      );

    const result = await fetchSteamWithRetry("https://api.example.com/test");
    expect(result).toEqual({ recovered: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("401 -> kein Retry", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(new Response("Unauthorized", { status: 401 }));

    await expect(
      fetchSteamWithRetry("https://api.example.com/test")
    ).rejects.toThrow("HTTP 401");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("403 -> kein Retry", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(new Response("Forbidden", { status: 403 }));

    await expect(
      fetchSteamWithRetry("https://api.example.com/test")
    ).rejects.toThrow("HTTP 403");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("Retry-After als HTTP-Datum wird korrekt geparst", async () => {
    const futureDate = new Date(Date.now() + 500).toUTCString();
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(
        new Response("Too Many Requests", {
          status: 429,
          headers: { "Retry-After": futureDate },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), { status: 200 })
      );

    const result = await fetchSteamWithRetry("https://api.example.com/test");
    expect(result).toEqual({ success: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("parallelWithLimit", () => {
  it("verarbeitet alle Items mit Ergebnis in korrekter Reihenfolge", async () => {
    const items = [1, 2, 3, 4, 5];
    const fn = async (item: number) => item * 2;

    const results = await parallelWithLimit(items, fn, 2);
    expect(results).toEqual([2, 4, 6, 8, 10]);
  });

  it("begrenzt die Konkurrenz korrekt", async () => {
    let concurrent = 0;
    let maxConcurrent = 0;

    const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const fn = async (item: number) => {
      concurrent++;
      maxConcurrent = Math.max(maxConcurrent, concurrent);
      await new Promise((r) => setTimeout(r, 10));
      concurrent--;
      return item;
    };

    await parallelWithLimit(items, fn, 3);
    expect(maxConcurrent).toBeLessThanOrEqual(3);
  });

  it("speichert Errors als Error-Objekte", async () => {
    const items = [1, 2, 3];
    const fn = async (item: number) => {
      if (item === 2) throw new Error("Boom");
      return item;
    };

    const results = await parallelWithLimit(items, fn, 5);
    expect(results[0]).toBe(1);
    expect(results[1]).toBeInstanceOf(Error);
    expect(results[2]).toBe(3);
  });
});
