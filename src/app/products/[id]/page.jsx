"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Star,
  Heart,
  ShoppingBag,
  Plus,
  Minus,
  Check,
  Truck,
  ShieldCheck,
  RotateCcw,
  ChevronDown,
  ArrowLeft,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import ProductCard from "@/components/ProductCard";

const NAMED_PALETTE = [
  { name: "Obsidian Black", r: 22, g: 24, b: 29 },
  { name: "Charcoal Slate", r: 64, g: 70, b: 82 },
  { name: "Ivory Cream", r: 238, g: 232, b: 220 },
  { name: "Pure White", r: 245, g: 246, b: 248 },
  { name: "Sand Beige", r: 205, g: 184, b: 158 },
  { name: "Warm Camel", r: 176, g: 130, b: 88 },
  { name: "Espresso Brown", r: 92, g: 58, b: 42 },
  { name: "Blush Pink", r: 224, g: 156, b: 168 },
  { name: "Dusty Rose", r: 194, g: 118, b: 132 },
  { name: "Crimson Red", r: 185, g: 42, b: 56 },
  { name: "Maroon Wine", r: 118, g: 32, b: 48 },
  { name: "Rust Terracotta", r: 188, g: 88, b: 56 },
  { name: "Mustard Gold", r: 206, g: 164, b: 58 },
  { name: "Sage Olive", r: 118, g: 134, b: 102 },
  { name: "Emerald Green", r: 24, g: 118, b: 84 },
  { name: "Forest Green", r: 28, g: 74, b: 56 },
  { name: "Teal Peacock", r: 26, g: 116, b: 128 },
  { name: "Sky Blue", r: 112, g: 168, b: 218 },
  { name: "Cobalt Blue", r: 37, g: 99, b: 235 },
  { name: "Midnight Navy", r: 28, g: 42, b: 78 },
  { name: "Lavender Mist", r: 168, g: 152, b: 204 },
  { name: "Royal Plum", r: 104, g: 48, b: 118 },
];

function findClosestColorName(r, g, b) {
  let best = NAMED_PALETTE[0];
  let minDist = Infinity;
  for (const entry of NAMED_PALETTE) {
    const dist =
      (r - entry.r) ** 2 + (g - entry.g) ** 2 + (b - entry.b) ** 2;
    if (dist < minDist) {
      minDist = dist;
      best = entry;
    }
  }
  return best.name;
}

function extractDominantSwatch(src, fallbackIndex) {
  return new Promise((resolve) => {
    const fallbackSwatches = [
      { name: "Edition 01", hex: "#1e293b" },
      { name: "Edition 02", hex: "#2563eb" },
      { name: "Edition 03", hex: "#dc2626" },
      { name: "Edition 04", hex: "#059669" },
    ];
    const fallback = fallbackSwatches[fallbackIndex % fallbackSwatches.length];

    if (!src) {
      resolve(fallback);
      return;
    }

    const img = new Image();
    img.crossOrigin = "Anonymous";

    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const size = 64;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, size, size);

        // Sample the center 60% of the image where the dress/product sits
        const start = Math.floor(size * 0.2);
        const span = Math.floor(size * 0.6);
        const { data } = ctx.getImageData(start, start, span, span);

        const buckets = new Map();

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 128) continue;

          // Quantize into color bins so dominant garment tone wins over studio background
          const qr = Math.round(r / 24) * 24;
          const qg = Math.round(g / 24) * 24;
          const qb = Math.round(b / 24) * 24;
          const key = `${qr},${qg},${qb}`;

          // Slightly boost colorful or deep garment pixels over near-white studio walls
          const isStudioWall = r > 232 && g > 232 && b > 232;
          const weight = isStudioWall ? 0.25 : 1.5;

          const existing = buckets.get(key) || {
            weight: 0,
            rSum: 0,
            gSum: 0,
            bSum: 0,
            count: 0,
          };
          existing.weight += weight;
          existing.rSum += r;
          existing.gSum += g;
          existing.bSum += b;
          existing.count += 1;
          buckets.set(key, existing);
        }

        let topBucket = null;
        for (const bucket of buckets.values()) {
          if (!topBucket || bucket.weight > topBucket.weight) {
            topBucket = bucket;
          }
        }

        if (!topBucket || topBucket.count === 0) {
          resolve(fallback);
          return;
        }

        const avgR = Math.min(255, Math.round(topBucket.rSum / topBucket.count));
        const avgG = Math.min(255, Math.round(topBucket.gSum / topBucket.count));
        const avgB = Math.min(255, Math.round(topBucket.bSum / topBucket.count));

        const hex = `#${[avgR, avgG, avgB]
          .map((v) => v.toString(16).padStart(2, "0"))
          .join("")}`;

        resolve({
          name: findClosestColorName(avgR, avgG, avgB),
          hex,
        });
      } catch {
        resolve(fallback);
      }
    };

    img.onerror = () => resolve(fallback);
    img.src = src;
  });
}

