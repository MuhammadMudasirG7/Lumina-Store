"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Users,
  AlertTriangle,
  Plus,
  ShoppingBag,
  Package,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import AdminSidebar from "@/components/AdminSidebar";

const ORDER_STATUSES = [
  "Order Placed",
  "Preparing Shipment",
  "Out for Delivery",
  "Delivered",
];

const MONTHLY_BARS = [
  { label: "Dec 01", pct: 42 },
  { label: "Dec 05", pct: 58 },
  { label: "Dec 10", pct: 51 },
  { label: "Dec 15", pct: 74 },
  { label: "Dec 20", pct: 88 },
  { label: "Dec 25", pct: 100 },
];

export default function AdminDashboardOverview() {
  const { products, orders, updateOrderStatus, formatPrice } = useStore();
  const [registeredUsersCount, setRegisteredUsersCount] = useState(0);

  useEffect(() => {
    const fetchUsers = () => {
      fetch("/api/admin/users", { cache: "no-store" })
        .then((r) => r.json())
        .then((data) => {
          if (data.success) setRegisteredUsersCount(data.users.length);
        })
        .catch(() => {});
    };

    fetchUsers();
    const timer = setInterval(fetchUsers, 4000);
    return () => clearInterval(timer);
  }, []);

  const totalRevenue = orders.reduce(
    (sum, o) => sum + Number(o.total ?? 0),
    0
  );
  const lowStockCount = products.filter((p) => Number(p.stock ?? 0) <= 5).length;

  return (
    <div className="flex h-screen overflow-hidden bg-[#f4f6fa] text-slate-900">
      <AdminSidebar />

      <div className="min-w-0 flex-1 overflow-y-auto p-5 sm:p-8">
        <div className="mx-auto max-w-7xl space-y-6">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
                Store Overview // December 2026
              </h1>
              <p className="mt-0.5 text-xs text-slate-500">
                Real-time sales, registered users, and live inventory metrics.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/admin/customers"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 shadow-2xs transition hover:bg-slate-50"
              >
                Live Users ({registeredUsersCount})
              </Link>
              <Link
                href="/admin/products"
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                <span>Add Product</span>
              </Link>
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Live Order Revenue</span>
                <ArrowUpRight className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-950">
                {formatPrice(totalRevenue)}
              </p>
              <p className="mt-2 inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-600">
                ↗ Synced with MongoDB
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Total Orders</span>
                <ShoppingBag className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-950">
                {orders.length}
              </p>
              <Link
                href="/admin/orders"
                className="mt-2 inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-600 hover:underline"
              >
                Manage All Orders →
              </Link>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Registered Users</span>
                <Users className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-950">
                {registeredUsersCount}
              </p>
              <Link
                href="/admin/customers"
                className="mt-2 inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-600 hover:underline"
              >
                View User Carts &amp; Profiles →
              </Link>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Low Stock Alerts</span>
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-950">
                {lowStockCount} Items
              </p>
              <Link
                href="/admin/products"
                className="mt-2 inline-block rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 hover:underline"
              >
                Update Inventory →
              </Link>
            </div>
          </div>

          {/* Chart & Live Store Catalog */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-7">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-950">
                    Revenue &amp; Sales Trend (December 2026)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Peak daily volume: Dec 25 ({formatPrice(totalRevenue)})
                  </p>
                </div>
                <Link
                  href="/admin/analytics"
                  className="rounded-xl bg-slate-950 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-600"
                >
                  Full Analytics →
                </Link>
              </div>

              <div className="mt-8 flex h-56 items-end justify-between gap-4 border-b border-slate-100 px-4 pb-2">
                {MONTHLY_BARS.map((bar) => (
                  <div
                    key={bar.label}
                    className="flex flex-1 flex-col items-center gap-2.5"
                  >
                    <div className="flex h-44 w-full items-end justify-center">
                      <div
                        className="w-full max-w-[46px] rounded-t-lg bg-gradient-to-t from-blue-600 to-blue-400 transition-all duration-500"
                        style={{ height: `${bar.pct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-400">
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-950">
                  Live Store Catalog ({products.length})
                </h2>
                <Link
                  href="/admin/products"
                  className="text-xs font-bold text-blue-600 hover:underline"
                >
                  Manage All →
                </Link>
              </div>

              <div className="mt-4 divide-y divide-slate-100">
                {products.slice(0, 4).map((p, idx) => {
                  const stockVal = Number(p.stock ?? 0);
                  return (
                    <div
                      key={p.id || p._id || idx}
                      className="flex items-center justify-between gap-3 py-3 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-4 font-bold text-slate-400">
                          {idx + 1}
                        </span>
                        <img
                          src={p.image}
                          alt={p.name}
                          className="h-10 w-10 rounded-lg bg-slate-100 object-cover"
                        />
                        <div>
                          <p className="font-bold text-slate-900">{p.name}</p>
                          <p className="text-[11px] text-slate-400">
                            {stockVal} units in stock • {formatPrice(p.price)}
                          </p>
                        </div>
                      </div>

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
                  );
                })}
              </div>
            </div>
          </div>

          {/* Recent Orders Quick Fulfillment */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-slate-950">
                Recent Orders &amp; Quick Fulfillment
              </h2>
              <Link
                href="/admin/orders"
                className="text-xs font-bold text-blue-600 hover:underline"
              >
                Open Full Orders View →
              </Link>
            </div>

            {orders.length === 0 ? (
              <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-10 text-center">
                <Package className="h-8 w-8 text-slate-300" />
                <p className="mt-2 text-xs font-bold text-slate-700">
                  No orders yet
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Orders placed in the store will appear here in real time.
                </p>
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="pb-3 pr-4">Order ID</th>
                      <th className="pb-3 pr-4">Customer</th>
                      <th className="pb-3 pr-4">Items</th>
                      <th className="pb-3 pr-4">Total</th>
                      <th className="pb-3 pr-4">Payment</th>
                      <th className="pb-3 text-right">Fulfillment Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.slice(0, 5).map((order, idx) => {
                      const orderId = order.id || order._id || `ORD-${idx}`;
                      const itemsList = Array.isArray(order.items)
                        ? order.items
                        : [];
                      return (
                        <tr key={orderId} className="hover:bg-slate-50/70">
                          <td className="py-3.5 pr-4 font-mono font-bold text-slate-900">
                            #{orderId}
                          </td>
                          <td className="py-3.5 pr-4">
                            <p className="font-bold text-slate-900">
                              {order.customer || "Customer"}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {order.email}
                            </p>
                          </td>
                          <td className="py-3.5 pr-4 text-slate-600">
                            {itemsList.length}{" "}
                            {itemsList.length === 1 ? "item" : "items"}
                          </td>
                          <td className="py-3.5 pr-4 font-bold text-slate-950">
                            {formatPrice(order.total)}
                          </td>
                          <td className="py-3.5 pr-4 text-[11px] text-slate-500">
                            {order.payment || "—"}
                          </td>
                          <td className="py-3.5 text-right">
                            <select
                              value={order.status || "Order Placed"}
                              onChange={(e) =>
                                updateOrderStatus(orderId, e.target.value)
                              }
                              className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-800 outline-none focus:border-blue-600 focus:bg-white"
                            >
                              {ORDER_STATUSES.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}