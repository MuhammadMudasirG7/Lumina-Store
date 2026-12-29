"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  TrendingUp,
  Package,
  Truck,
} from "lucide-react";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect") || "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [liveStats, setLiveStats] = useState({
    revenue: 0,
    ordersCount: 0,
    activeDispatch: 0,
    productsCount: 0,
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/orders", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/products", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([ordData, prodData]) => {
        const ordersList = ordData.orders || [];
        const productsList = prodData.products || [];
        const rev = ordersList.reduce(
          (sum, o) => sum + Number(o.total ?? 0),
          0
        );
        const pending = ordersList.filter(
          (o) => o.status !== "Delivered"
        ).length;

        setLiveStats({
          revenue: rev,
          ordersCount: ordersList.length,
          activeDispatch: pending,
          productsCount: productsList.length,
        });
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const data = await res.json();

      if (!data.success) {
        setError(data.error || "Invalid administrator credentials.");
        setLoading(false);
        return;
      }

      router.push(redirectTarget);
      router.refresh();
    } catch (err) {
      setError(err.message || "Authentication failed. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6fa] text-slate-900">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12">
        {/* Left Column: Clean Light Login Form */}
        <div className="flex flex-col justify-between bg-white px-6 py-8 sm:px-12 lg:col-span-6 lg:px-16 xl:px-24">
          {/* Top Brand & Back Link */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 shadow-md shadow-blue-600/25">
                <div className="h-4 w-4 rotate-45 border-2 border-white" />
              </div>
              <div>
                <span className="block text-sm font-extrabold tracking-wider text-slate-950">
                  LUMINA // ADMIN
                </span>
                <span className="text-[10px] font-bold tracking-widest text-blue-600 uppercase">
                  Control Center v2.4
                </span>
              </div>
            </div>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 transition hover:text-slate-950"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Live Store</span>
            </Link>
          </div>

          {/* Form Container */}
          <div className="mx-auto my-12 w-full max-w-md">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Protected Administrator Access</span>
            </span>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950">
              Sign in to Dashboard
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Enter your authorized admin email and password to manage orders,
              rider dispatch, inventory, and analytics.
            </p>

            {error && (
              <div className="mt-5 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700">
                  Admin Email Address
                </label>
                <div className="relative mt-1.5">
                  <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@lumina-curated.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-10 pr-4 text-sm text-slate-950 outline-none transition focus:border-blue-600 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700">Password</label>
                  <span className="text-[11px] font-medium text-slate-400">
                    HTTP-Only Encrypted Session
                  </span>
                </div>
                <div className="relative mt-1.5">
                  <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPass ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-10 pr-11 text-sm text-slate-950 outline-none transition focus:border-blue-600 focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-800"
                  >
                    {showPass ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-blue-600"
                  />
                  <span>Keep session active for 7 days</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {loading ? "Authenticating..." : "Sign In to Control Center"}
                </span>
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          </div>

          {/* Bottom Security Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-5 text-[11px] text-slate-400">
            <span>© 2026 Lumina Curated Operations</span>
            <span className="font-semibold text-slate-500">
              Edge Middleware Protected • MongoDB Synced
            </span>
          </div>
        </div>

        {/* Right Column: Dark Obsidian Live Telemetry Preview Panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-12 text-white lg:col-span-6 lg:flex xl:p-16">
          {/* Subtle Ambient Radial Glow */}
          <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-indigo-600/15 blur-3xl" />

          {/* Top Status Pill */}
          <div className="relative z-10 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11px] font-bold tracking-wider text-emerald-400">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              MONGODB CLUSTER ONLINE
            </span>
            <span className="font-mono text-xs text-slate-400">
              256-BIT HMAC-SHA256
            </span>
          </div>

          {/* Center Preview Dashboard Card */}
          <div className="relative z-10 my-auto space-y-6">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight text-white">
                Real-Time Store Operations &amp; Rider Dispatch.
              </h2>
              <p className="mt-2 max-w-lg text-xs leading-relaxed text-slate-400">
                Monitor live revenue, manage warehouse stock levels, and
                coordinate instant customer deliveries from a single unified
                console.
              </p>
            </div>

            {/* Live Metrics Glass Card */}
            <div className="space-y-4 rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <span className="text-[11px] font-semibold text-slate-400">
                    Live Store Revenue
                  </span>
                  <p className="mt-0.5 text-3xl font-extrabold text-white">
                    ${liveStats.revenue.toFixed(2)}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-400">
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>Live Stream</span>
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-1 text-xs">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <Package className="h-3.5 w-3.5 text-blue-400" />
                    <span className="text-[11px]">Total Orders</span>
                  </div>
                  <p className="mt-1.5 text-xl font-extrabold text-white">
                    {liveStats.ordersCount}
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <Truck className="h-3.5 w-3.5 text-amber-400" />
                    <span className="text-[11px]">To Dispatch</span>
                  </div>
                  <p className="mt-1.5 text-xl font-extrabold text-white">
                    {liveStats.activeDispatch}
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-[11px]">Catalog SKUs</span>
                  </div>
                  <p className="mt-1.5 text-xl font-extrabold text-white">
                    {liveStats.productsCount}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Quote / System Note */}
          <div className="relative z-10 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-xs">
            <p className="font-bold text-white">
              Restricted Administrative Zone
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
              All administrative sessions are verified via signed HTTP-only
              cookies and protected at the Next.js Edge layer.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f4f6fa] text-xs font-bold text-slate-500">
          Loading Admin Control Center...
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}