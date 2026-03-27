"use client";

import { useEffect, useMemo, useState } from "react";

type Product = {
  title?: string;
  source?: string;
  link?: string;
  product_link?: string;
  thumbnail?: string;
  price?: string;
  extracted_price?: number;
  shipping?: string;
  stores?: Array<{
    name?: string;
    link?: string;
    price?: string;
    extracted_price?: number;
    shipping?: string;
  }>;
};

type DealRow = {
  platform: string;
  shipping: string;
  total: number;
  link: string;
};

type Coupon = {
  code: string;
  label: string;
};

const BRAND_INFO: Record<string, { label: string; tagline: string }> = {
  nike: { label: "Nike", tagline: "Just Do It" },
  adidas: { label: "Adidas", tagline: "Impossible Is Nothing" },
  "on running": { label: "On Running", tagline: "Dream On" },
  "new balance": { label: "New Balance", tagline: "Fearlessly Independent" },
  puma: { label: "Puma", tagline: "Forever Faster" },
};

const TAG_RULES: Array<{ label: string; keywords: string[] }> = [
  { label: "Running", keywords: ["run", "surfer", "pegasus"] },
  { label: "Cushion", keywords: ["cloud", "air", "boost", "monster"] },
  { label: "Classic", keywords: ["low", "dunk", "samba", "stan", "gazelle", "550", "990"] },
  { label: "Lifestyle", keywords: ["nova", "force", "max"] },
  { label: "Performance", keywords: ["ultra", "performance"] },
];

const FALLBACK_IMAGE =
  "https://placehold.co/400x400/f3f4f6/9ca3af?text=Product";

function parsePrice(value?: string | number): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (!value) return Number.POSITIVE_INFINITY;
  const n = Number(String(value).replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : Number.POSITIVE_INFINITY;
}

function parseShipping(value?: string): number {
  if (!value) return 0;
  if (/free/i.test(value)) return 0;
  const n = Number(value.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function formatMoney(amount: number): string {
  if (!Number.isFinite(amount)) return "N/A";
  return `$${amount.toFixed(2)}`;
}

function deriveTag(productName: string): string[] {
  const name = productName.toLowerCase();
  return TAG_RULES.filter((rule) =>
    rule.keywords.some((keyword) => name.includes(keyword))
  ).map((rule) => rule.label);
}

function extractCoupons(raw: unknown): Coupon[] {
  if (!raw) return [];

  const result: Coupon[] = [];
  const seen = new Set<string>();

  const pushCode = (code: string, label: string) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized || seen.has(normalized)) return;
    seen.add(normalized);
    result.push({ code: normalized, label });
  };

  const walk = (value: unknown) => {
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    if (value && typeof value === "object") {
      const record = value as Record<string, unknown>;
      const maybeCode = record.code ?? record.coupon ?? record.promo_code;
      if (typeof maybeCode === "string") {
        pushCode(maybeCode, String(record.title ?? record.description ?? "Discount code"));
      }
      Object.values(record).forEach(walk);
      return;
    }
    if (typeof value === "string") {
      const matches = value.match(/\b[A-Z0-9]{5,12}\b/g) ?? [];
      matches.forEach((m) => pushCode(m, "Discount code"));
    }
  };

  walk(raw);
  return result.slice(0, 12);
}

function buildDealRows(product: Product): DealRow[] {
  const baseLink = product.product_link ?? product.link ?? "#";
  const rows: DealRow[] = [];

  if (Array.isArray(product.stores) && product.stores.length > 0) {
    for (const store of product.stores) {
      const price = parsePrice(store.extracted_price ?? store.price);
      const shippingCost = parseShipping(store.shipping);
      rows.push({
        platform: store.name ?? "Store",
        shipping: store.shipping ?? "Shipping varies",
        total: price + shippingCost,
        link: store.link ?? baseLink,
      });
    }
  }

  if (rows.length === 0) {
    const price = parsePrice(product.extracted_price ?? product.price);
    rows.push({
      platform: product.source ?? "Google Shopping",
      shipping: product.shipping ?? "Shipping varies",
      total: price + parseShipping(product.shipping),
      link: baseLink,
    });
  }

  return rows
    .filter((row) => Number.isFinite(row.total))
    .sort((a, b) => a.total - b.total);
}

function ProductCard({
  product,
  onClick,
}: {
  product: Product;
  onClick: () => void;
}) {
  const [imgSrc, setImgSrc] = useState(product.thumbnail ?? FALLBACK_IMAGE);
  const bestPrice = parsePrice(product.extracted_price ?? product.price);

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative text-left border border-border/30 rounded-sm overflow-hidden hover:border-primary/40 transition-all duration-300 bg-background/50 hover:bg-background hover:shadow-lg"
    >
      <span className="absolute right-2 top-2 z-10 text-[10px] tracking-[0.12em] uppercase px-2 py-1 border border-primary/40 rounded-sm bg-primary/10 text-primary">
        Live
      </span>
      <div className="aspect-square bg-muted/30 overflow-hidden">
        <img
          src={imgSrc}
          alt={product.title ?? "Product image"}
          className="h-full w-full object-contain p-4 transition-transform duration-300 group-hover:scale-105"
          onError={() => setImgSrc(FALLBACK_IMAGE)}
        />
      </div>
      <div className="p-3 space-y-1">
        <p className="font-serif font-light text-lg leading-tight line-clamp-2">
          {product.title ?? "Unnamed product"}
        </p>
        <p className="text-xs text-muted-foreground">{product.source ?? "Marketplace"}</p>
        <p className="text-sm">
          Best price: <span className="font-medium">{formatMoney(bestPrice)}</span>
        </p>
      </div>
    </button>
  );
}

