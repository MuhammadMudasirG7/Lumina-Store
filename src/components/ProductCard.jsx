"use client";

import Link from "next/link";
import { Heart, ShoppingBag, Star } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export default function ProductCard({ product }) {
  const { addToCart, wishlist, toggleWishlist, formatPrice } = useStore();
  if (!product) return null;

  const productId = product.id || product._id;
  const isLiked = wishlist.includes(productId);
  const ratingValue = Number(product.rating ?? 5.0).toFixed(1);
  const priceValue = Number(product.price ?? 0);

  return (
    <div className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 transition hover:-translate-y-1 hover:shadow-lg">
      <div>
        <div className="relative overflow-hidden rounded-xl bg-slate-100">
          {product.badge && (
            <span className="absolute left-3 top-3 z-10 rounded-md bg-white/95 px-2.5 py-1 text-[10px] font-bold tracking-wider text-blue-600 shadow-2xs backdrop-blur">
              {product.badge}
            </span>
          )}
          <button
            onClick={() => toggleWishlist(productId)}
            aria-label="Toggle wishlist"
            className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-slate-600 shadow-2xs backdrop-blur transition hover:text-red-500"
          >
            <Heart
              className={`h-4 w-4 ${
                isLiked ? "fill-red-500 text-red-500" : ""
              }`}
            />
          </button>

          <Link href={`/products/${productId}`}>
            <img
              src={product.image}
              alt={product.name}
              className="h-56 w-full object-cover transition duration-300 group-hover:scale-105"
            />
          </Link>
        </div>

        <div className="mt-4 flex items-start justify-between gap-2">
          <div>
            <Link
              href={`/products/${productId}`}
              className="text-sm font-bold text-slate-900 transition hover:text-blue-600"
            >
              {product.name}
            </Link>
            <p className="mt-0.5 text-xs text-slate-500">{product.subtitle}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1 text-xs font-semibold text-amber-500">
            <span>{ratingValue}</span>
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <div className="flex items-baseline gap-2">
          <span className="text-base font-bold text-slate-950">
            {formatPrice(priceValue)}
          </span>
          {product.compareAtPrice && (
            <span className="text-xs text-slate-400 line-through">
              {formatPrice(product.compareAtPrice)}
            </span>
          )}
        </div>
        <button
          onClick={() => addToCart({ ...product, id: productId }, 1)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-900 transition hover:bg-blue-600 hover:text-white"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          <span>Quick Add</span>
        </button>
      </div>
    </div>
  );
}
