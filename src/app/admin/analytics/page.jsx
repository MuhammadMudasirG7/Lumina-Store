"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Calendar,
  Download,
  TrendingUp,
  ShoppingBag,
  Users,
  DollarSign,
  ChevronDown,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import AdminSidebar from "@/components/AdminSidebar";

const WEEK_DAYS = [
  { dayIndex: 1, short: "Mon", full: "Monday" },
  { dayIndex: 2, short: "Tue", full: "Tuesday" },
  { dayIndex: 3, short: "Wed", full: "Wednesday" },
  { dayIndex: 4, short: "Thu", full: "Thursday" },
  { dayIndex: 5, short: "Fri", full: "Friday" },
  { dayIndex: 6, short: "Sat", full: "Saturday" },
  { dayIndex: 0, short: "Sun", full: "Sunday" },
];

function getOrderDateObj(order) {
  if (order.createdAt) {
    const d = new Date(order.createdAt);
    if (!Number.isNaN(d.getTime())) return d;
  }
  if (order.date) {
    const d = new Date(order.date);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return null;
}

function toMonthKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function formatShortDate(d) {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function AdminAnalyticsPage() {
  const { products, orders, formatPrice } = useStore();
  const [now, setNow] = useState(null);
  const [userCount, setUserCount] = useState(0);
  const [rangeMode, setRangeMode] = useState("30d"); // "30d" | "month" | "week" | "all"
  const [selectedMonth, setSelectedMonth] = useState("");

  useEffect(() => {
    const current = new Date();
    setNow(current);
    setSelectedMonth(toMonthKey(current));

    const fetchUsers = () => {
      fetch("/api/admin/users", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          if (d.success && Array.isArray(d.users)) {
            setUserCount(d.users.length);
          }
        })
        .catch(() => {});
    };

    fetchUsers();
    const timer = setInterval(fetchUsers, 5000);
    return () => clearInterval(timer);
  }, []);

  const monthOptions = useMemo(() => {
    const set = new Set();
    if (selectedMonth) set.add(selectedMonth);
    orders.forEach((o) => {
      const d = getOrderDateObj(o);
      if (d) set.add(toMonthKey(d));
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [orders, selectedMonth]);

  const scopedOrders = useMemo(() => {
    if (!now || rangeMode === "all") return orders;

    if (rangeMode === "month" && selectedMonth) {
      return orders.filter((o) => {
        const d = getOrderDateObj(o);
        return d && toMonthKey(d) === selectedMonth;
      });
    }

    if (rangeMode === "30d") {
      const cutoff = new Date(now);
      cutoff.setHours(0, 0, 0, 0);
      cutoff.setDate(cutoff.getDate() - 29);
      return orders.filter((o) => {
        const d = getOrderDateObj(o);
        return d && d >= cutoff;
      });
    }

    const dayOfWeek = now.getDay();
    const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const mondayStart = new Date(now);
    mondayStart.setHours(0, 0, 0, 0);
    mondayStart.setDate(now.getDate() - diffToMonday);

    const sundayEnd = new Date(mondayStart);
    sundayEnd.setDate(mondayStart.getDate() + 6);
    sundayEnd.setHours(23, 59, 59, 999);

    return orders.filter((o) => {
      const d = getOrderDateObj(o);
      return d && d >= mondayStart && d <= sundayEnd;
    });
  }, [orders, now, rangeMode, selectedMonth]);

  const analyticsColumns = useMemo(() => {
    if (!now) return [];

    if (rangeMode === "30d") {
      const baseStart = new Date(now);
      baseStart.setHours(0, 0, 0, 0);
      baseStart.setDate(baseStart.getDate() - 29);

      const ranges = [
        { short: "Days 1–7", startOffset: 0, endOffset: 6 },
        { short: "Days 8–14", startOffset: 7, endOffset: 13 },
        { short: "Days 15–21", startOffset: 14, endOffset: 20 },
        { short: "Days 22–30", startOffset: 21, endOffset: 29 },
      ];

      const buckets = ranges.map((r, idx) => {
        const start = new Date(baseStart);
        start.setDate(baseStart.getDate() + r.startOffset);
        const end = new Date(baseStart);
        end.setDate(baseStart.getDate() + r.endOffset);
        end.setHours(23, 59, 59, 999);

        return {
          key: `30d-${idx}`,
          short: r.short,
          full: `${r.short} (${formatShortDate(start)} – ${formatShortDate(end)})`,
          start,
          end,
          isHighlight: idx === 3,
          ordersCount: 0,
          unitsSold: 0,
          revenue: 0,
        };
      });

      scopedOrders.forEach((order) => {
        const d = getOrderDateObj(order);
        if (!d) return;
        const bucket = buckets.find((b) => d >= b.start && d <= b.end);
        if (bucket) {
          bucket.ordersCount += 1;
          bucket.revenue += Number(order.total ?? 0);
          bucket.unitsSold += (order.items || []).reduce(
            (s, it) => s + Number(it.qty ?? 1),
            0
          );
        }
      });

      const maxRev = Math.max(1, ...buckets.map((b) => b.revenue));
      const totalRev = buckets.reduce((s, b) => s + b.revenue, 0);

      return buckets.map((b) => ({
        ...b,
        heightPct:
          b.revenue === 0
            ? 8
            : Math.max(16, Math.round((b.revenue / maxRev) * 100)),
        sharePct: totalRev > 0 ? Math.round((b.revenue / totalRev) * 100) : 0,
      }));
    }

    if (rangeMode === "month" && selectedMonth) {
      const [y, m] = selectedMonth.split("-").map(Number);
      const lastDayOfMonth = new Date(y, m, 0).getDate();

      const ranges = [
        { short: "Days 1–7", startDay: 1, endDay: Math.min(7, lastDayOfMonth) },
        {
          short: "Days 8–14",
          startDay: 8,
          endDay: Math.min(14, lastDayOfMonth),
        },
        {
          short: "Days 15–21",
          startDay: 15,
          endDay: Math.min(21, lastDayOfMonth),
        },
        {
          short: `Days 22–${lastDayOfMonth}`,
          startDay: 22,
          endDay: lastDayOfMonth,
        },
      ];

      const buckets = ranges.map((r, idx) => {
        const start = new Date(y, m - 1, r.startDay, 0, 0, 0, 0);
        const end = new Date(y, m - 1, r.endDay, 23, 59, 59, 999);
        const isCurrentBucket =
          now.getFullYear() === y &&
          now.getMonth() === m - 1 &&
          now.getDate() >= r.startDay &&
          now.getDate() <= r.endDay;

        return {
          key: `month-${idx}`,
          short: r.short,
          full: `${r.short} (${formatShortDate(start)} – ${formatShortDate(end)})`,
          start,
          end,
          isHighlight: isCurrentBucket,
          ordersCount: 0,
          unitsSold: 0,
          revenue: 0,
        };
      });

      scopedOrders.forEach((order) => {
        const d = getOrderDateObj(order);
        if (!d) return;
        const bucket = buckets.find((b) => d >= b.start && d <= b.end);
        if (bucket) {
          bucket.ordersCount += 1;
          bucket.revenue += Number(order.total ?? 0);
          bucket.unitsSold += (order.items || []).reduce(
            (s, it) => s + Number(it.qty ?? 1),
            0
          );
        }
      });

      const maxRev = Math.max(1, ...buckets.map((b) => b.revenue));
      const totalRev = buckets.reduce((s, b) => s + b.revenue, 0);

      return buckets.map((b) => ({
        ...b,
        heightPct:
          b.revenue === 0
            ? 8
            : Math.max(16, Math.round((b.revenue / maxRev) * 100)),
        sharePct: totalRev > 0 ? Math.round((b.revenue / totalRev) * 100) : 0,
      }));
    }

    const todayDayIdx = now.getDay();
    const cols = WEEK_DAYS.map((wd) => ({
      key: `wd-${wd.dayIndex}`,
      short: wd.short,
      full: wd.full,
      dayIndex: wd.dayIndex,
      isHighlight: wd.dayIndex === todayDayIdx,
      ordersCount: 0,
      unitsSold: 0,
      revenue: 0,
    }));

    const byDayIndex = new Map(cols.map((c) => [c.dayIndex, c]));
    scopedOrders.forEach((order) => {
      const d = getOrderDateObj(order);
      if (!d) return;
      const target = byDayIndex.get(d.getDay());
      if (target) {
        target.ordersCount += 1;
        target.revenue += Number(order.total ?? 0);
        target.unitsSold += (order.items || []).reduce(
          (s, it) => s + Number(it.qty ?? 1),
          0
        );
      }
    });

    const maxRev = Math.max(1, ...cols.map((c) => c.revenue));
    const totalRev = cols.reduce((s, c) => s + c.revenue, 0);

    return cols.map((c) => ({
      ...c,
      heightPct:
        c.revenue === 0
          ? 8
          : Math.max(16, Math.round((c.revenue / maxRev) * 100)),
      sharePct: totalRev > 0 ? Math.round((c.revenue / totalRev) * 100) : 0,
    }));
  }, [scopedOrders, now, rangeMode, selectedMonth]);

  const grossRevenue = scopedOrders.reduce(
    (sum, o) => sum + Number(o.total ?? 0),
    0
  );
  const avgOrderValue =
    scopedOrders.length > 0 ? grossRevenue / scopedOrders.length : 0;
  const deliveredCount = scopedOrders.filter(
    (o) => o.status === "Delivered"
  ).length;
  const fulfillmentRate =
    scopedOrders.length > 0
      ? Math.round((deliveredCount / scopedOrders.length) * 100)
      : 100;

  const peakColumn = useMemo(() => {
    if (analyticsColumns.length === 0) return { short: "—", revenue: 0 };
    return analyticsColumns.reduce(
      (best, cur) => (cur.revenue > best.revenue ? cur : best),
      analyticsColumns[0]
    );
  }, [analyticsColumns]);

  const categoryStats = useMemo(() => {
    const productCatMap = new Map();
    products.forEach((p) => {
      productCatMap.set(p.id, p.category || "Streetwear");
      if (p._id) productCatMap.set(String(p._id), p.category || "Streetwear");
      if (p.name)
        productCatMap.set(p.name.toLowerCase(), p.category || "Streetwear");
    });

    const totals = {
      Apparel: 0,
      Accessories: 0,
      "Tech & Audio": 0,
    };

    scopedOrders.forEach((order) => {
      (order.items || []).forEach((it) => {
        const rawCat =
          productCatMap.get(it.productId) ||
          productCatMap.get(it.name?.toLowerCase()) ||
          "Streetwear";
        const lineRev = Number(it.price ?? 0) * Number(it.qty ?? 1);

        if (rawCat === "Accessories") totals.Accessories += lineRev;
        else if (rawCat === "Tech & Audio") totals["Tech & Audio"] += lineRev;
        else totals.Apparel += lineRev;
      });
    });

    const sum = totals.Apparel + totals.Accessories + totals["Tech & Audio"];
    if (sum === 0) {
      return { apparelPct: 50, accPct: 30, techPct: 20, hasSales: false };
    }

    const apparelPct = Math.round((totals.Apparel / sum) * 100);
    const accPct = Math.round((totals.Accessories / sum) * 100);
    const techPct = Math.max(0, 100 - apparelPct - accPct);

    return { apparelPct, accPct, techPct, hasSales: true };
  }, [scopedOrders, products]);

  const topProducts = useMemo(() => {
    const salesByProduct = new Map();

    scopedOrders.forEach((order) => {
      (order.items || []).forEach((it) => {
        const key = it.name || it.productId;
        if (!key) return;
        const existing = salesByProduct.get(key) || {
          name: it.name,
          image: it.image,
          unitsSold: 0,
          revenue: 0,
        };
        const qty = Number(it.qty ?? 1);
        existing.unitsSold += qty;
        existing.revenue += Number(it.price ?? 0) * qty;
        if (!existing.image && it.image) existing.image = it.image;
        salesByProduct.set(key, existing);
      });
    });

    return products
      .map((p) => {
        const sold = salesByProduct.get(p.name) || {
          unitsSold: 0,
          revenue: 0,
        };
        return {
          ...p,
          unitsSold: sold.unitsSold,
          revenue: sold.revenue,
        };
      })
      .sort((a, b) => b.revenue - a.revenue || b.unitsSold - a.unitsSold)
      .slice(0, 5);
  }, [scopedOrders, products]);

  const donutGradient = `conic-gradient(#2563eb 0% ${categoryStats.apparelPct}%, #60a5fa ${categoryStats.apparelPct}% ${
    categoryStats.apparelPct + categoryStats.accPct
  }%, #93c5fd ${categoryStats.apparelPct + categoryStats.accPct}% 100%)`;

  const rangeSubtitle =
    rangeMode === "month" && selectedMonth
      ? new Date(
          Number(selectedMonth.split("-")[0]),
          Number(selectedMonth.split("-")[1]) - 1,
          1
        ).toLocaleDateString("en-US", { month: "long", year: "numeric" })
      : rangeMode === "30d"
      ? "Last 30 Days"
      : rangeMode === "all"
      ? "All Time"
      : "This Week (Mon – Sun)";

  const isFourWeekMode = rangeMode === "30d" || rangeMode === "month";

  return (
    <div className="flex h-screen overflow-hidden bg-[#f4f6fa] text-slate-900">
      <AdminSidebar />

      <div className="min-w-0 flex-1 overflow-y-auto p-5 sm:p-8">
        <div className="mx-auto max-w-7xl space-y-6">
          {/* Header & Period Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
                Store Analytics // {rangeSubtitle}
              </h1>
              <p className="mt-0.5 text-xs text-slate-500">
                Real-time order volume, revenue columns &amp; category analytics
                synced with MongoDB.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-bold shadow-2xs">
                {[
                  { id: "30d", label: "30 Days" },
                  { id: "month", label: "By Month" },
                  { id: "week", label: "This Week" },
                  { id: "all", label: "All Time" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRangeMode(tab.id)}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      rangeMode === tab.id
                        ? "bg-slate-950 text-white"
                        : "text-slate-600 hover:text-slate-950"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <select
                  aria-label="Select Month"
                  value={selectedMonth}
                  onChange={(e) => {
                    setSelectedMonth(e.target.value);
                    setRangeMode("month");
                  }}
                  className="appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-8 text-xs font-bold text-slate-700 shadow-2xs outline-none focus:border-blue-600"
                >
                  {monthOptions.map((mKey) => {
                    const [y, m] = mKey.split("-").map(Number);
                    const label = new Date(y, (m || 1) - 1, 1).toLocaleDateString(
                      "en-US",
                      { month: "short", year: "numeric" }
                    );
                    return (
                      <option key={mKey} value={mKey}>
                        {label}
                      </option>
                    );
                  })}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Report</span>
              </button>
            </div>
          </div>

          {/* 4 Live KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Period Revenue</span>
                <DollarSign className="h-4 w-4 text-blue-600" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-950">
                {formatPrice(grossRevenue)}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-emerald-600">
                {scopedOrders.length} orders in period
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Average Order Value</span>
                <ShoppingBag className="h-4 w-4 text-blue-600" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-950">
                {formatPrice(avgOrderValue)}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Live basket average
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Registered Customers</span>
                <Users className="h-4 w-4 text-blue-600" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-950">
                {userCount}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Live MongoDB accounts
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Delivery Completion</span>
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-950">
                {fulfillmentRate}%
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                {deliveredCount} of {scopedOrders.length} delivered
              </p>
            </div>
          </div>

          {/* Revenue Columns Chart + Sales by Category Donut */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-slate-950">
                    {isFourWeekMode
                      ? "30-Day Revenue Columns"
                      : "Weekly Revenue Columns"}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {isFourWeekMode
                      ? "Combined orders & revenue grouped into 7-day intervals"
                      : "Real-time order volume & revenue per weekday"}
                  </p>
                </div>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-700">
                  Peak: {peakColumn.short} ({formatPrice(peakColumn.revenue)})
                </span>
              </div>

              <div
                className={`mt-6 grid h-56 items-end gap-3 pt-6 ${
                  isFourWeekMode ? "grid-cols-4" : "grid-cols-7"
                }`}
              >
                {analyticsColumns.map((col) => (
                  <div
                    key={col.key}
                    className="flex h-full flex-col items-center justify-end"
                  >
                    <span className="mb-1.5 text-[10px] font-bold text-slate-600">
                      {formatPrice(col.revenue)}
                    </span>
                    <div
                      className={`w-full rounded-xl transition-all duration-500 ${
                        isFourWeekMode ? "max-w-[76px]" : "max-w-[44px]"
                      } ${
                        col.isHighlight
                          ? "bg-gradient-to-t from-blue-700 to-blue-500 shadow-md shadow-blue-600/25"
                          : col.revenue > 0
                          ? "bg-gradient-to-t from-blue-500 to-blue-400"
                          : "bg-slate-200/70"
                      }`}
                      style={{ height: `${col.heightPct}%` }}
                    />
                    <span
                      className={`mt-2 block text-xs font-extrabold ${
                        col.isHighlight ? "text-blue-600" : "text-slate-800"
                      }`}
                    >
                      {col.short}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {col.ordersCount}{" "}
                      {col.ordersCount === 1 ? "order" : "orders"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-950">
                  Sales by Category
                </h2>
                <p className="text-xs text-slate-500">
                  {categoryStats.hasSales
                    ? "Computed from live ordered items"
                    : "Catalog share"}
                </p>
              </div>

              <div className="my-5 flex items-center justify-center">
                <div
                  className="relative flex h-44 w-44 items-center justify-center rounded-full transition-all duration-500"
                  style={{ background: donutGradient }}
                >
                  <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white text-center shadow-inner">
                    <span className="text-lg font-extrabold text-slate-950">
                      {formatPrice(grossRevenue)}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">
                      Total sales
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs font-semibold text-slate-700">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                    Apparel
                  </span>
                  <span className="font-bold text-slate-950">
                    {categoryStats.apparelPct}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-blue-400" />
                    Accessories
                  </span>
                  <span className="font-bold text-slate-950">
                    {categoryStats.accPct}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-blue-300" />
                    Tech &amp; Audio
                  </span>
                  <span className="font-bold text-slate-950">
                    {categoryStats.techPct}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Period Breakdown Table */}
          <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-slate-950">
                Period Breakdown ({rangeSubtitle})
              </h2>
              <span className="text-[11px] font-semibold text-slate-400">
                Real-time analytics matrix
              </span>
            </div>

            <div className="overflow-x-auto [scrollbar-width:thin]">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Metric</th>
                    {analyticsColumns.map((col) => (
                      <th key={col.key} className="px-3 py-3 text-right">
                        <span className="inline-flex items-center gap-1">
                          <span>{col.short}</span>
                          {col.isHighlight && (
                            <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[9px] font-extrabold text-blue-700">
                              Active
                            </span>
                          )}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                  <tr>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      Orders
                    </td>
                    {analyticsColumns.map((col) => (
                      <td
                        key={col.key}
                        className="px-3 py-3 text-right font-mono"
                      >
                        {col.ordersCount}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      Units Sold
                    </td>
                    {analyticsColumns.map((col) => (
                      <td
                        key={col.key}
                        className="px-3 py-3 text-right font-mono"
                      >
                        {col.unitsSold}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      Revenue
                    </td>
                    {analyticsColumns.map((col) => (
                      <td
                        key={col.key}
                        className="px-3 py-3 text-right font-extrabold text-slate-950"
                      >
                        {formatPrice(col.revenue)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      Revenue Share
                    </td>
                    {analyticsColumns.map((col) => (
                      <td
                        key={col.key}
                        className="px-3 py-3 text-right text-blue-600"
                      >
                        {col.sharePct}%
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Top Performing Products */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xs">
            <h2 className="text-base font-extrabold text-slate-950">
              Top Performing Products ({rangeSubtitle})
            </h2>
            <div className="mt-4 divide-y divide-slate-100">
              {topProducts.map((item, idx) => {
                const stockVal = Number(item.stock ?? 0);
                return (
                  <div
                    key={item.id || item._id || idx}
                    className="flex flex-wrap items-center justify-between gap-4 py-3.5 text-xs"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 font-extrabold text-slate-700">
                        {idx + 1}
                      </span>
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-10 w-10 rounded-xl border border-slate-200/70 object-cover"
                        />
                      )}
                      <div>
                        <p className="font-bold text-slate-950">{item.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {item.unitsSold}{" "}
                          {item.unitsSold === 1 ? "unit" : "units"} sold in
                          selected period
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="font-extrabold text-slate-950">
                        {formatPrice(item.revenue)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          stockVal > 0
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-red-50 text-red-600"
                        }`}
                      >
                        {stockVal > 0 ? "In Stock" : "Out of Stock"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}