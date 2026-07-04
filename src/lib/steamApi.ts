let DEFAULT_TIMEOUT_MS = 15_000;
const MAX_RETRIES = 2;
const MAX_CONCURRENCY = 5;

/** Test-only: override the timeout duration */
export function _setTimeoutMs(ms: number): void {
  DEFAULT_TIMEOUT_MS = ms;
}

/** Error that must NEVER be retried (normal 4xx client errors) */
class NonRetryableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NonRetryableError";
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Exported for tests only – deterministic jitter */
export let _jitterFn = () => Math.random() * 1000;
export function _setJitterFn(fn: () => number): void {
  _jitterFn = fn;
}

function backoff(attempt: number): number {
  return Math.pow(2, attempt) * 1000 + _jitterFn();
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

function isClientError(status: number): boolean {
  return status >= 400 && status < 500 && status !== 429;
}

function isNetworkError(error: unknown): boolean {
  return (
    error instanceof TypeError &&
    (error.message.includes("fetch") || error.message.includes("network"))
  );
}

/**
 * Parse Retry-After header value.
 * Supports: seconds (integer) and HTTP-date (RFC 7231).
 * Falls back to the provided defaultMs on invalid values.
 */
function parseRetryAfter(value: string | null, defaultMs: number): number {
  if (!value) return defaultMs;

  // Try seconds (plain integer)
  const seconds = parseInt(value, 10);
  if (!isNaN(seconds) && String(seconds) === value.trim()) {
    return seconds * 1000;
  }

  // Try HTTP-date
  const dateMs = Date.parse(value);
  if (!isNaN(dateMs)) {
    const delay = dateMs - Date.now();
    return delay > 0 ? delay : defaultMs;
  }

  return defaultMs;
}

export async function fetchSteamWithRetry<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          ...options?.headers,
        },
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        return (await response.json()) as T;
      }

      // Normal 4xx (except 429) → NEVER retry, throw immediately
      if (isClientError(response.status)) {
        const text = await response.text().catch(() => "");
        throw new NonRetryableError(`HTTP ${response.status}: ${text.slice(0, 200)}`);
      }

      // Retryable status → retry if attempts remain
      if (isRetryableStatus(response.status) && attempt < MAX_RETRIES) {
        const delayMs =
          response.status === 429
            ? parseRetryAfter(response.headers.get("Retry-After"), backoff(attempt))
            : backoff(attempt);
        await sleep(delayMs);
        continue;
      }

      // Unrecognized error status → do not retry
      const text = await response.text().catch(() => "");
      throw new NonRetryableError(`HTTP ${response.status}: ${text.slice(0, 200)}`);
    } catch (error) {
      clearTimeout(timeoutId);

      // NonRetryableError must never be retried
      if (error instanceof NonRetryableError) {
        throw error;
      }

      // AbortError (timeout) → retry
      const errMsg = error instanceof Error ? error.message : String(error);
      if (/aborted/i.test(errMsg)) {
        if (attempt < MAX_RETRIES) {
          await sleep(backoff(attempt));
          continue;
        }
        throw new Error(`Timeout after ${DEFAULT_TIMEOUT_MS}ms`);
      }

      // Network errors → retry
      if (isNetworkError(error) && attempt < MAX_RETRIES) {
        await sleep(backoff(attempt));
        continue;
      }

      // Everything else → throw (do not retry unknown errors)
      throw error instanceof Error ? error : new Error(String(error));
    }
  }

  // Should never reach here – all paths above either return or throw
  throw new Error("fetchSteamWithRetry exhausted all retries");
}

export async function parallelWithLimit<T, R>(
  items: T[],
  fn: (item: T) => Promise<R>,
  limit: number = MAX_CONCURRENCY
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let index = 0;

  async function worker(): Promise<void> {
    while (index < items.length) {
      const currentIndex = index++;
      try {
        results[currentIndex] = await fn(items[currentIndex]);
      } catch (error) {
        results[currentIndex] = error as R;
      }
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => worker());
  await Promise.all(workers);

  return results;
}
