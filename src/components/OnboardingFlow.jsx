"use client";

import { useState, useEffect } from "react";
import { ArrowRight, Sparkles, ShieldCheck, Truck, Layers } from "lucide-react";

const SLIDES = [
  {
    id: 1,
    tag: "01 // CURATED ESSENTIALS",
    title: "Engineered for Modern Living",
    description:
      "Discover technical streetwear, precision audio, and everyday hardware selected for durability and minimalist form.",
    icon: Layers,
    accent: "from-slate-900 via-slate-800 to-blue-950",
  },
  {
    id: 2,
    tag: "02 // LIMITED RELEASES",
    title: "Exclusive Drops & Early Access",
    description:
      "Get instant notifications on seasonal capsules and numbered hardware editions before they sell out.",
    icon: Sparkles,
    accent: "from-slate-950 via-blue-950 to-slate-900",
  },
  {
    id: 3,
    tag: "03 // SEAMLESS DELIVERY",
    title: "Carbon-Neutral Global Express",
    description:
      "Enjoy complimentary express shipping on orders over $150 with real-time hub tracking and 30-day returns.",
    icon: Truck,
    accent: "from-slate-900 via-slate-950 to-blue-900",
  },
];

export default function OnboardingFlow({ onComplete }) {
  const [stage, setStage] = useState("splash");
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setStage("carousel");
    }, 2200);
    return () => clearTimeout(timer);
  }, []);

  const handleNext = () => {
    if (currentSlide < SLIDES.length - 1) {
      setCurrentSlide((prev) => prev + 1);
    } else {
      onComplete();
    }
  };

  if (stage === "splash") {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 text-white">
        <div className="flex flex-col items-center gap-4 animate-logo-reveal">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 shadow-lg shadow-blue-600/30">
            <div className="h-7 w-7 rotate-45 border-4 border-white" />
          </div>
          <div className="text-center">
            <h1 className="text-3xl font-bold tracking-[0.15em]">LUMINA</h1>
            <p className="mt-1 text-xs font-medium tracking-[0.35em] text-blue-400">
              CURATED
            </p>
          </div>
        </div>

        <div className="mt-10 h-1 w-48 overflow-hidden rounded-full bg-slate-800">
          <div className="h-full bg-blue-500 animate-progress-fill" />
        </div>
      </div>
    );
  }

  const slide = SLIDES[currentSlide];
  const Icon = slide.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div
            className={`flex flex-col justify-between bg-gradient-to-br ${slide.accent} p-8 text-white md:p-12`}
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
                <div className="h-3.5 w-3.5 rotate-45 border-2 border-white" />
              </div>
              <span className="text-sm font-bold tracking-widest">LUMINA</span>
            </div>

            <div className="my-12 flex flex-col items-start">
              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-500/30 bg-blue-600/20 text-blue-400">
                <Icon className="h-8 w-8" />
              </div>
              <span className="text-xs font-semibold tracking-widest text-blue-400">
                {slide.tag}
              </span>
              <h2 className="mt-3 text-3xl font-bold leading-tight">
                {slide.title}
              </h2>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-blue-400" />
              <span>Verified Authentic Releases</span>
            </div>
          </div>

          <div className="flex flex-col justify-between bg-white p-8 text-slate-900 md:p-12">
            <div className="flex justify-end">
              <button
                onClick={onComplete}
                className="text-xs font-semibold uppercase tracking-wider text-slate-400 transition hover:text-slate-900"
              >
                Skip Intro
              </button>
            </div>

            <div className="my-8">
              <p className="text-base leading-relaxed text-slate-600">
                {slide.description}
              </p>

              <div className="mt-8 flex items-center gap-2">
                {SLIDES.map((item, idx) => (
                  <button
                    key={item.id}
                    onClick={() => setCurrentSlide(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      idx === currentSlide
                        ? "w-8 bg-blue-600"
                        : "w-2 bg-slate-200 hover:bg-slate-300"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-4">
              <span className="text-xs font-medium text-slate-400">
                Step {currentSlide + 1} of {SLIDES.length}
              </span>
              <button
                onClick={handleNext}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700"
              >
                <span>
                  {currentSlide === SLIDES.length - 1
                    ? "Enter Storefront"
                    : "Continue"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
