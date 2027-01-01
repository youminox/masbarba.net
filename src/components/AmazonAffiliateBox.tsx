"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AMAZON_TAG_ES,
  AMAZON_TAG_US,
  AmazonProductRecommendation,
  AmazonStoreRegion,
  buildAmazonUrl,
  detectUserAmazonRegion,
} from "@/lib/amazon";
import {
  AmazonBundleResponse,
  AmazonLiveItem,
  AmazonVariation,
  fetchAmazonBundle,
  fetchAmazonSearch,
  fetchAmazonVariations,
} from "@/lib/amazon-creators-client";

interface AmazonAffiliateBoxProps {
  variant: "inline" | "showcase" | "sidebar" | "verdict" | "vs";
  sectionTitle: string;
  sectionSubtitle: string;
  products:
    | [
        AmazonProductRecommendation,
        AmazonProductRecommendation,
        AmazonProductRecommendation,
      ]
    | AmazonProductRecommendation[];
}

function CategoryIcon({
  type,
  size = "md",
}: {
  type: AmazonProductRecommendation["categoryType"];
  size?: "sm" | "md" | "lg";
}) {
  const dimClass =
    size === "sm"
      ? "h-10 w-10 rounded-lg text-base"
      : size === "lg"
        ? "h-16 w-16 rounded-2xl text-2xl"
        : "h-12 w-12 rounded-xl text-xl";

  if (type === "microneedling") {
    return (
      <div
        className={`flex ${dimClass} shrink-0 items-center justify-center bg-emerald-500/15 text-emerald-700 border border-emerald-300/60`}
      >
        <span aria-hidden>⚡</span>
      </div>
    );
  }
  if (type === "supplement") {
    return (
      <div
        className={`flex ${dimClass} shrink-0 items-center justify-center bg-amber-500/15 text-amber-700 border border-amber-300/60`}
      >
        <span aria-hidden>💊</span>
      </div>
    );
  }
  if (type === "shampoo") {
    return (
      <div
        className={`flex ${dimClass} shrink-0 items-center justify-center bg-teal-500/15 text-teal-700 border border-teal-300/60`}
      >
        <span aria-hidden>🛡️</span>
      </div>
    );
  }
  if (type === "skincare") {
    return (
      <div
        className={`flex ${dimClass} shrink-0 items-center justify-center bg-sky-500/15 text-sky-700 border border-sky-300/60`}
      >
        <span aria-hidden>🧴</span>
      </div>
    );
  }
  if (type === "applicator") {
    return (
      <div
        className={`flex ${dimClass} shrink-0 items-center justify-center bg-emerald-500/15 text-emerald-700 border border-emerald-300/60`}
      >
        <span aria-hidden>🎯</span>
      </div>
    );
  }
  return (
    <div
      className={`flex ${dimClass} shrink-0 items-center justify-center bg-slate-900 text-amber-400 border border-amber-500/40 shadow-2xs`}
    >
      <span aria-hidden>🧔</span>
    </div>
  );
}

