"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/context/StoreContext";

export default function Footer() {
  const pathname = usePathname();
  const { storeSettings, formatPrice, currencyCode } = useStore();

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/auth")) {
    return null;
  }

  const brandName = storeSettings?.storeName || "LUMINA // CURATED";
  const brandDesc =
    storeSettings?.description ||
    "Curated architectural essentials and modern everyday goods designed to endure.";
  const supportEmail =
    storeSettings?.supportEmail || "support@lumina-curated.com";
  const freeThreshold = Number(storeSettings?.freeShippingThreshold ?? 150);

  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                <div className="h-3.5 w-3.5 rotate-45 border-2 border-white" />
              </div>
              <span className="text-sm font-extrabold uppercase tracking-wider text-slate-950">
                {brandName}
              </span>
            </div>
            <p className="mt-4 max-w-xs text-xs leading-relaxed text-slate-500">
              {brandDesc}
            </p>
            <p className="mt-2 text-xs font-medium text-slate-500">
              Support: <span className="text-slate-800">{supportEmail}</span>
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-950">
              Shop
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs text-slate-500">
              <li>
                <Link href="/shop" className="hover:text-slate-950">
                  All Products
                </Link>
              </li>
              <li>
                <Link
                  href={{ pathname: "/shop", query: { category: "Outerwear" } }}
                  className="hover:text-slate-950"
                >
                  Outerwear
                </Link>
              </li>
              <li>
                <Link
                  href={{
                    pathname: "/shop",
                    query: { category: "Accessories" },
                  }}
                  className="hover:text-slate-950"
                >
                  Accessories
                </Link>
              </li>
              <li>
                <Link
                  href={{
                    pathname: "/shop",
                    query: { category: "Tech & Audio" },
                  }}
                  className="hover:text-slate-950"
                >
                  Tech &amp; Audio
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-950">
              Account
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs text-slate-500">
              <li>
                <Link href="/account" className="hover:text-slate-950">
                  Member Profile
                </Link>
              </li>
              <li>
                <Link href="/order-success" className="hover:text-slate-950">
                  Order Tracking
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="hover:text-slate-950">
                  Checkout
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-950">
              Operations
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs text-slate-500">
              <li>
                <Link href="/admin" className="hover:text-slate-950">
                  Admin Dashboard
                </Link>
              </li>
              <li>
                <Link href="/admin/products" className="hover:text-slate-950">
                  Inventory Manager
                </Link>
              </li>
              <li>
                <Link href="/admin/orders" className="hover:text-slate-950">
                  Orders Fulfillment
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© 2026 {brandName}. All rights reserved.</p>
          <p>
            Free Express Shipping on orders over {formatPrice(freeThreshold)} (
            {currencyCode})
          </p>
        </div>
      </div>
    </footer>
  );
}