"use client";

import { useState } from "react";
import Link from "next/link";
import {
  X,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Lock,
  Sparkles,
  ShoppingBag,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";

export default function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    isCartOpen,
    setIsCartOpen,
    updateCartQty,
    removeFromCart,
    storeSettings,
    formatPrice,
  } = useStore();

  const [promoCode, setPromoCode] = useState("");
  const [discountApplied, setDiscountApplied] = useState(false);

  if (!isCartOpen) return null;

  const freeShippingThreshold = Number(
    storeSettings?.freeShippingThreshold ?? 150
  );
  const flatShippingFee = Number(storeSettings?.shippingFlatFee ?? 15);

  const remainingForFreeShipping = Math.max(
    0,
    freeShippingThreshold - cartSubtotal
  );
  const progressPercent = Math.min(
    100,
    (cartSubtotal / Math.max(1, freeShippingThreshold)) * 100
  );

  const discountAmount = discountApplied ? Math.round(cartSubtotal * 0.1) : 0;
  const finalTotal = Math.max(0, cartSubtotal - discountAmount);
  const shippingCost = remainingForFreeShipping === 0 ? 0 : flatShippingFee;

  const handleApplyPromo = (e) => {
    e.preventDefault();
    if (promoCode.trim().length > 0) {
      setDiscountApplied(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={() => setIsCartOpen(false)}
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-bold text-slate-950">
              Your Cart ({cartCount} {cartCount === 1 ? "Item" : "Items"})
            </h2>
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-100 bg-slate-50 px-6 py-3.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-slate-800">
              <Sparkles className="h-3.5 w-3.5 text-blue-600" />
              {remainingForFreeShipping === 0
                ? "You unlocked Free Express Shipping!"
                : `Add ${formatPrice(remainingForFreeShipping)} more for Free Express Shipping`}
            </span>
            <span className="text-blue-600">{Math.round(progressPercent)}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                Your cart is empty
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Explore our latest curated streetwear and tech drops.
              </p>
              <Link
                href="/shop"
                onClick={() => setIsCartOpen(false)}
                className="mt-6 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Browse Releases
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              {cart.map((item, idx) => (
                <div
                  key={`${item.product.id}-${item.selectedColor}-${item.selectedSize}`}
                  className="flex gap-4 border-b border-slate-100 pb-5 last:border-none"
                >
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    className="h-20 w-20 shrink-0 rounded-xl bg-slate-100 object-cover"
                  />
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          href={`/products/${item.product.id}`}
                          onClick={() => setIsCartOpen(false)}
                          className="text-sm font-bold text-slate-900 hover:text-blue-600"
                        >
                          {item.product.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.selectedColor} • {item.selectedSize}
                        </p>
                      </div>
                      <button
                        onClick={() => removeFromCart(idx)}
                        className="text-slate-400 transition hover:text-red-500"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                        <button
                          onClick={() => updateCartQty(idx, -1)}
                          className="p-1.5 text-slate-600 hover:text-slate-950"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="px-2.5 text-xs font-bold text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateCartQty(idx, 1)}
                          className="p-1.5 text-slate-600 hover:text-slate-950"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-slate-950">
                        {formatPrice(
                          Number(item.product.price ?? 0) * item.quantity
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50/70 px-6 py-5">
            <form onSubmit={handleApplyPromo} className="flex gap-2">
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="Enter promo code (try LUMINA10)"
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-blue-600"
              />
              <button
                type="submit"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
              >
                {discountApplied ? "Applied" : "Apply"}
              </button>
            </form>

            <div className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-900">
                  {formatPrice(cartSubtotal)}
                </span>
              </div>
              {discountApplied && (
                <div className="flex justify-between text-emerald-600">
                  <span>Promo Discount (10%)</span>
                  <span className="font-semibold">
                    -{formatPrice(discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-bold text-emerald-600">
                  {shippingCost === 0 ? "FREE" : formatPrice(shippingCost)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-bold text-slate-950">
                <span>Total</span>
                <span>{formatPrice(finalTotal + shippingCost)}</span>
              </div>
            </div>

            <Link
              href="/checkout"
              onClick={() => setIsCartOpen(false)}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <button
              onClick={() => setIsCartOpen(false)}
              className="mt-3 w-full text-center text-xs font-semibold text-slate-600 hover:text-slate-950"
            >
              ‹ Continue Shopping
            </button>

            <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <Lock className="h-3 w-3" />
              <span>Secure Checkout • 30-Day Returns • Klarna Available</span>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}