function ProductImageFrame({
  src,
  alt,
  categoryType,
  boxClassName,
  iconSize = "md",
}: {
  src: string | null | undefined;
  alt: string;
  categoryType: AmazonProductRecommendation["categoryType"];
  boxClassName: string;
  iconSize?: "sm" | "md" | "lg";
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <CategoryIcon type={categoryType} size={iconSize} />;
  }

  return (
    <div
      className={`shrink-0 overflow-hidden rounded-xl bg-white border border-slate-200/90 p-1.5 flex items-center justify-center shadow-2xs ${boxClassName}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-contain"
      />
    </div>
  );
}

function formatFetchedAt(iso: string | null | undefined): string | null {
  if (!iso) return null;
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return null;
  }
}

function ensureTagOnUrl(url: string, tag: string): string {
  try {
    const parsed = new URL(url);
    if (!parsed.searchParams.get("tag")) {
      parsed.searchParams.set("tag", tag);
    }
    return parsed.toString();
  } catch {
    return url;
  }
}

interface ResolvedLiveState {
  item: AmazonLiveItem | null;
  activeVariation: AmazonVariation | null;
  variations: AmazonVariation[];
  dimensions: string[];
  alternatives: AmazonLiveItem[];
  imageUrl: string | null;
  priceDisplay: string | null;
  listPriceDisplay: string | null;
  savingsPercentage: number | null;
  inStock: boolean;
  isOutOfStock: boolean;
  url: string;
  isLivePrice: boolean;
  fetchedAt: string | null;
}

export default function AmazonAffiliateBox({
  variant,
  sectionTitle,
  sectionSubtitle,
  products,
}: AmazonAffiliateBoxProps) {
  const [region, setRegion] = useState<AmazonStoreRegion>("ES");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [bundle, setBundle] = useState<AmazonBundleResponse | null>(null);
  const [variationsByAsin, setVariationsByAsin] = useState<
    Record<string, { dimensions: string[]; variations: AmazonVariation[] }>
  >({});
  const [selectedVariationByProduct, setSelectedVariationByProduct] = useState<
    Record<string, string>
  >({});
  const [oosAltsByProduct, setOosAltsByProduct] = useState<
    Record<string, AmazonLiveItem[]>
  >({});

  useEffect(() => {
    setRegion(detectUserAmazonRegion());
  }, []);

  const displayedProducts = useMemo(() => {
    if (variant === "inline") {
      return products.slice(0, 1);
    }
    return products;
  }, [products, variant]);

  const requestSignature = useMemo(() => {
    return displayedProducts
      .map((p) => `${p.id}|${p.asinES || ""}|${p.queryES || ""}`)
      .join(";;");
  }, [displayedProducts]);

  // Fetch live Amazon.es bundle when region === "ES"
  useEffect(() => {
    if (region !== "ES") {
      setBundle(null);
      return;
    }

    let cancelled = false;
    const asins = displayedProducts
      .map((p) => p.asinES)
      .filter((a): a is string => Boolean(a));
    const searchQueries = displayedProducts
      .map((p) => p.queryES)
      .filter((q): q is string => Boolean(q))
      .slice(0, 6);
    const primaryAsin = displayedProducts[0]?.asinES;

    fetchAmazonBundle({
      asins,
      search_queries: searchQueries,
      variation_asin: primaryAsin,
      country: "ES",
      partner_tag: AMAZON_TAG_ES,
    }).then((res) => {
      if (cancelled) return;
      setBundle(res);

      if (primaryAsin && res.variations.length > 0) {
        setVariationsByAsin((prev) => ({
          ...prev,
          [primaryAsin.toUpperCase()]: {
            dimensions: res.dimensions,
            variations: res.variations,
          },
        }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [region, requestSignature, displayedProducts]);

  // Resolve live items per product (ES only)
  const resolvedByProductId = useMemo(() => {
    const map: Record<string, ResolvedLiveState> = {};

    for (const product of displayedProducts) {
      const fallbackUrl = buildAmazonUrl(product, region);

      if (region !== "ES" || !bundle || !bundle.live) {
        map[product.id] = {
          item: null,
          activeVariation: null,
          variations: [],
          dimensions: [],
          alternatives: [],
          imageUrl: null,
          priceDisplay: null,
          listPriceDisplay: null,
          savingsPercentage: null,
          inStock: false,
          isOutOfStock: false,
          url: fallbackUrl,
          isLivePrice: false,
          fetchedAt: null,
        };
        continue;
      }

      const directItem = product.asinES
        ? bundle.items[product.asinES.toUpperCase()] || null
        : null;
      const searchHits = product.queryES
        ? bundle.searches[product.queryES] || []
        : [];
      const bestSearchItem =
        searchHits.find((h) => h.in_stock && !h.is_out_of_stock) ||
        searchHits[0] ||
        null;

      const liveItem = directItem || bestSearchItem;
      const resolvedAsin = liveItem?.asin?.toUpperCase() || "";
      const varEntry = resolvedAsin ? variationsByAsin[resolvedAsin] : undefined;
      const variations = varEntry?.variations || [];
      const dimensions = varEntry?.dimensions || [];

      const selectedVarAsin = selectedVariationByProduct[product.id];
      const activeVariation =
        variations.length > 1 && selectedVarAsin
          ? variations.find((v) => v.asin === selectedVarAsin) || null
          : null;

      const priceDisplay = activeVariation
        ? activeVariation.price_display
        : liveItem?.price_display || null;
      const listPriceDisplay = activeVariation
        ? activeVariation.list_price_display
        : liveItem?.list_price_display || null;
      const savingsPercentage = activeVariation
        ? activeVariation.savings_percentage
        : liveItem?.savings_percentage || null;
      const inStock = activeVariation
        ? activeVariation.in_stock
        : Boolean(liveItem?.in_stock);
      const isOutOfStock = activeVariation
        ? activeVariation.is_out_of_stock
        : Boolean(liveItem?.is_out_of_stock);
      const imageUrl =
        (activeVariation && activeVariation.image_url) ||
        liveItem?.image_large_url ||
        liveItem?.image_medium_url ||
        null;

      const rawUrl =
        (activeVariation && activeVariation.detail_page_url) ||
        liveItem?.detail_page_url ||
        fallbackUrl;
      const url = ensureTagOnUrl(rawUrl, AMAZON_TAG_ES);

      // In-stock alternatives if item is out of stock
      const candidateAlts = [
        ...searchHits,
        ...(oosAltsByProduct[product.id] || []),
      ];
      const seenAlt = new Set<string>();
      const alternatives: AmazonLiveItem[] = [];
      for (const alt of candidateAlts) {
        if (
          alt?.asin &&
          alt.asin !== liveItem?.asin &&
          alt.in_stock &&
          !alt.is_out_of_stock &&
          !seenAlt.has(alt.asin)
        ) {
          seenAlt.add(alt.asin);
          alternatives.push(alt);
          if (alternatives.length >= 2) break;
        }
      }

      map[product.id] = {
        item: liveItem,
        activeVariation,
        variations,
        dimensions,
        alternatives,
        imageUrl,
        priceDisplay,
        listPriceDisplay,
        savingsPercentage,
        inStock,
        isOutOfStock,
        url,
        isLivePrice: Boolean(priceDisplay),
        fetchedAt: liveItem?.fetched_at || null,
      };
    }

    return map;
  }, [
    displayedProducts,
    region,
    bundle,
    variationsByAsin,
    selectedVariationByProduct,
    oosAltsByProduct,
  ]);

  // Fetch variations (GetVariations) & OOS alternatives (SearchItems) for resolved ES items
  useEffect(() => {
    if (region !== "ES" || !bundle?.live) return;
    let cancelled = false;

    for (const product of displayedProducts) {
      const resolved = resolvedByProductId[product.id];
      const asin = resolved?.item?.asin?.toUpperCase();

      if (asin && variant !== "sidebar" && !variationsByAsin[asin]) {
        fetchAmazonVariations(asin, AMAZON_TAG_ES).then((vRes) => {
          if (cancelled) return;
          setVariationsByAsin((prev) => ({
            ...prev,
            [asin]: {
              dimensions: vRes.dimensions,
              variations: vRes.variations,
            },
          }));
        });
      }

      if (
        resolved?.isOutOfStock &&
        resolved.alternatives.length === 0 &&
        product.queryES &&
        !oosAltsByProduct[product.id]
      ) {
        fetchAmazonSearch(product.queryES, 3, AMAZON_TAG_ES).then((sRes) => {
          if (cancelled) return;
          setOosAltsByProduct((prev) => ({
            ...prev,
            [product.id]: sRes.results,
          }));
        });
      }
    }

    return () => {
      cancelled = true;
    };
  }, [
    region,
    bundle,
    displayedProducts,
    resolvedByProductId,
    variant,
    variationsByAsin,
    oosAltsByProduct,
  ]);

  const primaryProduct = products[0];
  if (!primaryProduct) return null;

  const storeName = region === "ES" ? "Amazon.es" : "Amazon.com";
  const tagName = region === "ES" ? AMAZON_TAG_ES : AMAZON_TAG_US;

  const latestFetchedAt = useMemo(() => {
    if (region !== "ES") return null;
    for (const p of displayedProducts) {
      const f = resolvedByProductId[p.id]?.fetchedAt;
      if (f) return formatFetchedAt(f);
    }
    return null;
  }, [region, displayedProducts, resolvedByProductId]);

  const hasAnyLiveESPrice = useMemo(() => {
    if (region !== "ES") return false;
    return displayedProducts.some((p) => resolvedByProductId[p.id]?.isLivePrice);
  }, [region, displayedProducts, resolvedByProductId]);

  // Helper to render variation selector
  const renderVariationSelector = (
    product: AmazonProductRecommendation,
    resolved: ResolvedLiveState,
    theme: "light" | "dark"
  ) => {
    if (region !== "ES" || resolved.variations.length <= 1) return null;
    const activeAsin =
      resolved.activeVariation?.asin || resolved.item?.asin || "";
    const dimLabel =
      resolved.dimensions.length > 0
        ? resolved.dimensions.join(" / ")
        : "Opciones disponibles";

    return (
      <div
        className={`mt-3 rounded-xl p-2.5 border ${
          theme === "dark"
            ? "bg-white/[0.06] border-white/15"
            : "bg-white/85 border-slate-200"
        }`}
      >
        <p
          className={`text-[10px] font-bold uppercase tracking-wider mb-1.5 ${
            theme === "dark" ? "text-amber-300" : "text-slate-600"
          }`}
        >
          {dimLabel}:
        </p>
        <div className="flex flex-wrap gap-1.5">
          {resolved.variations.slice(0, 6).map((v) => {
            const isSelected = v.asin === activeAsin;
            return (
              <button
                key={v.asin}
                type="button"
                onClick={() =>
                  setSelectedVariationByProduct((prev) => ({
                    ...prev,
                    [product.id]: v.asin,
                  }))
                }
                className={`rounded-lg px-2 py-1 text-[11px] font-bold transition cursor-pointer border ${
                  isSelected
                    ? "bg-amber-400 text-slate-950 border-amber-400 shadow-2xs"
                    : theme === "dark"
                      ? "bg-white/10 text-slate-200 border-white/15 hover:border-amber-300/70"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:border-amber-400"
                } ${v.is_out_of_stock ? "opacity-60 line-through" : ""}`}
                title={
                  v.price_display
                    ? `${v.label} — ${v.price_display}`
                    : v.label
                }
              >
                <span>{v.label}</span>
                {v.price_display && (
                  <span className="ml-1 opacity-85">({v.price_display})</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // Helper to render out-of-stock amber alert + SearchItems in-stock alternatives
  const renderOutOfStockAlert = (
    resolved: ResolvedLiveState,
    theme: "light" | "dark"
  ) => {
    if (region !== "ES" || !resolved.isOutOfStock) return null;

    return (
      <div
        className={`mt-3 rounded-xl border p-2.5 text-xs ${
          theme === "dark"
            ? "border-amber-400/60 bg-amber-500/15 text-amber-100"
            : "border-amber-300 bg-amber-50 text-amber-950"
        }`}
      >
        <p className="font-extrabold flex items-center gap-1.5">
          <span aria-hidden>⚠️</span>
          <span>Temporalmente sin stock en Amazon.es</span>
        </p>
        {resolved.alternatives.length > 0 && (
          <div className="mt-2 space-y-1.5">
            <p
              className={`text-[11px] font-semibold ${
                theme === "dark" ? "text-amber-200/90" : "text-amber-900"
              }`}
            >
              Alternativas similares en stock ahora:
            </p>
            {resolved.alternatives.map((alt) => (
              <a
                key={alt.asin}
                href={ensureTagOnUrl(
                  alt.detail_page_url ||
                    `https://www.amazon.es/dp/${alt.asin}?tag=${AMAZON_TAG_ES}`,
                  AMAZON_TAG_ES
                )}
                target="_blank"
                rel="nofollow sponsored noopener noreferrer"
                className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                  theme === "dark"
                    ? "bg-white/10 text-white hover:bg-amber-400 hover:text-slate-950"
                    : "bg-white text-slate-900 border border-amber-200 hover:border-amber-400"
                }`}
              >
                <span className="truncate">{alt.title || alt.asin}</span>
                <span className="shrink-0 font-extrabold text-emerald-600">
                  {alt.price_display ? `${alt.price_display} ↗` : "Ver ↗"}
                </span>
              </a>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Helper to render ES live price block (NEVER renders in US or when live: false)
  const renderLivePriceBlock = (
    resolved: ResolvedLiveState,
    theme: "light" | "dark"
  ) => {
    if (region !== "ES" || !resolved.isLivePrice || !resolved.priceDisplay) {
      return null;
    }

    const showListPrice =
      Boolean(resolved.listPriceDisplay) &&
      resolved.listPriceDisplay !== resolved.priceDisplay;
    const showDiscount =
      typeof resolved.savingsPercentage === "number" &&
      resolved.savingsPercentage > 0;

    return (
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <span
          className={`text-lg font-extrabold tracking-tight ${
            theme === "dark" ? "text-amber-300" : "text-slate-950"
          }`}
        >
          {resolved.priceDisplay}
        </span>

        {showListPrice && (
          <span
            className={`text-xs line-through ${
              theme === "dark" ? "text-slate-400" : "text-slate-500"
            }`}
          >
            {resolved.listPriceDisplay}
          </span>
        )}

        {showDiscount && (
          <span className="inline-flex items-center rounded-full bg-emerald-500 px-2 py-0.5 text-[11px] font-extrabold text-white shadow-2xs">
            -{resolved.savingsPercentage}%
          </span>
        )}

        {resolved.inStock && !resolved.isOutOfStock && (
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${
              theme === "dark"
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                : "bg-emerald-100 text-emerald-800 border border-emerald-200"
            }`}
          >
            ✓ En stock
          </span>
        )}
      </div>
    );
  };

  // 1. INLINE VARIANT (Appears mid-article for high mobile CTR)
  if (variant === "inline") {
    const resolved = resolvedByProductId[primaryProduct.id];
    const url = resolved?.url || buildAmazonUrl(primaryProduct, region);

    return (
      <aside
        aria-label="Recomendación destacada en Amazon"
        className="my-9 rounded-2xl border-2 border-amber-400/80 bg-gradient-to-br from-[#f0fdf4] via-[#fffbeb] to-[#ecfdf5] p-5 sm:p-6 shadow-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-extrabold text-amber-950 border border-amber-400/50">
            {primaryProduct.badge}
          </span>
          <div className="inline-flex items-center gap-1 rounded-full bg-white/90 border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
            <span>Tienda:</span>
            <button
              type="button"
              onClick={() => setRegion("US")}
              className={`px-1.5 py-0.5 rounded-full transition cursor-pointer ${
                region === "US"
                  ? "bg-amber-500 text-slate-950 font-extrabold"
                  : "hover:text-slate-900"
              }`}
              title="Ver en Amazon USA / Latinoamérica (masbarba-20)"
            >
              🇺🇸 US
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={() => setRegion("ES")}
              className={`px-1.5 py-0.5 rounded-full transition cursor-pointer ${
                region === "ES"
                  ? "bg-amber-500 text-slate-950 font-extrabold"
                  : "hover:text-slate-900"
              }`}
              title="Ver en Amazon España (masbarba-21)"
            >
              🇪🇸 ES
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <ProductImageFrame
              src={resolved?.imageUrl}
              alt={primaryProduct.title}
              categoryType={primaryProduct.categoryType}
              boxClassName="h-20 w-20 sm:h-24 sm:w-24"
            />
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                {primaryProduct.title}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                {primaryProduct.subtitle}
              </p>
              {resolved && renderLivePriceBlock(resolved, "light")}
            </div>
          </div>

          <div className="sm:shrink-0">
            <a
              href={url}
              target="_blank"
              rel="nofollow sponsored noopener noreferrer"
              className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-3.5 text-sm font-extrabold text-slate-950 shadow-sm transition hover:from-amber-300 hover:to-amber-400 hover:shadow-md"
            >
              <span>{primaryProduct.ctaLabel}</span>
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"
                />
              </svg>
            </a>
          </div>
        </div>

        {resolved && renderVariationSelector(primaryProduct, resolved, "light")}
        {resolved && renderOutOfStockAlert(resolved, "light")}

        {hasAnyLiveESPrice && latestFetchedAt && (
          <p className="mt-3 text-[10px] text-slate-500 leading-tight">
            Precio y disponibilidad de Amazon.es consultados el {latestFetchedAt}. Los precios pueden variar en Amazon ({tagName}).
          </p>
        )}
      </aside>
    );
  }

  // 2. SIDEBAR VARIANT (Sticky right column on desktop)
  if (variant === "sidebar") {
    return (
      <div className="rounded-2xl border-2 border-amber-400/70 bg-gradient-to-b from-[#fffdf8] to-[#f0fdf4] p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-900">
            🛒 Recomendado en {storeName}
          </span>
          <div className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-white/80 px-2 py-0.5 rounded-full border border-slate-200">
            <button
              type="button"
              onClick={() => setRegion("US")}
              className={`cursor-pointer ${
                region === "US" ? "text-amber-700 font-extrabold underline" : ""
              }`}
            >
              🇺🇸 US
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => setRegion("ES")}
              className={`cursor-pointer ${
                region === "ES" ? "text-amber-700 font-extrabold underline" : ""
              }`}
            >
              🇪🇸 ES
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {displayedProducts.map((product) => {
            const resolved = resolvedByProductId[product.id];
            const url = resolved?.url || buildAmazonUrl(product, region);
            return (
              <div
                key={product.id}
                className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs"
              >
                <div className="flex items-start gap-2.5">
                  <ProductImageFrame
                    src={resolved?.imageUrl}
                    alt={product.title}
                    categoryType={product.categoryType}
                    boxClassName="h-14 w-14"
                    iconSize="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                      {product.badge}
                    </span>
                    <h4 className="mt-1.5 text-xs font-extrabold text-slate-900 leading-snug">
                      {product.title}
                    </h4>
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-600 leading-relaxed">
                  {product.subtitle}
                </p>
                {resolved && renderLivePriceBlock(resolved, "light")}
                {resolved && renderOutOfStockAlert(resolved, "light")}
                <a
                  href={url}
                  target="_blank"
                  rel="nofollow sponsored noopener noreferrer"
                  className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-amber-300"
                >
                  <span>Ver en {storeName}</span>
                  <span>→</span>
                </a>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-[10px] text-slate-500 leading-tight text-center">
          Enlaces de afiliado oficial de Amazon ({tagName}).
          {hasAnyLiveESPrice && latestFetchedAt
            ? ` Precios Amazon.es consultados el ${latestFetchedAt}.`
            : ""}
        </p>
      </div>
    );
  }

  // 3. SHOWCASE / VERDICT / VS VARIANT (Full comparison grid + Tarjetas / Tabla Comparativa toggle)
  return (
    <section
      aria-label="Selección de productos recomendados en Amazon"
      className="my-12 rounded-3xl border-2 border-amber-400/80 bg-gradient-to-br from-slate-950 via-[#042f2e] to-slate-900 p-6 sm:p-8 text-white shadow-xl"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-extrabold text-amber-300">
            🛒 Selección Oficial MásBarba.net · Disponible en {storeName}
          </span>
          <h2 className="mt-2.5 text-xl sm:text-2xl font-extrabold text-white">
            {sectionTitle}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-300">
            {sectionSubtitle}
          </p>
        </div>

        {/* Controls: View Toggle (Tarjetas / Tabla Comparativa) + Store Switcher */}
        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-center">
          <div
            className="rounded-xl bg-white/10 p-1 border border-white/15 text-xs"
            role="group"
            aria-label="Modo de visualización"
          >
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`rounded-lg px-2.5 py-1.5 font-bold transition cursor-pointer ${
                  viewMode === "cards"
                    ? "bg-emerald-400 text-slate-950 shadow-2xs"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                🃏 Tarjetas
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`rounded-lg px-2.5 py-1.5 font-bold transition cursor-pointer ${
                  viewMode === "table"
                    ? "bg-emerald-400 text-slate-950 shadow-2xs"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                📊 Tabla Comparativa
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-white/10 p-1 border border-white/15 text-xs">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setRegion("US")}
                className={`rounded-lg px-2.5 py-1.5 font-bold transition cursor-pointer ${
                  region === "US"
                    ? "bg-amber-400 text-slate-950 shadow-2xs"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                🇺🇸 Amazon.com
              </button>
              <button
                type="button"
                onClick={() => setRegion("ES")}
                className={`rounded-lg px-2.5 py-1.5 font-bold transition cursor-pointer ${
                  region === "ES"
                    ? "bg-amber-400 text-slate-950 shadow-2xs"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                🇪🇸 Amazon.es
              </button>
            </div>
          </div>
        </div>
      </div>

      {viewMode === "table" ? (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-white/15 bg-white/[0.04]">
          <table className="w-full min-w-[680px] text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/15 bg-white/[0.06] text-[11px] uppercase tracking-wider text-amber-300">
                <th className="py-3.5 px-4 font-extrabold">Producto</th>
                <th className="py-3.5 px-4 font-extrabold">Puntos Clave</th>
                <th className="py-3.5 px-4 font-extrabold">
                  {region === "ES" ? "Precio Amazon.es" : "Tienda"}
                </th>
                <th className="py-3.5 px-4 font-extrabold text-right">
                  Acción
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {displayedProducts.map((product, index) => {
                const resolved = resolvedByProductId[product.id];
                const url = resolved?.url || buildAmazonUrl(product, region);
                const isFeatured = index === 0;

                return (
                  <tr
                    key={product.id}
                    className={
                      isFeatured ? "bg-amber-500/10" : "hover:bg-white/[0.03]"
                    }
                  >
                    <td className="py-4 px-4 align-top">
                      <div className="flex items-start gap-3">
                        <ProductImageFrame
                          src={resolved?.imageUrl}
                          alt={product.title}
                          categoryType={product.categoryType}
                          boxClassName="h-16 w-16"
                          iconSize="sm"
                        />
                        <div className="min-w-0">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                              isFeatured
                                ? "bg-amber-400 text-slate-950"
                                : "bg-white/10 text-amber-300"
                            }`}
                          >
                            {product.badge}
                          </span>
                          <p className="mt-1.5 font-extrabold text-white leading-snug">
                            {product.title}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 align-top">
                      <ul className="space-y-1 text-xs text-slate-200">
                        {product.features.slice(0, 2).map((feat, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="text-emerald-400 font-extrabold">
                              ✓
                            </span>
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="py-4 px-4 align-top whitespace-nowrap">
                      {region === "ES" &&
                      resolved?.isLivePrice &&
                      resolved.priceDisplay ? (
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-base font-extrabold text-amber-300">
                              {resolved.priceDisplay}
                            </span>
                            {typeof resolved.savingsPercentage === "number" &&
                              resolved.savingsPercentage > 0 && (
                                <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                                  -{resolved.savingsPercentage}%
                                </span>
                              )}
                          </div>
                          {resolved.listPriceDisplay &&
                            resolved.listPriceDisplay !==
                              resolved.priceDisplay && (
                              <p className="text-[11px] text-slate-400 line-through">
                                {resolved.listPriceDisplay}
                              </p>
                            )}
                          {resolved.isOutOfStock ? (
                            <span className="mt-1 inline-block rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                              ⚠️ Temporalmente sin stock
                            </span>
                          ) : resolved.inStock ? (
                            <span className="mt-1 inline-block rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                              ✓ En stock
                            </span>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-300 font-semibold">
                          Ver precio en {storeName}
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4 align-top text-right">
                      <a
                        href={url}
                        target="_blank"
                        rel="nofollow sponsored noopener noreferrer"
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-extrabold transition ${
                          isFeatured
                            ? "bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 hover:from-amber-300 hover:to-amber-400"
                            : "bg-white/15 text-white hover:bg-amber-400 hover:text-slate-950"
                        }`}
                      >
                        <span>Ver en Amazon</span>
                        <span>↗</span>
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          className={`mt-6 grid gap-5 ${
            displayedProducts.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"
          }`}
        >
          {displayedProducts.map((product, index) => {
            const resolved = resolvedByProductId[product.id];
            const url = resolved?.url || buildAmazonUrl(product, region);
            const isFeatured = index === 0;

            return (
              <div
                key={product.id}
                className={`flex flex-col justify-between rounded-2xl p-5 transition ${
                  isFeatured
                    ? "bg-gradient-to-b from-amber-500/20 via-white/[0.08] to-white/[0.04] border-2 border-amber-400 shadow-lg"
                    : "bg-white/[0.05] border border-white/15 hover:border-amber-400/50"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-[11px] font-extrabold ${
                        isFeatured
                          ? "bg-amber-400 text-slate-950"
                          : "bg-white/10 text-amber-300"
                      }`}
                    >
                      {product.badge}
                    </span>
                  </div>

                  {/* HD Photo in white frame (or CategoryIcon fallback) */}
                  <div className="mt-3.5 flex items-center justify-center">
                    {resolved?.imageUrl ? (
                      <ProductImageFrame
                        src={resolved.imageUrl}
                        alt={product.title}
                        categoryType={product.categoryType}
                        boxClassName="h-44 w-full p-3"
                        iconSize="lg"
                      />
                    ) : (
                      <div className="w-full flex items-center justify-start">
                        <CategoryIcon
                          type={product.categoryType}
                          size="md"
                        />
                      </div>
                    )}
                  </div>

                  <h3 className="mt-3.5 text-base sm:text-lg font-extrabold text-white leading-snug">
                    {product.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                    {product.subtitle}
                  </p>

                  {resolved && renderLivePriceBlock(resolved, "dark")}
                  {resolved && renderVariationSelector(product, resolved, "dark")}
                  {resolved && renderOutOfStockAlert(resolved, "dark")}

                  <ul className="mt-4 space-y-2 border-t border-white/10 pt-3.5 text-xs text-slate-200">
                    {product.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-emerald-400 font-extrabold shrink-0">
                          ✓
                        </span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-2">
                  <a
                    href={url}
                    target="_blank"
                    rel="nofollow sponsored noopener noreferrer"
                    className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs sm:text-sm font-extrabold transition ${
                      isFeatured
                        ? "bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-md hover:from-amber-300 hover:to-amber-400"
                        : "bg-white/15 text-white hover:bg-amber-400 hover:text-slate-950"
                    }`}
                  >
                    <span>{product.ctaLabel}</span>
                    <span>↗</span>
                  </a>
                  <p className="mt-2 text-center text-[10px] text-slate-400">
                    Disponible con Envío Rápido en {storeName}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {hasAnyLiveESPrice && latestFetchedAt && (
        <p className="mt-4 text-center text-[10px] text-slate-300/90">
          ⏱️ Precios y disponibilidad de Amazon.es actualizados el {latestFetchedAt}. Los precios y la disponibilidad son exactos a la fecha y hora indicadas y están sujetos a cambios en Amazon.es.
        </p>
      )}

      <p className="mt-4 text-center text-[11px] text-slate-400">
        💡 Como Afiliados de Amazon ({tagName}), MásBarba.net percibe una
        pequeña comisión por las compras calificadas sin ningún costo adicional
        para ti. ¿Buscas Minoxidil al 5% en Crema-Gel en el Perú? Pídelo en{" "}
        <a
          href="https://youminox.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-emerald-300 underline hover:text-white"
        >
          YouMinox.com
        </a>
        .
      </p>
    </section>
  );
}
