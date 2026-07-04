import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { get, set, clear, cacheKey, getCachedOrFetch } from "@/lib/cache";

describe("cache", () => {
  beforeEach(() => {
    clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("get / set / clear", () => {
    it("set speichert Wert und get gibt ihn zurueck", () => {
      set("test-key", { foo: "bar" }, 60);
      const result = get("test-key");
      expect(result).toEqual({ foo: "bar" });
    });

    it("get gibt undefined fuer nicht existenten Key zurueck", () => {
      const result = get("nonexistent");
      expect(result).toBeUndefined();
    });

    it("clear entfernt alle Eintraege", () => {
      set("key1", "value1", 60);
      set("key2", "value2", 60);
      clear();
      expect(get("key1")).toBeUndefined();
      expect(get("key2")).toBeUndefined();
    });

    it("get gibt niemals das Cache-Wrapper-Objekt {value, expiresAt} zurueck", () => {
      set("wrapper-test", "my-value", 60);
      const result = get("wrapper-test");
      expect(result).not.toHaveProperty("value");
      expect(result).not.toHaveProperty("expiresAt");
      expect(result).toBe("my-value");
    });
  });

  describe("cacheKey", () => {
    it("erstellt Key im Format prefix:parts (lowercase)", () => {
      const key = cacheKey("wishlist", "STEAMID");
      expect(key).toBe("wishlist:steamid");
    });

    it("kombiniert mehrere Teile mit Doppelpunkt", () => {
      const key = cacheKey("appdetails", "123", "de");
      expect(key).toBe("appdetails:123:de");
    });
  });

  describe("TTL-Ablauf", () => {
    it("gibt undefined zurueck nach Ablauf der TTL", () => {
      set("ttl-test", "data", 1); // 1 Sekunde TTL
      expect(get("ttl-test")).toBe("data");

      // TTL abgelaufen
      vi.advanceTimersByTime(1001);
      expect(get("ttl-test")).toBeUndefined();
    });

    it("gibt Wert zurueck kurz vor Ablauf", () => {
      set("ttl-edge", "data", 2);
      vi.advanceTimersByTime(1999);
      expect(get("ttl-edge")).toBe("data");
    });
  });

  describe("getCachedOrFetch", () => {
    it("ruft Fetcher beim ersten Zugriff auf", async () => {
      const fetcher = vi.fn().mockResolvedValue({ data: "fetched" });

      const result = await getCachedOrFetch("prefix", "first", 60, fetcher);

      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(result).toEqual({ data: "fetched" });
    });

    it("ruft Fetcher NICHT beim zweiten Zugriff auf (Cache-Hit)", async () => {
      const fetcher = vi.fn().mockResolvedValue({ data: "cached" });

      const r1 = await getCachedOrFetch("prefix", "second", 60, fetcher);
      const r2 = await getCachedOrFetch("prefix", "second", 60, fetcher);

      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(r1).toEqual({ data: "cached" });
      expect(r2).toEqual({ data: "cached" });
    });

    it("zweiter Zugriff liefert denselben Nutzwert (nicht {value, expiresAt})", async () => {
      const fetcher = vi.fn().mockResolvedValue({ foo: "bar" });

      await getCachedOrFetch("prefix", "value-test", 60, fetcher);
      const result = await getCachedOrFetch("prefix", "value-test", 60, fetcher);

      expect(result).toEqual({ foo: "bar" });
      expect(result).not.toHaveProperty("value");
      expect(result).not.toHaveProperty("expiresAt");
    });

    it("zweiter Zugriff liefert niemals das Cache-Wrapper-Objekt", async () => {
      const fetcher = vi.fn().mockResolvedValue("pure-value");

      await getCachedOrFetch("prefix", "wrapper-test2", 60, fetcher);
      const result = await getCachedOrFetch("prefix", "wrapper-test2", 60, fetcher);

      // Sicherstellen, dass das Ergebnis kein CacheEntry-Wrapper ist
      expect(result).not.toHaveProperty("expiresAt");
      expect(result).not.toHaveProperty("value");
      expect(typeof result).toBe("string");
      expect(result).toBe("pure-value");
    });

    it("laedt nach Ablauf der TTL neu", async () => {
      const fetcher = vi.fn().mockResolvedValueOnce({ version: 1 }).mockResolvedValueOnce({ version: 2 });

      // Erster Aufruf
      const r1 = await getCachedOrFetch("prefix", "ttl-reload", 1, fetcher);
      expect(r1).toEqual({ version: 1 });
      expect(fetcher).toHaveBeenCalledTimes(1);

      // TTL abgelaufen
      vi.advanceTimersByTime(1001);

      // Zweiter Aufruf sollte neu laden
      const r2 = await getCachedOrFetch("prefix", "ttl-reload", 1, fetcher);
      expect(r2).toEqual({ version: 2 });
      expect(fetcher).toHaveBeenCalledTimes(2);
    });

    it("verwendet korrekten Cache-Key aus Prefix und Key", async () => {
      const fetcher = vi.fn().mockResolvedValue("data");

      await getCachedOrFetch("wishlist", "12345678901234567", 60, fetcher);
      await getCachedOrFetch("wishlist", "12345678901234567", 60, fetcher);

      expect(fetcher).toHaveBeenCalledTimes(1);
    });

    it("isoliert verschiedene Prefixe voneinander", async () => {
      const fetcherA = vi.fn().mockResolvedValue("A");
      const fetcherB = vi.fn().mockResolvedValue("B");

      const rA = await getCachedOrFetch("prefix-a", "same", 60, fetcherA);
      const rB = await getCachedOrFetch("prefix-b", "same", 60, fetcherB);

      expect(rA).toBe("A");
      expect(rB).toBe("B");
      expect(fetcherA).toHaveBeenCalledTimes(1);
      expect(fetcherB).toHaveBeenCalledTimes(1);
    });
  });
});
