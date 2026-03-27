"use client";

import { FormEvent, useState } from "react";
import BrandPage from "@/components/BrandPage";

type Product = {
  title?: string;
  source?: string;
  link?: string;
  product_link?: string;
  thumbnail?: string;
  price?: string;
  extracted_price?: number;
};

const BRAND_CHIPS = [
  { label: "Nike", key: "nike" },
  { label: "Adidas", key: "adidas" },
  { label: "On Running", key: "on running" },
  { label: "New Balance", key: "new balance" },
  { label: "Puma", key: "puma" },
];

const FALLBACK_IMAGE =
  "https://placehold.co/400x400/f3f4f6/9ca3af?text=Product";

function parsePrice(value?: string | number): string {
  if (typeof value === "number" && Number.isFinite(value)) {
    return `$${value.toFixed(2)}`;
  }
  if (typeof value === "string" && value.trim()) return value;
  return "N/A";
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [activeBrand, setActiveBrand] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSearch = async (event: FormEvent) => {
    event.preventDefault();
    const nextQuery = query.trim();
    if (!nextQuery) return;

    setIsLoading(true);
    setError(null);
    setActiveBrand(null);

    try {
      const res = await fetch(`/api/shopping?q=${encodeURIComponent(nextQuery)}`);
      if (!res.ok) {
        const body = await res.text();
        throw new Error(body || "Search request failed");
      }
      const data = await res.json();
      setSearchResults(Array.isArray(data.products) ? data.products : []);
    } catch (err) {
      setSearchResults([]);
      setError(err instanceof Error ? err.message : "Unknown search error");
    } finally {
      setIsLoading(false);
    }
  };

  const clearBrand = () => {
    setActiveBrand(null);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/90 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <h1 className="font-serif text-4xl font-light">Vestiaire AI</h1>
          <p className="text-xs tracking-[0.12em] uppercase text-muted-foreground mt-1">
            Live pricing · ASOS · Zara · Farfetch · Nordstrom
          </p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        {!activeBrand && searchResults.length === 0 && !isLoading ? (
          <section className="space-y-4 py-6">
            <span className="inline-flex text-[10px] tracking-[0.12em] uppercase border border-primary/40 text-primary bg-primary/5 px-3 py-1.5 rounded-sm">
              Cross-platform fashion price intelligence
            </span>
            <h2 className="font-serif text-5xl md:text-7xl font-light">
              Find Your Best Price
            </h2>
            <p className="max-w-2xl text-muted-foreground">
              Compare live product prices across fashion platforms and discover the
              best available deal before you buy.
            </p>
          </section>
        ) : null}

        <section className="space-y-4">
          <form onSubmit={onSearch} className="flex gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for sneakers, jackets, dresses..."
              className="flex-1 border border-border/50 rounded-sm bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <button
              type="submit"
              className="px-4 py-2 text-xs tracking-[0.12em] uppercase border border-primary/50 text-primary bg-primary/5 rounded-sm hover:bg-primary/10 transition-colors"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {BRAND_CHIPS.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => {
                  setActiveBrand(chip.key);
                  setSearchResults([]);
                  setError(null);
                }}
                className="px-3 py-1.5 rounded-sm border border-border/40 text-[10px] tracking-[0.15em] uppercase text-muted-foreground hover:border-primary/50 hover:text-primary hover:bg-primary/5 transition-all duration-200"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          {activeBrand ? (
            <BrandPage brand={activeBrand} onBack={clearBrand} />
          ) : isLoading ? (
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
            <p className="text-sm text-red-500">Search failed: {error}</p>
          ) : searchResults.length > 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Live pricing · {searchResults.length} products found
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {searchResults.map((product, idx) => (
                  <a
                    key={`${product.title ?? "search-product"}-${idx}`}
                    href={product.product_link ?? product.link ?? "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative border border-border/30 rounded-sm overflow-hidden hover:border-primary/40 transition-all duration-300 bg-background/50 hover:bg-background hover:shadow-lg"
                  >
                    <span className="absolute right-2 top-2 z-10 text-[10px] tracking-[0.12em] uppercase px-2 py-1 border border-primary/40 rounded-sm bg-primary/10 text-primary">
                      Live
                    </span>
                    <div className="aspect-square bg-muted/30 overflow-hidden">
                      <img
                        src={product.thumbnail ?? FALLBACK_IMAGE}
                        alt={product.title ?? "Product image"}
                        className="h-full w-full object-contain p-4 transition-transform duration-300 group-hover:scale-105"
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_IMAGE;
                        }}
                      />
                    </div>
                    <div className="p-3 space-y-1">
                      <p className="font-serif font-light text-lg leading-tight line-clamp-2">
                        {product.title ?? "Unnamed product"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {product.source ?? "Marketplace"}
                      </p>
                      <p className="text-sm">{parsePrice(product.extracted_price ?? product.price)}</p>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      </main>
    </div>
  );
}
