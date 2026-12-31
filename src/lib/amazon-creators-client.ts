import { AMAZON_TAG_ES } from "@/lib/amazon";

export const AMAZON_PRODUCTS_ENDPOINT =
  "https://ehwjvuhbimqakvzqbvvg.supabase.co/functions/v1/amazon-products";

export interface AmazonLiveItem {
  asin: string;
  country: string;
  partner_tag: string;
  marketplace: string;
  title: string | null;
  detail_page_url: string | null;
  image_large_url: string | null;
  image_medium_url: string | null;
  price_amount: number | null;
  price_currency: string | null;
  price_display: string | null;
  savings_amount: number | null;
  savings_percentage: number | null;
  list_price_display: string | null;
  availability_type: string | null;
  availability_message: string | null;
  is_buy_box_winner: boolean | null;
  merchant_name: string | null;
  in_stock: boolean;
  is_out_of_stock: boolean;
  fetched_at: string;
  expires_at?: string;
}

export interface AmazonVariation {
  asin: string;
  title: string | null;
  label: string;
  attributes: Record<string, string>;
  detail_page_url: string;
  image_url: string | null;
  price_amount: number | null;
  price_display: string | null;
  savings_percentage: number | null;
  list_price_display: string | null;
  in_stock: boolean;
  is_out_of_stock: boolean;
}

export interface AmazonBundleRequest {
  asins?: string[];
  search_queries?: string[];
  variation_asin?: string;
  country?: "ES" | "US";
  partner_tag?: string;
}

export interface AmazonBundleResponse {
  ok: boolean;
  live: boolean;
  country: string;
  partner_tag: string;
  items: Record<string, AmazonLiveItem>;
  searches: Record<string, AmazonLiveItem[]>;
  dimensions: string[];
  variations: AmazonVariation[];
  reason?: string;
}

export interface AmazonVariationsResponse {
  ok: boolean;
  live: boolean;
  asin: string;
  dimensions: string[];
  variations: AmazonVariation[];
  reason?: string;
}

