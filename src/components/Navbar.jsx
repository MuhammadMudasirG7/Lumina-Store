"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Heart,
  ShoppingBag,
  Menu,
  X,
  LayoutDashboard,
  LogOut,
  LogIn,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";

const NAV_LINKS = [
  { name: "New Drops", href: "/shop?filter=new" },
  { name: "Streetwear", href: "/shop?category=Streetwear" },
  { name: "Tech", href: "/shop?category=Tech+%26+Audio" },
  { name: "Accessories", href: "/shop?category=Accessories" },
  { name: "All Releases", href: "/shop" },
];

function UserAvatar({ user, sizeClass = "h-6 w-6", textClass = "text-[11px]" }) {
  if (user?.avatar) {
    return (
      <img
        src={user.avatar}
        alt={user.name || "User"}
        className={`${sizeClass} shrink-0 rounded-full object-cover ring-1 ring-blue-500/40`}
      />
    );
  }

  return (
    <span
      className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-full bg-blue-600 ${textClass} font-bold text-white`}
    >
      {user?.name?.charAt(0)?.toUpperCase() || "U"}
    </span>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    cartCount,
    setIsCartOpen,
    wishlist,
    searchQuery,
    setSearchQuery,
    user,
    logoutUser,
    storeSettings,
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/auth")) {
    return null;
  }

  const activeUser = mounted ? user : null;
  const firstName = activeUser?.name?.trim()?.split(" ")[0] || "Account";

  // Split "Lumina // Curated" into top primary word & bottom "// SUBTITLE"
  const rawStoreName = (storeSettings?.storeName || "LUMINA // CURATED").trim();
  const parts = rawStoreName.split("//");
  const primaryBrand = (parts[0] || "LUMINA").trim().toUpperCase();
  const secondaryBrand = parts[1]
    ? `// ${parts[1].trim().toUpperCase()}`
    : "// CURATED";

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    router.push("/shop");
  };

  const handleCartClick = () => {
    if (!activeUser) {
      router.push("/auth");
      return;
    }
    setIsCartOpen(true);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-xl p-2 text-slate-700 hover:bg-slate-100 md:hidden"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>

            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
                <div className="h-4 w-4 rotate-45 border-2 border-blue-400" />
              </div>
              <div>
                <span className="block text-base font-bold leading-none tracking-wider text-slate-950">
                  {primaryBrand}
                </span>
                <span className="text-[10px] font-semibold tracking-[0.2em] text-slate-400">
                  {secondaryBrand}
                </span>
              </div>
            </Link>
          </div>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className="transition hover:text-slate-950"
              >
                {link.name}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <form onSubmit={handleSearchSubmit} className="relative hidden sm:block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, brands..."
              className="w-48 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-sm text-slate-900 outline-none transition focus:w-60 focus:border-blue-600 focus:bg-white"
            />
          </form>

          <Link
            href="/admin"
            title="Admin Panel"
            className="hidden items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 xl:flex"
          >
            <LayoutDashboard className="h-3.5 w-3.5 text-blue-600" />
            <span>Admin</span>
          </Link>

          {activeUser ? (
            <>
              <Link
                href="/account?tab=wishlist"
                className="relative rounded-xl p-2.5 text-slate-700 transition hover:bg-slate-100"
                title="Saved Wishlist"
              >
                <Heart className="h-5 w-5" />
                {wishlist.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-blue-600" />
                )}
              </Link>

              {/* Desktop Profile Avatar + Live Name */}
              <Link
                href="/account"
                className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-2 pr-3 text-xs font-bold text-slate-800 transition hover:bg-slate-100 sm:flex"
                title="Account Dashboard"
              >
                <UserAvatar user={activeUser} />
                <span>{firstName}</span>
              </Link>

              <button
                type="button"
                onClick={logoutUser}
                title="Sign Out"
                className="rounded-xl p-2.5 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <Link
              href="/auth"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-100"
            >
              <LogIn className="h-3.5 w-3.5 text-blue-600" />
              <span>Sign In</span>
            </Link>
          )}

          <button
            type="button"
            onClick={handleCartClick}
            className="relative flex items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <ShoppingBag className="h-4 w-4 text-blue-400" />
            <span>{activeUser ? cartCount : 0}</span>
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <form onSubmit={handleSearchSubmit} className="relative mb-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-4 text-sm outline-none focus:border-blue-600"
            />
          </form>
          <div className="flex flex-col space-y-2.5">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-2 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                {link.name}
              </Link>
            ))}
            <div className="flex gap-2 border-t border-slate-100 pt-2">
              {activeUser ? (
                <Link
                  href="/account"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800"
                >
                  <UserAvatar
                    user={activeUser}
                    sizeClass="h-5 w-5"
                    textClass="text-[10px]"
                  />
                  <span>My Profile ({firstName})</span>
                </Link>
              ) : (
                <Link
                  href="/auth"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2 text-center text-xs font-semibold text-slate-700"
                >
                  Sign In / Register
                </Link>
              )}
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 rounded-xl bg-slate-900 py-2 text-center text-xs font-semibold text-white"
              >
                Admin Panel
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
