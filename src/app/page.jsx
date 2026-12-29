"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Headphones,
  Shirt,
  Watch,
  Briefcase,
  Footprints,
  Sparkles,
} from "lucide-react";
import OnboardingFlow from "@/components/OnboardingFlow";
import ProductCard from "@/components/ProductCard";
import { useStore } from "@/context/StoreContext";

const CATEGORIES = [
  { name: "Streetwear", icon: Shirt, filter: "Streetwear" },
  { name: "Audio & Tech", icon: Headphones, filter: "Tech & Audio" },
  { name: "Outerwear", icon: Sparkles, filter: "Outerwear" },
  { name: "Footwear", icon: Footprints, filter: "Streetwear" },
  { name: "Accessories", icon: Briefcase, filter: "Accessories" },
  { name: "Wearables", icon: Watch, filter: "Tech & Audio" },
];

export default function HomePage() {
  const { products, user } = useStore();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("Audio & Tech");

  useEffect(() => {
    const hasSeenIntro = localStorage.getItem("lumina_intro_seen");
    if (!hasSeenIntro) {
      setShowOnboarding(true);
    }
  }, []);

  const handleCompleteOnboarding = () => {
    localStorage.setItem("lumina_intro_seen", "true");
    setShowOnboarding(false);
  };

  const featuredProducts = products.slice(0, 4);

  return (
    <>
      {showOnboarding && (
        <OnboardingFlow onComplete={handleCompleteOnboarding} />
      )}

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 p-8 text-white shadow-xl md:p-14">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-block rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold tracking-widest text-blue-400">
                  04 // FALL-WINTER CURATED DROP
                </span>
                {user && (
                  <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-bold text-emerald-300">
                    Welcome, {user.name}
                  </span>
                )}
              </div>

              <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
                THE NEW ERA OF URBAN ESSENTIALS
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300">
                An exclusive curation of technical streetwear, precision audio,
                and everyday tech hardware engineered for modern life.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:bg-blue-500"
                >
                  <span>Shop Collection</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {!user && (
                  <Link
                    href="/auth"
                    className="rounded-xl border border-slate-700 bg-slate-800/60 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    Sign In / Register
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <Link
                href="/products/lumina-audio-pro"
                className="block overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur transition hover:border-blue-500/40"
              >
                <img
                  src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80"
                  alt="Lumina Audio Pro"
                  className="h-72 w-full rounded-xl object-cover"
                />
                <div className="mt-4 flex items-center justify-between px-1">
                  <div>
                    <p className="text-xs font-semibold tracking-wider text-blue-400">
                      FEATURED HARDWARE
                    </p>
                    <p className="text-base font-bold">
                      Lumina Audio Pro Studio
                    </p>
                  </div>
                  <span className="rounded-lg bg-blue-600 px-3 py-1 text-sm font-bold">
                    $299
                  </span>
                </div>
              </Link>
            </div>
          </div>
        </section>

        <section className="mt-12">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Trending Categories
            </h2>
            <Link
              href="/shop"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Browse Catalog →
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {CATEGORIES.map((category) => {
              const Icon = category.icon;
              const isActive = selectedCategory === category.name;
              return (
                <Link
                  key={category.name}
                  href={`/shop?category=${encodeURIComponent(category.filter)}`}
                  onClick={() => setSelectedCategory(category.name)}
                  className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                    isActive
                      ? "border-blue-600 bg-blue-50/60 text-blue-700 shadow-sm"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      isActive
                        ? "bg-blue-600 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-semibold">{category.name}</span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="mt-12">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Featured Releases
              </h2>
              <p className="text-sm text-slate-500">
                Curated picks across tech and outerwear
              </p>
            </div>
            <Link
              href="/shop"
              className="text-sm font-semibold text-blue-600 transition hover:text-blue-700"
            >
              View All ({products.length}) →
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product, idx) => (
              <ProductCard
                key={product.id || product._id || `featured-${idx}`}
                product={product}
              />
            ))}
          </div>
        </section>
      </div>
    </>
  );
}