export interface AmazonSearchResponse {
  ok: boolean;
  live: boolean;
  results: AmazonLiveItem[];
  reason?: string;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const ASIN_RE = /^[A-Z0-9]{10}$/;

const bundleCache = new Map<
  string,
  { expiresAt: number; data: AmazonBundleResponse }
>();
const bundleInFlight = new Map<string, Promise<AmazonBundleResponse>>();

const itemCache = new Map<string, { expiresAt: number; item: AmazonLiveItem }>();
const searchCache = new Map<
  string,
  { expiresAt: number; results: AmazonLiveItem[] }
>();
const searchInFlight = new Map<string, Promise<AmazonSearchResponse>>();

const variationsCache = new Map<
  string,
  { expiresAt: number; data: AmazonVariationsResponse }
>();
const variationsInFlight = new Map<string, Promise<AmazonVariationsResponse>>();

function normalizeAsins(asins?: string[]): string[] {
  if (!Array.isArray(asins)) return [];
  return Array.from(
    new Set(
      asins
        .map((a) => String(a || "").trim().toUpperCase())
        .filter((a) => ASIN_RE.test(a))
    )
  )
    .sort()
    .slice(0, 10);
}

function normalizeQueries(queries?: string[]): string[] {
  if (!Array.isArray(queries)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of queries) {
    const clean = String(raw || "").trim();
    if (!clean) continue;
    const lower = clean.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    out.push(clean);
    if (out.length >= 6) break;
  }
  return out;
}

function emptyBundle(
  country = "ES",
  partnerTag = AMAZON_TAG_ES,
  reason?: string
): AmazonBundleResponse {
  return {
    ok: false,
    live: false,
    country,
    partner_tag: partnerTag,
    items: {},
    searches: {},
    dimensions: [],
    variations: [],
    reason,
  };
}

/**
 * Fetches Amazon Creators API bundle (`GetItems` + up to 6 `SearchItems` + `GetVariations`)
 * with in-memory TTL caching and concurrent request deduplication.
 */
export async function fetchAmazonBundle(
  req: AmazonBundleRequest
): Promise<AmazonBundleResponse> {
  const country = req.country === "US" ? "US" : "ES";
  const partnerTag = req.partner_tag || AMAZON_TAG_ES;
  const asins = normalizeAsins(req.asins);
  const searchQueries = normalizeQueries(req.search_queries);
  const variationAsin =
    req.variation_asin && ASIN_RE.test(req.variation_asin.trim().toUpperCase())
      ? req.variation_asin.trim().toUpperCase()
      : "";

  if (asins.length === 0 && searchQueries.length === 0 && !variationAsin) {
    return emptyBundle(country, partnerTag, "empty_request");
  }

  const now = Date.now();

  // Check if everything requested is already satisfied by granular caches
  const allAsinsCached = asins.every((a) => {
    const entry = itemCache.get(`${country}:${partnerTag}:${a}`);
    return entry && entry.expiresAt > now;
  });
  const allQueriesCached = searchQueries.every((q) => {
    const entry = searchCache.get(`${country}:${partnerTag}:${q.toLowerCase()}`);
    return entry && entry.expiresAt > now;
  });
  const variationCached =
    !variationAsin ||
    (() => {
      const entry = variationsCache.get(
        `${country}:${partnerTag}:${variationAsin}`
      );
      return Boolean(entry && entry.expiresAt > now);
    })();

  if (allAsinsCached && allQueriesCached && variationCached) {
    const items: Record<string, AmazonLiveItem> = {};
    for (const a of asins) {
      const entry = itemCache.get(`${country}:${partnerTag}:${a}`);
      if (entry) items[a] = entry.item;
    }
    const searches: Record<string, AmazonLiveItem[]> = {};
    for (const q of searchQueries) {
      const entry = searchCache.get(
        `${country}:${partnerTag}:${q.toLowerCase()}`
      );
      if (entry) searches[q] = entry.results;
    }
    const varEntry = variationAsin
      ? variationsCache.get(`${country}:${partnerTag}:${variationAsin}`)
      : undefined;
    const variations = varEntry?.data.variations || [];
    const dimensions = varEntry?.data.dimensions || [];
    const hasAnyLive =
      Object.keys(items).length > 0 ||
      Object.values(searches).some((arr) => arr.length > 0) ||
      variations.length > 0;

    return {
      ok: true,
      live: hasAnyLive,
      country,
      partner_tag: partnerTag,
      items,
      searches,
      dimensions,
      variations,
    };
  }

  const key = JSON.stringify({
    c: country,
    t: partnerTag,
    a: asins,
    q: [...searchQueries].map((q) => q.toLowerCase()).sort(),
    v: variationAsin,
  });

  const cached = bundleCache.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const pending = bundleInFlight.get(key);
  if (pending) {
    return pending;
  }

  const promise = (async (): Promise<AmazonBundleResponse> => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(AMAZON_PRODUCTS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bundle",
          country,
          partner_tag: partnerTag,
          asins,
          search_queries: searchQueries,
          variation_asin: variationAsin || undefined,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!res.ok) {
        return emptyBundle(country, partnerTag, `http_${res.status}`);
      }

      const raw = (await res.json()) as Partial<AmazonBundleResponse>;
      const data: AmazonBundleResponse = {
        ok: Boolean(raw.ok),
        live: Boolean(raw.live),
        country: raw.country || country,
        partner_tag: raw.partner_tag || partnerTag,
        items: raw.items && typeof raw.items === "object" ? raw.items : {},
        searches:
          raw.searches && typeof raw.searches === "object" ? raw.searches : {},
        dimensions: Array.isArray(raw.dimensions) ? raw.dimensions : [],
        variations: Array.isArray(raw.variations) ? raw.variations : [],
        reason: raw.reason,
      };

      const expiresAt = Date.now() + CACHE_TTL_MS;
      bundleCache.set(key, { expiresAt, data });

      // Populate granular caches for cross-component sharing (inline + sidebar + showcase)
      for (const [asin, item] of Object.entries(data.items)) {
        if (item) {
          itemCache.set(`${country}:${partnerTag}:${asin.toUpperCase()}`, {
            expiresAt,
            item,
          });
        }
      }
      for (const [q, results] of Object.entries(data.searches)) {
        if (Array.isArray(results)) {
          searchCache.set(`${country}:${partnerTag}:${q.toLowerCase()}`, {
            expiresAt,
            results,
          });
          for (const item of results) {
            if (item?.asin) {
              itemCache.set(
                `${country}:${partnerTag}:${item.asin.toUpperCase()}`,
                { expiresAt, item }
              );
            }
          }
        }
      }
      if (variationAsin) {
        variationsCache.set(`${country}:${partnerTag}:${variationAsin}`, {
          expiresAt,
          data: {
            ok: data.ok,
            live: data.variations.length > 0,
            asin: variationAsin,
            dimensions: data.dimensions,
            variations: data.variations,
            reason: data.reason,
          },
        });
      }

      return data;
    } catch {
      return emptyBundle(country, partnerTag, "network_error");
    } finally {
      bundleInFlight.delete(key);
    }
  })();

  bundleInFlight.set(key, promise);
  return promise;
}