export default function BrandPage({
  brand,
  onBack,
}: {
  brand: string;
  onBack: () => void;
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTag, setActiveTag] = useState("All");
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);
      setActiveTag("All");
      setActiveProduct(null);

      try {
        const [shoppingRes, couponRes] = await Promise.all([
          fetch(`/api/shopping?q=${encodeURIComponent(`${brand} shoes`)}`),
          fetch(`/api/coupons?store=${encodeURIComponent(brand)}`),
        ]);

        if (!shoppingRes.ok) {
          const body = await shoppingRes.text();
          throw new Error(body || "Failed to fetch products");
        }

        const shoppingData = await shoppingRes.json();
        const couponData = couponRes.ok ? await couponRes.json() : { coupons: [] };

        if (!cancelled) {
          setProducts(Array.isArray(shoppingData.products) ? shoppingData.products : []);
          setCoupons(extractCoupons(couponData.coupons));
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [brand]);

  const brandMeta = BRAND_INFO[brand] ?? {
    label: brand
      .split(" ")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" "),
    tagline: "Live fashion pricing",
  };

  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of products) {
      const tags = deriveTag(product.title ?? "");
      for (const tag of tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
    return counts;
  }, [products]);

  const visibleTags = useMemo(
    () => ["All", ...TAG_RULES.map((r) => r.label).filter((label) => (tagCounts.get(label) ?? 0) > 0)],
    [tagCounts]
  );

  const filteredProducts = useMemo(() => {
    if (activeTag === "All") return products;
    return products.filter((product) => deriveTag(product.title ?? "").includes(activeTag));
  }, [activeTag, products]);

  const modalDeals = activeProduct ? buildDealRows(activeProduct) : [];
  const bestDeal = modalDeals[0];

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      setCopiedCode(null);
    }
  };

  return (
    <section className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="text-xs tracking-[0.12em] uppercase text-muted-foreground hover:text-foreground transition-colors"
      >
        ← Back to Search
      </button>

      <header>
        <h2 className="font-serif text-5xl font-light">{brandMeta.label}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {brandMeta.tagline} · Live pricing · {products.length} products found
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {visibleTags.map((tag) => {
          const isActive = activeTag === tag;
          return (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveTag(tag)}
              className={`px-3 py-1.5 text-[10px] tracking-[0.12em] uppercase rounded-sm border transition-all ${
                isActive
                  ? "border-primary text-primary bg-primary/5"
                  : "border-border/40 text-muted-foreground hover:border-border"
              }`}
            >
              {tag}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="border border-border/30 rounded-sm overflow-hidden animate-pulse">
              <div className="aspect-square bg-muted/40" />
              <div className="p-3 space-y-2">
                <div className="h-4 bg-muted/40 rounded" />
                <div className="h-4 w-2/3 bg-muted/40 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <p className="text-sm text-red-500">Unable to load live products: {error}</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredProducts.map((product, idx) => (
            <ProductCard
              key={`${product.title ?? "product"}-${idx}`}
              product={product}
              onClick={() => setActiveProduct(product)}
            />
          ))}
        </div>
      )}

      {activeProduct ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/35 backdrop-blur-sm p-4 md:p-8 overflow-y-auto"
          onClick={(event) => {
            if (event.target === event.currentTarget) setActiveProduct(null);
          }}
        >
          <div className="mx-auto max-w-5xl bg-background border border-border/40 rounded-sm p-5 md:p-8 relative">
            <button
              type="button"
              onClick={() => setActiveProduct(null)}
              className="absolute right-4 top-4 text-muted-foreground hover:text-foreground text-xl"
            >
              ✕
            </button>

            <div className="grid md:grid-cols-2 gap-8">
              <div className="border border-border/30 rounded-sm p-4 bg-muted/20">
                <img
                  src={activeProduct.thumbnail ?? FALLBACK_IMAGE}
                  alt={activeProduct.title ?? "Selected product image"}
                  className="w-full aspect-square object-contain"
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_IMAGE;
                  }}
                />
              </div>

              <div className="space-y-5">
                <div>
                  <h3 className="font-serif text-3xl font-light">
                    {activeProduct.title ?? "Product"}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Live marketplace pricing sorted from cheapest to highest
                  </p>
                </div>

                <div className="space-y-2">
                  {modalDeals.map((deal, idx) => (
                    <div
                      key={`${deal.platform}-${idx}`}
                      className={`border rounded-sm p-3 ${
                        idx === 0
                          ? "border-primary/50 bg-primary/5"
                          : "border-border/40 bg-background"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-medium">{deal.platform}</p>
                        <a
                          href={deal.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline text-sm"
                        >
                          Open ↗
                        </a>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{deal.shipping}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <p className="text-sm">Total: {formatMoney(deal.total)}</p>
                        {idx === 0 ? (
                          <span className="text-[10px] tracking-[0.1em] uppercase text-primary">
                            ⚡ Best Deal
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>

                <section className="space-y-2">
                  <h4 className="text-xs uppercase tracking-[0.12em] text-muted-foreground">
                    Discount codes
                  </h4>
                  {coupons.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No live codes found yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {coupons.map((coupon) => (
                        <button
                          key={coupon.code}
                          type="button"
                          onClick={() => copyCode(coupon.code)}
                          className="w-full text-left border border-border/40 rounded-sm p-3 hover:border-primary/50 transition-colors"
                        >
                          <p className="font-mono tracking-widest text-sm">{coupon.code}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {copiedCode === coupon.code ? "Copied!" : coupon.label}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </section>

                <a
                  href={bestDeal?.link ?? activeProduct.product_link ?? activeProduct.link ?? "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-4 py-2 text-sm border border-primary/50 bg-primary/10 text-primary rounded-sm hover:bg-primary/15 transition-colors"
                >
                  View Best Deal →
                </a>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
