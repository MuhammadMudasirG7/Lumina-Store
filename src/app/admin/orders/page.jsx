"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Search,
  Phone,
  MessageCircle,
  MapPin,
  Copy,
  Check,
  Calendar,
  TrendingUp,
  Clock,
  ChevronDown,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import AdminSidebar from "@/components/AdminSidebar";

const ORDER_STATUSES = [
  "Order Placed",
  "Preparing Shipment",
  "Out for Delivery",
  "Delivered",
];

const STATUS_STYLES = {
  "Order Placed": {
    select: "border-amber-200 bg-amber-50/80 text-amber-800",
    dot: "bg-amber-500",
  },
  "Preparing Shipment": {
    select: "border-indigo-200 bg-indigo-50/80 text-indigo-800",
    dot: "bg-indigo-500",
  },
  "Out for Delivery": {
    select: "border-blue-200 bg-blue-50/80 text-blue-800",
    dot: "bg-blue-600",
  },
  Delivered: {
    select: "border-emerald-200 bg-emerald-50/80 text-emerald-800",
    dot: "bg-emerald-600",
  },
};

function formatDisplayPhone(rawPhone) {
  if (!rawPhone) return "";
  const cleaned = String(rawPhone).trim();
  if (cleaned.startsWith("+")) return cleaned;
  const digits = cleaned.replace(/\D/g, "");
  if (digits.startsWith("92") && digits.length === 12) {
    return `+92 ${digits.slice(2, 5)} ${digits.slice(5)}`;
  }
  return cleaned;
}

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

function toMonthKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function toDateKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function AdminOrdersPage() {
  const { orders, updateOrderStatus, formatPrice } = useStore();
  const [now, setNow] = useState(null);
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState("");
  const [page, setPage] = useState(1);

  const pageSize = 6;

  useEffect(() => {
    const current = new Date();
    setNow(current);
    setSelectedMonth(toMonthKey(current));
  }, []);

  const { todayOrders, selectedMonthOrders, exactDateOrders, monthOptions } =
    useMemo(() => {
      const todayKey = now ? toDateKey(now) : "";
      const todayList = [];
      const monthList = [];
      const exactList = [];
      const monthSet = new Set();

      orders.forEach((order) => {
        const d = getOrderDateObj(order);
        if (!d) {
          if (!selectedMonth) monthList.push(order);
          return;
        }
        const oMonthKey = toMonthKey(d);
        const oDateKey = toDateKey(d);
        monthSet.add(oMonthKey);

        if (now && oDateKey === todayKey) {
          todayList.push(order);
        }
        if (selectedMonth && oMonthKey === selectedMonth) {
          monthList.push(order);
        }
        if (selectedDate && oDateKey === selectedDate) {
          exactList.push(order);
        }
      });

      if (selectedMonth) monthSet.add(selectedMonth);
      const sortedMonths = Array.from(monthSet).sort((a, b) =>
        b.localeCompare(a)
      );

      return {
        todayOrders: todayList,
        selectedMonthOrders: monthList,
        exactDateOrders: exactList,
        monthOptions: sortedMonths,
      };
    }, [orders, now, selectedMonth, selectedDate]);

  const todayRevenue = todayOrders.reduce(
    (sum, o) => sum + Number(o.total ?? 0),
    0
  );
  const monthRevenue = selectedMonthOrders.reduce(
    (sum, o) => sum + Number(o.total ?? 0),
    0
  );
  const exactDateRevenue = exactDateOrders.reduce(
    (sum, o) => sum + Number(o.total ?? 0),
    0
  );

  const dateFilteredOrders = useMemo(() => {
    if (dateFilter === "today") return todayOrders;
    if (dateFilter === "month") return selectedMonthOrders;
    if (dateFilter === "exact") return exactDateOrders;
    return orders;
  }, [
    dateFilter,
    todayOrders,
    selectedMonthOrders,
    exactDateOrders,
    orders,
  ]);

  const filteredOrders = useMemo(() => {
    return dateFilteredOrders.filter((order) => {
      if (statusFilter !== "All" && order.status !== statusFilter) return false;
      if (
        query.trim() &&
        !String(order.id).toLowerCase().includes(query.toLowerCase()) &&
        !String(order.customer).toLowerCase().includes(query.toLowerCase()) &&
        !String(order.phone || "").toLowerCase().includes(query.toLowerCase()) &&
        !String(order.email || "").toLowerCase().includes(query.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [dateFilteredOrders, statusFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedOrders = filteredOrders.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const formatWhatsAppLink = (order) => {
    const digits = String(order.phone || "").replace(/\D/g, "");
    const normalized = digits.startsWith("0")
      ? `92${digits.slice(1)}`
      : digits;
    const msg = encodeURIComponent(
      `Assalam-o-Alaikum ${order.customer}, your order #${order.id} (${formatPrice(order.total)}) is being dispatched to: ${order.address}.`
    );
    return `https://wa.me/${normalized}?text=${msg}`;
  };

  const handleCopyRiderSlip = (order) => {
    const orderId = order.id || order._id || "ORD";
    const itemsSummary = (order.items || [])
      .map((it) => `${it.name} x${it.qty}`)
      .join(", ");
    const slip = [
      "RIDER DISPATCH SLIP",
      `Order: #${orderId}`,
      `Customer: ${order.customer}`,
      `Phone: ${formatDisplayPhone(order.phone) || "N/A"}`,
      `Address: ${order.address}`,
      order.deliveryNote ? `Landmark: ${order.deliveryNote}` : null,
      `Items: ${itemsSummary}`,
      `Payment: ${order.payment} (${formatPrice(order.total)})`,
    ]
      .filter(Boolean)
      .join("\n");

    navigator.clipboard?.writeText(slip);
    setCopiedId(orderId);
    setTimeout(() => setCopiedId(""), 2000);
  };

  const todayLabel = now
    ? now.toLocaleDateString("en-US", { month: "short", day: "numeric" })
    : "Today";

  const selectedMonthLabel = useMemo(() => {
    if (!selectedMonth) return "Month";
    const [y, m] = selectedMonth.split("-").map(Number);
    const d = new Date(y, (m || 1) - 1, 1);
    return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }, [selectedMonth]);

  return (
    <div className="flex h-screen overflow-hidden bg-[#f4f6fa] text-slate-900">
      <AdminSidebar />

      <div className="min-w-0 flex-1 overflow-y-auto p-5 sm:p-7">
        <div className="mx-auto max-w-7xl space-y-5">
          {/* Header & Inline Filters + Search */}
          <div className="flex flex-col gap-3 2xl:flex-row 2xl:items-center 2xl:justify-between">
            <div className="shrink-0">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
                Orders &amp; Rider Dispatch ({orders.length})
              </h1>
              <p className="mt-0.5 text-xs text-slate-500">
                Filter by month, exact date, or status — synced with MongoDB.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 2xl:flex-nowrap">
              <div className="inline-flex shrink-0 rounded-xl border border-slate-200 bg-white p-1 text-[11px] font-bold shadow-2xs">
                {[
                  { id: "all", label: `All (${orders.length})` },
                  { id: "today", label: `Today (${todayOrders.length})` },
                  {
                    id: "month",
                    label: `Month (${selectedMonthOrders.length})`,
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setDateFilter(tab.id);
                      setPage(1);
                    }}
                    className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 transition ${
                      dateFilter === tab.id
                        ? "bg-slate-950 text-white"
                        : "text-slate-600 hover:text-slate-950"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative shrink-0">
                <select
                  aria-label="Filter by month"
                  value={selectedMonth}
                  onChange={(e) => {
                    setSelectedMonth(e.target.value);
                    setDateFilter("month");
                    setPage(1);
                  }}
                  className="appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-7 text-[11px] font-bold text-slate-800 shadow-2xs outline-none focus:border-blue-600"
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
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>

              <div className="flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 shadow-2xs">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <input
                  type="date"
                  aria-label="Filter by exact date"
                  value={selectedDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedDate(val);
                    setDateFilter(val ? "exact" : "all");
                    setPage(1);
                  }}
                  className="w-[106px] bg-transparent text-[11px] font-bold text-slate-800 outline-none"
                />
                {selectedDate && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDate("");
                      setDateFilter("all");
                      setPage(1);
                    }}
                    title="Clear date filter"
                    className="rounded-md p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              <div className="relative w-full shrink-0 sm:w-52">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search order, name, phone..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs shadow-2xs outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </div>

          {/* Summary Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-2xs">
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                  <Clock className="h-3.5 w-3.5 text-blue-600" />
                  <span>Today ({todayLabel})</span>
                </p>
                <p className="mt-1 text-lg font-extrabold text-slate-950">
                  {todayOrders.length} Orders
                </p>
              </div>
              <span className="rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-extrabold text-blue-700">
                {formatPrice(todayRevenue)}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-2xs">
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                  <span>
                    {dateFilter === "exact" && selectedDate
                      ? `Date (${selectedDate})`
                      : selectedMonthLabel}
                  </span>
                </p>
                <p className="mt-1 text-lg font-extrabold text-slate-950">
                  {dateFilter === "exact" && selectedDate
                    ? `${exactDateOrders.length} Orders`
                    : `${selectedMonthOrders.length} Orders`}
                </p>
              </div>
              <span className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-700">
                {formatPrice(
                  dateFilter === "exact" && selectedDate
                    ? exactDateRevenue
                    : monthRevenue
                )}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-2xs">
              <div>
                <p className="text-[11px] font-bold text-slate-500">
                  Dispatch Queue
                </p>
                <p className="mt-1 text-lg font-extrabold text-slate-950">
                  {
                    dateFilteredOrders.filter((o) => o.status !== "Delivered")
                      .length
                  }{" "}
                  Active
                </p>
              </div>
              <span className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">
                {
                  dateFilteredOrders.filter((o) => o.status === "Delivered")
                    .length
                }{" "}
                Delivered
              </span>
            </div>
          </div>

          {/* Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {["All", ...ORDER_STATUSES].map((st) => {
              const count =
                st === "All"
                  ? dateFilteredOrders.length
                  : dateFilteredOrders.filter((o) => o.status === st).length;
              const isActive = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                    isActive
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <span>{st}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Orders Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Order ID</th>
                    <th className="px-4 py-3.5">Customer</th>
                    <th className="px-4 py-3.5">Address &amp; Contact</th>
                    <th className="px-4 py-3.5">Items</th>
                    <th className="px-4 py-3.5">Total</th>
                    <th className="px-5 py-3.5 text-right">Status &amp; Slip</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedOrders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-12 text-center text-xs font-semibold text-slate-400"
                      >
                        No orders found for this filter.
                      </td>
                    </tr>
                  ) : (
                    paginatedOrders.map((order, idx) => {
                      const orderId = order.id || order._id || `ORD-${idx}`;
                      const items = Array.isArray(order.items)
                        ? order.items
                        : [];
                      const displayPhone = formatDisplayPhone(order.phone);
                      const telHref = String(order.phone || "").replace(
                        /[^\d+]/g,
                        ""
                      );
                      const isCopied = copiedId === orderId;
                      const currentStatus = order.status || "Order Placed";
                      const statusStyle =
                        STATUS_STYLES[currentStatus] ||
                        STATUS_STYLES["Order Placed"];

                      return (
                        <tr
                          key={orderId}
                          className="align-top transition hover:bg-slate-50/60"
                        >
                          <td className="px-5 py-4">
                            <p className="font-mono font-extrabold text-slate-950">
                              #{orderId}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {order.date || "Recent"}
                            </p>
                          </td>

                          <td className="px-4 py-4">
                            <p className="font-bold text-slate-900">
                              {order.customer}
                            </p>
                            {order.email && (
                              <p className="mt-0.5 text-[11px] text-slate-400">
                                {order.email}
                              </p>
                            )}
                            {displayPhone && (
                              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                <a
                                  href={`tel:${telHref}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-50"
                                >
                                  <Phone className="h-3 w-3 text-blue-600" />
                                  <span>{displayPhone}</span>
                                </a>
                                <a
                                  href={formatWhatsAppLink(order)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Message on WhatsApp"
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100"
                                >
                                  <MessageCircle className="h-3 w-3" />
                                  <span>WhatsApp</span>
                                </a>
                              </div>
                            )}
                          </td>

                          <td className="max-w-[230px] px-4 py-4">
                            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-600">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span>{order.address || "—"}</span>
                            </p>
                            {order.deliveryNote && (
                              <p className="mt-1 rounded-md bg-amber-50/80 px-2 py-1 text-[10px] font-medium text-amber-800">
                                Note: {order.deliveryNote}
                              </p>
                            )}
                          </td>

                          <td className="px-4 py-4">
                            <div className="space-y-1">
                              {items.map((it, i) => (
                                <p
                                  key={i}
                                  className="text-[11px] text-slate-700"
                                >
                                  <span className="font-bold text-slate-900">
                                    {it.qty}×
                                  </span>{" "}
                                  {it.name}
                                </p>
                              ))}
                              {items.length === 0 && (
                                <span className="text-[11px] text-slate-400">
                                  —
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="px-4 py-4">
                            <p className="font-extrabold text-slate-950">
                              {formatPrice(order.total)}
                            </p>
                            <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                              {order.payment || "Card"}
                            </p>
                          </td>

                          <td className="px-5 py-4 text-right">
                            <div className="flex flex-col items-end gap-2">
                              <div className="relative inline-flex items-center">
                                <span
                                  className={`pointer-events-none absolute left-2.5 h-2 w-2 rounded-full ${statusStyle.dot}`}
                                />
                                <select
                                  value={currentStatus}
                                  onChange={(e) =>
                                    updateOrderStatus(orderId, e.target.value)
                                  }
                                  className={`cursor-pointer appearance-none rounded-xl border py-1.5 pl-6 pr-7 text-[11px] font-bold outline-none transition ${statusStyle.select}`}
                                >
                                  {ORDER_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 opacity-60" />
                              </div>

                              <button
                                type="button"
                                onClick={() => handleCopyRiderSlip(order)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-bold text-slate-600 transition hover:bg-slate-50 hover:text-slate-950"
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-600" />
                                    <span className="text-emerald-600">
                                      Copied Slip
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    <span>Copy Rider Slip</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-3.5 text-xs">
              <p className="text-slate-500">
                Showing{" "}
                <strong className="text-slate-900">
                  {filteredOrders.length === 0
                    ? 0
                    : (safePage - 1) * pageSize + 1}
                  –{Math.min(safePage * pageSize, filteredOrders.length)}
                </strong>{" "}
                of{" "}
                <strong className="text-slate-900">
                  {filteredOrders.length}
                </strong>{" "}
                orders
              </p>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="mr-1 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  Prev
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setPage(num)}
                      className={`h-7 w-7 rounded-lg text-xs font-bold transition ${
                        safePage === num
                          ? "bg-slate-950 text-white"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {num}
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="ml-1 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}