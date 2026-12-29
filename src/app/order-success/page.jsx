"use client";

import Link from "next/link";
import {
  CheckCircle2,
  Package,
  Truck,
  Home,
  ArrowRight,
  MapPin,
  Phone,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";

const TRACKING_STEPS = [
  { label: "Order Placed", desc: "Payment verified & order queued" },
  { label: "Preparing Shipment", desc: "Packed at Lumina Fulfillment Hub" },
  { label: "Out for Delivery", desc: "Courier rider en route" },
  { label: "Delivered", desc: "Package handed over at destination" },
];

export default function OrderSuccessPage() {
  const { lastOrder, orders, formatPrice } = useStore();

  const liveOrder =
    orders.find((o) => o.id === lastOrder?.id) || lastOrder || {};

  const currentStepIndex = Math.max(
    0,
    TRACKING_STEPS.findIndex((s) => s.label === liveOrder.status)
  );

  const itemsList = Array.isArray(liveOrder.items) ? liveOrder.items : [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs sm:p-12">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>

          <span className="mt-5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold tracking-wider text-blue-600">
            ORDER CONFIRMED // #{liveOrder.id || "LUM-88291"}
          </span>

          <h1 className="mt-4 text-3xl font-extrabold text-slate-950">
            Thank You For Your Order!
          </h1>
          <p className="mt-2 max-w-md text-sm text-slate-500">
            Your order is confirmed and assigned for dispatch. Our delivery rider
            will contact you on your provided mobile number before arrival.
          </p>
        </div>

        <div className="mt-10 rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Order Status
            </span>
            <span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white">
              Status: {liveOrder.status || "Order Placed"}
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
            {TRACKING_STEPS.map((step, index) => {
              const completed = index <= currentStepIndex;
              return (
                <div
                  key={step.label}
                  className={`rounded-xl border p-4 transition ${
                    completed
                      ? "border-blue-200 bg-white shadow-2xs"
                      : "border-slate-200/70 bg-slate-100/60 opacity-60"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                        completed
                          ? "bg-blue-600 text-white"
                          : "bg-slate-300 text-slate-600"
                      }`}
                    >
                      {index === 0 && <CheckCircle2 className="h-4 w-4" />}
                      {index === 1 && <Package className="h-4 w-4" />}
                      {index === 2 && <Truck className="h-4 w-4" />}
                      {index === 3 && <Home className="h-4 w-4" />}
                    </div>
                    <span className="text-xs font-bold text-slate-900">
                      {step.label}
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 border-t border-slate-100 pt-6 sm:grid-cols-2">
          <div className="space-y-3 text-xs">
            <h3 className="font-bold uppercase tracking-wider text-slate-400">
              Delivery &amp; Rider Contact
            </h3>
            <p className="font-bold text-slate-900">{liveOrder.customer}</p>
            {liveOrder.phone && (
              <p className="flex items-center gap-1.5 font-mono font-bold text-blue-600">
                <Phone className="h-3.5 w-3.5" />
                <span>{liveOrder.phone}</span>
              </p>
            )}
            <p className="flex items-start gap-1.5 text-slate-600">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
              <span>{liveOrder.address}</span>
            </p>
            {liveOrder.deliveryNote && (
              <p className="rounded-lg bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-800">
                Landmark / Note: {liveOrder.deliveryNote}
              </p>
            )}
            <p className="text-slate-500">Payment: {liveOrder.payment}</p>
            <p className="text-sm font-extrabold text-slate-950">
              Total Paid: {formatPrice(liveOrder.total)}
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <h3 className="font-bold uppercase tracking-wider text-slate-400">
              Items Ordered ({itemsList.length})
            </h3>
            {itemsList.map((item, idx) => (
              <div
                key={idx}
                className="flex justify-between rounded-xl bg-slate-50 px-3.5 py-2.5"
              >
                <div>
                  <p className="font-bold text-slate-900">{item.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {item.variant} • Qty: {item.qty}
                  </p>
                </div>
                <span className="font-bold text-slate-900">
                  {formatPrice(Number(item.price ?? 0) * (item.qty || 1))}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4 border-t border-slate-100 pt-6">
          <Link
            href="/account?tab=orders"
            className="rounded-xl border border-slate-200 px-5 py-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
          >
            View My Orders
          </Link>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-xs font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
