"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { SlidersHorizontal, RotateCcw, Search } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import ProductCard from "@/components/ProductCard";

const CATEGORIES = [
  "All Releases",
  "Tech & Audio",
  "Streetwear",
  "Accessories",
  "Outerwear",
];

const SIZES = ["XS", "S", "M", "L", "XL"];

function ShopContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { products, searchQuery, setSearchQuery, formatPrice } = useStore();

  const urlCategory = searchParams.get("category") || "All Releases";
  const urlFilter = searchParams.get("filter") || "";

  const [selectedCategory, setSelectedCategory] = useState(urlCategory);
  const [onlyNewDrops, setOnlyNewDrops] = useState(urlFilter === "new");
  const [maxPrice, setMaxPrice] = useState(500);
  const [selectedSize, setSelectedSize] = useState("");
  const [sortBy, setSortBy] = useState("featured");

  // Sync state whenever Navbar links (All Releases, New Drops, Streetwear, Tech, Accessories) are clicked
  useEffect(() => {
    const cat = searchParams.get("category") || "All Releases";
    const flt = searchParams.get("filter") || "";
    setSelectedCategory(cat);
    setOnlyNewDrops(flt === "new");
  }, [searchParams]);

  const filteredProducts = useMemo(() => {
    return products
      .filter((product) => {
        if (
          selectedCategory !== "All Releases" &&
          product.category !== selectedCategory
        ) {
          return false;
        }
        if (onlyNewDrops && !product.badge) {
          return false;
        }
        if (Number(product.price ?? 0) > maxPrice) {
          return false;
        }
        if (
          selectedSize &&
          Array.isArray(product.sizes) &&
          !product.sizes.includes(selectedSize)
        ) {
          return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = product.name?.toLowerCase().includes(q);
          const matchSub = product.subtitle?.toLowerCase().includes(q);
          const matchCat = product.category?.toLowerCase().includes(q);
          if (!matchName && !matchSub && !matchCat) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price-asc") return Number(a.price) - Number(b.price);
        if (sortBy === "price-desc") return Number(b.price) - Number(a.price);
        if (sortBy === "rating")
          return Number(b.rating ?? 5) - Number(a.rating ?? 5);
        return 0;
      });
  }, [
    products,
    selectedCategory,
    onlyNewDrops,
    maxPrice,
    selectedSize,
    searchQuery,
    sortBy,
  ]);

  const handleCategoryClick = (cat) => {
    setSelectedCategory(cat);
    setOnlyNewDrops(false);
    if (cat === "All Releases") {
      router.push("/shop");
    } else {
      router.push(`/shop?category=${encodeURIComponent(cat)}`);
    }
  };

  const handleReset = () => {
    setSelectedCategory("All Releases");
    setOnlyNewDrops(false);
    setMaxPrice(500);
    setSelectedSize("");
    setSortBy("featured");
    setSearchQuery("");
    router.push("/shop");
  };

  const pageTitle = onlyNewDrops ? "New Drops" : selectedCategory;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Sticky Left Sidebar Filters */}
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:sticky lg:top-24 lg:col-span-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-950">
              <SlidersHorizontal className="h-3.5 w-3.5 text-blue-600" />
              <span>Filters</span>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          </div>

          {/* Categories */}
          <div className="mt-5">
            <h3 className="text-xs font-bold text-slate-900">Categories</h3>
            <div className="mt-3 space-y-1">
              {CATEGORIES.map((cat) => {
                const isActive = !onlyNewDrops && selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryClick(cat)}
                    className={`block w-full rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                      isActive
                        ? "bg-blue-50 font-bold text-blue-600"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Max Price Range */}
          <div className="mt-6 border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-900">Max Price</span>
              <span className="text-blue-600">{formatPrice(maxPrice)}</span>
            </div>
            <input
              type="range"
              min="50"
              max="500"
              step="10"
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="mt-3 w-full cursor-pointer accent-blue-600"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-400">
              <span>{formatPrice(50)}</span>
              <span>{formatPrice(500)}</span>
            </div>
          </div>

          {/* Apparel Size */}
          <div className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="text-xs font-bold text-slate-900">Apparel Size</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {SIZES.map((sz) => {
                const active = selectedSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(active ? "" : sz)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? "border-slate-950 bg-slate-950 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right Product Grid */}
        <div className="lg:col-span-9">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-extrabold text-slate-950">
                {pageTitle}
              </h1>
              <p className="text-xs text-slate-500">
                Showing {filteredProducts.length}{" "}
                {filteredProducts.length === 1 ? "release" : "releases"}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 outline-none focus:border-blue-600"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center">
              <Search className="mx-auto h-8 w-8 text-slate-300" />
              <h3 className="mt-3 text-base font-bold text-slate-900">
                No releases match your filters
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Try increasing the max price or resetting your active filters.
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product, idx) => (
                <ProductCard
                  key={product.id || product._id || idx}
                  product={product}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-500">
          Loading catalog...
        </div>
      }
    >
      <ShopContent />
    </Suspense>
  );
}