/**
 * Fetches Amazon product variations (`GetVariations`) for a given ASIN in ES.
 * Useful for oil/balm/kit sizes or dermaroller needle lengths.
 */
export async function fetchAmazonVariations(
  asin: string,
  partnerTag = AMAZON_TAG_ES
): Promise<AmazonVariationsResponse> {
  const cleanAsin = String(asin || "").trim().toUpperCase();
  if (!ASIN_RE.test(cleanAsin)) {
    return {
      ok: false,
      live: false,
      asin: cleanAsin,
      dimensions: [],
      variations: [],
      reason: "invalid_asin",
    };
  }

  const cacheKey = `ES:${partnerTag}:${cleanAsin}`;
  const now = Date.now();
  const cached = variationsCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const pending = variationsInFlight.get(cacheKey);
  if (pending) {
    return pending;
  }

  const promise = (async (): Promise<AmazonVariationsResponse> => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 7000);
      const res = await fetch(AMAZON_PRODUCTS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "variations",
          country: "ES",
          partner_tag: partnerTag,
          asin: cleanAsin,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!res.ok) {
        return {
          ok: false,
          live: false,
          asin: cleanAsin,
          dimensions: [],
          variations: [],
          reason: `http_${res.status}`,
        };
      }

      const raw = (await res.json()) as Partial<AmazonVariationsResponse>;
      const data: AmazonVariationsResponse = {
        ok: Boolean(raw.ok),
        live: Boolean(raw.live) && Array.isArray(raw.variations) && raw.variations.length > 0,
        asin: cleanAsin,
        dimensions: Array.isArray(raw.dimensions) ? raw.dimensions : [],
        variations: Array.isArray(raw.variations) ? raw.variations : [],
        reason: raw.reason,
      };
      variationsCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        data,
      });
      return data;
    } catch {
      return {
        ok: false,
        live: false,
        asin: cleanAsin,
        dimensions: [],
        variations: [],
        reason: "network_error",
      };
    } finally {
      variationsInFlight.delete(cacheKey);
    }
  })();

  variationsInFlight.set(cacheKey, promise);
  return promise;
}

/**
 * Fetches Amazon `SearchItems` results in ES (used for in-stock alternatives when an item is out of stock).
 */
export async function fetchAmazonSearch(
  keywords: string,
  limit = 3,
  partnerTag = AMAZON_TAG_ES
): Promise<AmazonSearchResponse> {
  const cleanKeywords = String(keywords || "").trim();
  if (!cleanKeywords) {
    return { ok: false, live: false, results: [], reason: "empty_keywords" };
  }

  const cacheKey = `ES:${partnerTag}:${cleanKeywords.toLowerCase()}`;
  const now = Date.now();
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return {
      ok: true,
      live: cached.results.length > 0,
      results: cached.results.slice(0, limit),
    };
  }

  const pending = searchInFlight.get(cacheKey);
  if (pending) {
    return pending;
  }

  const promise = (async (): Promise<AmazonSearchResponse> => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 7000);
      const res = await fetch(AMAZON_PRODUCTS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "search",
          country: "ES",
          partner_tag: partnerTag,
          keywords: cleanKeywords,
          limit,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!res.ok) {
        return { ok: false, live: false, results: [], reason: `http_${res.status}` };
      }

      const raw = (await res.json()) as Partial<AmazonSearchResponse>;
      const results = Array.isArray(raw.results) ? raw.results : [];
      searchCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        results,
      });
      return {
        ok: Boolean(raw.ok),
        live: Boolean(raw.live) && results.length > 0,
        results: results.slice(0, limit),
        reason: raw.reason,
      };
    } catch {
      return { ok: false, live: false, results: [], reason: "network_error" };
    } finally {
      searchInFlight.delete(cacheKey);
    }
  })();

  searchInFlight.set(cacheKey, promise);
  return promise;
}