function ProductDetailContent() {
  const params = useParams();
  const {
    products,
    addToCart,
    wishlist,
    toggleWishlist,
    formatPrice,
    storeSettings,
  } = useStore();

  const product =
    products.find(
      (item) =>
        String(item.id) === String(params?.id) ||
        String(item._id) === String(params?.id)
    ) || products[0];

  const primaryImage = Array.isArray(product?.image)
    ? product.image[0]
    : product?.image || "";

  // Read the 4 real uploaded images from product.gallery
  const galleryImages = (() => {
    const raw =
      Array.isArray(product?.gallery) && product.gallery.length > 0
        ? product.gallery.filter(Boolean)
        : Array.isArray(product?.image) && product.image.length > 0
        ? product.image.filter(Boolean)
        : primaryImage
        ? [primaryImage]
        : [];
    if (raw.length === 0) return [];
    const filled = [...raw];
    while (filled.length < 4) {
      filled.push(raw[filled.length % raw.length]);
    }
    return filled.slice(0, 4);
  })();

  const [detectedSwatches, setDetectedSwatches] = useState([
    { name: "View 01", hex: "#0f172a" },
    { name: "View 02", hex: "#475569" },
    { name: "View 03", hex: "#94a3b8" },
    { name: "View 04", hex: "#cbd5e1" },
  ]);

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState(
    product?.sizes?.[0] || "One Size"
  );
  const [quantity, setQuantity] = useState(1);
  const [openAccordion, setOpenAccordion] = useState("specs");

  // Automatically extract each image's real color for the 4 circles
  useEffect(() => {
    let cancelled = false;
    if (galleryImages.length === 0) return;

    Promise.all(
      galleryImages.map((src, idx) => extractDominantSwatch(src, idx))
    ).then((swatches) => {
      if (!cancelled) {
        setDetectedSwatches(swatches);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [galleryImages.join("|")]);

  useEffect(() => {
    setSelectedImageIdx(0);
    setSelectedSize(product?.sizes?.[0] || "One Size");
  }, [product?.id, product?._id]);

  if (!product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-slate-500">
        Loading product details...
      </div>
    );
  }

  const productId = product.id || product._id;
  const ratingValue = Number(product.rating ?? 5.0).toFixed(1);
  const reviewsCount = Number(product.reviews ?? 24);
  const priceValue = Number(product.price ?? 0);
  const comparePriceValue = product.compareAtPrice
    ? Number(product.compareAtPrice)
    : null;
  const freeThreshold = Number(storeSettings?.freeShippingThreshold ?? 150);

  const activeSwatch =
    detectedSwatches[selectedImageIdx] || detectedSwatches[0];
  const displayImage =
    galleryImages[selectedImageIdx] || galleryImages[0] || primaryImage;

  const isLiked = wishlist.includes(productId);
  const relatedProducts = products
    .filter((item) => (item.id || item._id) !== productId)
    .slice(0, 4);

  const accordions = [
    {
      key: "specs",
      title: "Specifications",
      content:
        "Precision-engineered materials tested for daily durability. Includes serialized authenticity certificate and serialized hardware warranty.",
    },
    {
      key: "shipping",
      title: "Shipping & Returns",
      content: `Complimentary carbon-neutral express courier on all orders over ${formatPrice(
        freeThreshold
      )}. Hassle-free 30-day returns in original packaging.`,
    },
    {
      key: "box",
      title: "What's in the Box",
      content: `${product.name}, protective travel pouch, and authenticity card.`,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <nav className="flex items-center gap-2 text-xs text-slate-400">
          <Link href="/" className="hover:text-slate-900">
            Home
          </Link>
          <span>/</span>
          <Link
            href={`/shop?category=${encodeURIComponent(
              product.category || "All Releases"
            )}`}
            className="hover:text-slate-900"
          >
            {product.category || "Releases"}
          </Link>
          <span>/</span>
          <span className="font-semibold text-slate-700">{product.name}</span>
        </nav>

        <Link
          href="/shop"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Releases</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-4">
            {product.badge && (
              <span className="absolute left-6 top-6 z-10 rounded-lg bg-blue-50 px-3 py-1 text-xs font-bold tracking-wider text-blue-600">
                {product.badge}
              </span>
            )}
            <button
              type="button"
              onClick={() => toggleWishlist(productId)}
              className="absolute right-6 top-6 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:text-red-500"
            >
              <Heart
                className={`h-5 w-5 ${
                  isLiked ? "fill-red-500 text-red-500" : ""
                }`}
              />
            </button>
            <img
              src={displayImage}
              alt={`${product.name} - ${activeSwatch?.name || "Preview"}`}
              className="h-[420px] w-full rounded-2xl object-cover transition-all duration-300"
            />
          </div>

          {/* 4 Real Uploaded Gallery Thumbnails with Auto-Detected Color Labels */}
          <div className="mt-4 grid grid-cols-4 gap-3">
            {galleryImages.map((imgSrc, idx) => {
              const swatch = detectedSwatches[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`overflow-hidden rounded-xl border-2 bg-white p-1 transition ${
                    selectedImageIdx === idx
                      ? "border-blue-600 shadow-sm"
                      : "border-slate-200 opacity-75 hover:opacity-100"
                  }`}
                >
                  <img
                    src={imgSrc}
                    alt={`${product.name} - ${swatch?.name || `View ${idx + 1}`}`}
                    className="h-20 w-full rounded-lg object-cover"
                  />
                  <p className="mt-1 truncate text-center text-[10px] font-bold text-slate-700">
                    {swatch?.name || `View 0${idx + 1}`}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            {product.category || "Curated"} // {product.sku || "LUM-001"}
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1 text-sm font-bold text-slate-900">
              <div className="flex text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-amber-400" />
                ))}
              </div>
              <span className="ml-1">{ratingValue}</span>
              <span className="font-normal text-slate-500">
                ({reviewsCount} Reviews)
              </span>
            </div>
            <span className="text-xs font-semibold text-emerald-600">
              ● In Stock — Ships Tomorrow
            </span>
          </div>

          <div className="mt-6 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-slate-950">
              {formatPrice(priceValue)}
            </span>
            {comparePriceValue && (
              <span className="text-base text-slate-400 line-through">
                {formatPrice(comparePriceValue)}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            or 4 interest-free payments of{" "}
            <strong className="text-slate-800">
              {formatPrice(priceValue / 4)}
            </strong>{" "}
            with Klarna
          </p>

          <p className="mt-5 text-sm leading-relaxed text-slate-600">
            {product.description ||
              "Engineered with premium materials for daily durability, minimalist form, and seamless performance."}
          </p>

          {Array.isArray(product.highlights) && product.highlights.length > 0 && (
            <ul className="mt-4 space-y-2">
              {product.highlights.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-center gap-2 text-xs font-medium text-slate-700"
                >
                  <Check className="h-4 w-4 text-blue-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}

          {/* Auto-Detected Color Circles Synced to Each Uploaded Image */}
          <div className="mt-6 border-t border-slate-200 pt-5">
            <span className="text-xs font-bold text-slate-900">
              Color:{" "}
              <span className="font-semibold text-blue-600">
                {activeSwatch?.name}
              </span>
            </span>
            <div className="mt-2.5 flex items-center gap-3">
              {detectedSwatches.map((swatch, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  title={swatch.name}
                  className={`h-9 w-9 rounded-full border-2 shadow-xs transition ${
                    selectedImageIdx === idx
                      ? "scale-110 border-blue-600 ring-2 ring-blue-600/30"
                      : "border-slate-300 hover:scale-105"
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              ))}
            </div>
          </div>

          {Array.isArray(product.sizes) && product.sizes.length > 1 && (
            <div className="mt-6">
              <span className="text-xs font-bold text-slate-900">
                Select Size:{" "}
                <span className="font-semibold text-slate-600">
                  {selectedSize}
                </span>
              </span>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`rounded-xl border px-4 py-2 text-xs font-bold transition ${
                      selectedSize === size
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex items-center gap-3">
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-2 py-1.5">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-1.5 text-slate-600 hover:text-slate-950"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-9 text-center text-sm font-bold text-slate-900">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="p-1.5 text-slate-600 hover:text-slate-950"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                addToCart(
                  {
                    ...product,
                    id: productId,
                    price: priceValue,
                    image: displayImage,
                  },
                  quantity,
                  activeSwatch?.name || "Default",
                  selectedSize
                )
              }
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>
                Add to Cart — {formatPrice(priceValue * quantity)}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => toggleWishlist(productId)}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-xs font-bold text-slate-800 transition hover:bg-slate-50"
          >
            <Heart
              className={`h-4 w-4 ${
                isLiked ? "fill-red-500 text-red-500" : ""
              }`}
            />
            <span>{isLiked ? "Saved in Wishlist" : "Save to Wishlist"}</span>
          </button>

          <div className="mt-6 divide-y divide-slate-200 border-t border-slate-200">
            {accordions.map((section) => (
              <div key={section.key} className="py-3.5">
                <button
                  type="button"
                  onClick={() =>
                    setOpenAccordion(
                      openAccordion === section.key ? "" : section.key
                    )
                  }
                  className="flex w-full items-center justify-between text-left text-xs font-bold text-slate-900"
                >
                  <span>{section.title}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-400 transition-transform ${
                      openAccordion === section.key ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {openAccordion === section.key && (
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">
                    {section.content}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center text-[11px] font-semibold text-slate-700">
            <div className="flex flex-col items-center gap-1.5">
              <Truck className="h-4 w-4 text-blue-600" />
              <span>Free Express Shipping</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-blue-600" />
              <span>2-Year Warranty</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <RotateCcw className="h-4 w-4 text-blue-600" />
              <span>30-Day Easy Returns</span>
            </div>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-16 border-t border-slate-200 pt-10">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-slate-950">
              Complete Your Setup
            </h2>
            <Link
              href="/shop"
              className="text-xs font-bold text-blue-600 hover:underline"
            >
              View All →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((item, idx) => (
              <ProductCard
                key={item.id || item._id || `related-${idx}`}
                product={item}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function ProductDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-slate-500">
          Loading product details...
        </div>
      }
    >
      <ProductDetailContent />
    </Suspense>
  );
}