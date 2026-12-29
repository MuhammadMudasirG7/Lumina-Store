"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Copy,
  RefreshCw,
  Store,
  Database,
  Truck,
  ShieldCheck,
  CreditCard,
  Users,
  KeyRound,
  Plus,
  Loader2,
  UserX,
  UserCheck,
  Lock,
} from "lucide-react";
import AdminSidebar from "@/components/AdminSidebar";
import { useStore } from "@/context/StoreContext";

const SETTINGS_TABS = [
  "General Store",
  "Payments & Checkout",
  "Database & API",
  "Team & Roles",
];

const CURRENCY_RATES = {
  USD: 1,
  PKR: 278,
  EUR: 0.92,
};

function getCurrencyMetaFromString(currencyStr) {
  const s = String(currencyStr || "USD").toUpperCase();
  if (s.startsWith("PKR") || s.includes("PAKISTANI")) {
    return { code: "PKR", symbol: "Rs", rate: CURRENCY_RATES.PKR, decimals: 0 };
  }
  if (s.startsWith("EUR") || s.includes("EURO")) {
    return { code: "EUR", symbol: "€", rate: CURRENCY_RATES.EUR, decimals: 2 };
  }
  return { code: "USD", symbol: "$", rate: CURRENCY_RATES.USD, decimals: 2 };
}

function ToggleSwitch({ enabled, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${
        enabled ? "bg-blue-600" : "bg-slate-300"
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
          enabled ? "translate-x-5" : ""
        }`}
      />
    </button>
  );
}

export default function AdminSettingsPage() {
  const router = useRouter();
  const { setStoreSettings, showToast } = useStore();

  const [authorizedOwner, setAuthorizedOwner] = useState(null);
  const [activeTab, setActiveTab] = useState("General Store");
  const [saving, setSaving] = useState(false);
  const [syncTesting, setSyncTesting] = useState(false);
  const [syncOk, setSyncOk] = useState(true);
  const [copiedKey, setCopiedKey] = useState("");
  const [dbStats, setDbStats] = useState({ products: 0, users: 0, orders: 0 });

  const [config, setConfig] = useState({
    storeName: "Lumina // Curated",
    supportEmail: "muhammadmudasirg7@gmail.com",
    currency: "USD ($) - United States Dollar",
    timezone: "PKT (+05:00) / UTC -05:00",
    description: "Curated apparel, accessories, and essentials.",
    autoTax: true,
    warehouse: "Warehouse 1 - New York, NY",
    taxRatePct: 8,
    intlShipping: true,
    freeShippingThreshold: 150,
    shippingFlatFee: 15,
    inventoryLock: true,
    autoFulfillment: true,
    liveOrderStream: true,
    twoFactor: false,
    sessionTimeout: "60 Minutes (Recommended)",
    enableCards: true,
    enableApplePay: true,
    enablePayPal: true,
    enableCod: true,
  });

  const [teamMembers, setTeamMembers] = useState([]);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("Fulfillment Manager");
  const [inviting, setInviting] = useState(false);
  const [actionEmailLoading, setActionEmailLoading] = useState("");
  const [activeCredsBanner, setActiveCredsBanner] = useState(null);

  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [updatingPass, setUpdatingPass] = useState(false);

  const activeCurrencyMeta = getCurrencyMetaFromString(config.currency);

  const displayThreshold = Number(
    (
      Number(config.freeShippingThreshold ?? 150) * activeCurrencyMeta.rate
    ).toFixed(activeCurrencyMeta.decimals)
  );
  const displayFlatFee = Number(
    (Number(config.shippingFlatFee ?? 15) * activeCurrencyMeta.rate).toFixed(
      activeCurrencyMeta.decimals
    )
  );

  useEffect(() => {
    const checkOwnerAndLoad = async () => {
      try {
        const authRes = await fetch("/api/admin/auth", { cache: "no-store" });
        const authData = await authRes.json();

        if (!authData.success || !authData.admin?.isOwner) {
          setAuthorizedOwner(false);
          router.replace("/admin");
          return;
        }

        setAuthorizedOwner(true);

        const [setRes, pRes, uRes, oRes] = await Promise.all([
          fetch("/api/admin/settings", { cache: "no-store" }),
          fetch("/api/products", { cache: "no-store" }),
          fetch("/api/admin/users", { cache: "no-store" }),
          fetch("/api/orders", { cache: "no-store" }),
        ]);

        const [setData, pData, uData, oData] = await Promise.all([
          setRes.json(),
          pRes.json(),
          uRes.json(),
          oRes.json(),
        ]);

        if (setData.success) {
          if (setData.settings) {
            setConfig((prev) => ({ ...prev, ...setData.settings }));
          }
          if (setData.team) setTeamMembers(setData.team);
        }

        setDbStats({
          products: pData.products?.length || 0,
          users: uData.users?.length || 0,
          orders: oData.orders?.length || 0,
        });
      } catch {
        router.replace("/admin");
      }
    };

    checkOwnerAndLoad();
  }, [router]);

  if (authorizedOwner === null) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f4f6fa] text-xs font-bold text-slate-500">
        Verifying System Owner permissions...
      </div>
    );
  }

  if (authorizedOwner === false) {
    return null;
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (data.success && data.settings) {
        setConfig(data.settings);
        setStoreSettings?.(data.settings);
        showToast?.("Store configuration synced live to MongoDB!", "success");
      } else {
        showToast?.(data.error || "Failed to save settings.", "error");
      }
    } catch (err) {
      showToast?.(err.message || "Network error", "error");
    }
    setSaving(false);
  };

  const handleTestSync = async () => {
    setSyncTesting(true);
    try {
      const res = await fetch("/api/admin/settings", { cache: "no-store" });
      setSyncOk(res.ok);
      showToast?.(
        res.ok ? "MongoDB live sync verified!" : "Sync check failed",
        res.ok ? "success" : "error"
      );
    } catch {
      setSyncOk(false);
    }
    setSyncTesting(false);
  };

  const copyText = (label, text) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(label);
    showToast?.(`${label} copied to clipboard!`, "success");
    setTimeout(() => setCopiedKey(""), 2000);
  };

  const handleInviteMember = async () => {
    if (!inviteEmail.trim()) return;
    setInviting(true);
    setActiveCredsBanner(null);
    try {
      const res = await fetch("/api/admin/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: inviteName,
          email: inviteEmail,
          role: inviteRole,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setTeamMembers((prev) => [...prev, data.member]);
        setActiveCredsBanner({
          title: "New Admin Account Active!",
          ...data.credentials,
        });
        setInviteName("");
        setInviteEmail("");
        showToast?.(`Admin access created for ${data.member.email}!`, "success");
      } else {
        showToast?.(data.error || "Invite failed", "error");
      }
    } catch (err) {
      showToast?.(err.message, "error");
    }
    setInviting(false);
  };

  const handleToggleMemberStatus = async (member, action) => {
    setActionEmailLoading(member.email);
    setActiveCredsBanner(null);
    try {
      const res = await fetch("/api/admin/invite", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: member.email, action }),
      });
      const data = await res.json();
      if (data.success && data.member) {
        setTeamMembers((prev) =>
          prev.map((m) => (m.email === member.email ? data.member : m))
        );
        if (action === "deactivate") {
          showToast?.(
            `${member.name} deactivated & login credentials wiped.`,
            "success"
          );
        } else if (action === "reactivate" && data.credentials) {
          setActiveCredsBanner({
            title: `Re-Activated ${member.name} — Fresh Credentials Ready!`,
            ...data.credentials,
          });
          showToast?.(
            `${member.name} re-activated with a new temporary password!`,
            "success"
          );
        }
      } else {
        showToast?.(data.error || "Action failed.", "error");
      }
    } catch {}
    setActionEmailLoading("");
  };

  const handleUpdatePassword = async () => {
    if (newAdminPassword.length < 6) {
      showToast?.("Password must be at least 6 characters.", "error");
      return;
    }
    setUpdatingPass(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword: newAdminPassword }),
      });
      const data = await res.json();
      if (data.success) {
        setNewAdminPassword("");
        showToast?.("Admin password updated in MongoDB!", "success");
      } else {
        showToast?.(data.error || "Failed to update password.", "error");
      }
    } catch {}
    setUpdatingPass(false);
  };

  const activeCount = teamMembers.filter((m) => m.status === "Active").length;
  const inactiveCount = teamMembers.filter(
    (m) => m.status === "Inactive"
  ).length;

  return (
    <div className="flex h-screen overflow-hidden bg-[#f4f6fa] text-slate-900">
      <AdminSidebar />

      <div className="min-w-0 flex-1 overflow-y-auto p-5 sm:p-8">
        <form onSubmit={handleSave} className="mx-auto max-w-6xl space-y-6">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
                Store Settings // System Owner Configuration
              </h1>
              <p className="mt-0.5 text-xs text-slate-500">
                Restricted to primary .env administrator • Updates live
                storefront, currency, checkout rules, and team access.
              </p>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>{saving ? "Syncing to Live Store..." : "Save Changes"}</span>
            </button>
          </div>

          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200/80 bg-slate-100/80 p-1.5">
            {SETTINGS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  activeTab === tab
                    ? "bg-white text-slate-950 shadow-2xs ring-1 ring-slate-200"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* TAB 1: GENERAL STORE */}
          {activeTab === "General Store" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-slate-950">
                    <Store className="h-4 w-4 text-blue-600" />
                    <span>Store Identity</span>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700">
                      Store Name (Updates Live Navbar)
                    </label>
                    <input
                      type="text"
                      value={config.storeName}
                      onChange={(e) =>
                        setConfig({ ...config, storeName: e.target.value })
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-bold text-slate-700">
                        Support Email
                      </label>
                      <input
                        type="email"
                        value={config.supportEmail}
                        onChange={(e) =>
                          setConfig({ ...config, supportEmail: e.target.value })
                        }
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700">
                        Currency (Updates Entire Store)
                      </label>
                      <select
                        value={config.currency}
                        onChange={(e) =>
                          setConfig({ ...config, currency: e.target.value })
                        }
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs font-medium outline-none focus:border-blue-600"
                      >
                        <option>USD ($) - United States Dollar</option>
                        <option>PKR (Rs) - Pakistani Rupee</option>
                        <option>EUR (€) - Euro</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-bold text-slate-700">
                        Timezone
                      </label>
                      <select
                        value={config.timezone}
                        onChange={(e) =>
                          setConfig({ ...config, timezone: e.target.value })
                        }
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs font-medium outline-none focus:border-blue-600"
                      >
                        <option>PKT (+05:00) / UTC -05:00</option>
                        <option>UTC -05:00 (EST)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700">
                        Store Description
                      </label>
                      <input
                        type="text"
                        value={config.description}
                        onChange={(e) =>
                          setConfig({ ...config, description: e.target.value })
                        }
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs outline-none focus:border-blue-600 focus:bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Currency-Synced Shipping & Tax Box */}
                <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-slate-950">
                      <Truck className="h-4 w-4 text-blue-600" />
                      <span>Live Checkout Shipping &amp; Tax Rules</span>
                    </div>
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                      {activeCurrencyMeta.code} ({activeCurrencyMeta.symbol})
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Enable Automatic Tax Calculation
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Applies live tax rate at /checkout
                      </p>
                    </div>
                    <ToggleSwitch
                      enabled={config.autoTax}
                      onToggle={() =>
                        setConfig({ ...config, autoTax: !config.autoTax })
                      }
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-bold text-slate-700">
                        Default Shipping Origin
                      </label>
                      <select
                        value={config.warehouse}
                        onChange={(e) =>
                          setConfig({ ...config, warehouse: e.target.value })
                        }
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs outline-none"
                      >
                        <option>Warehouse 1 - New York, NY</option>
                        <option>Warehouse 2 - Lahore Hub</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700">
                        Checkout Tax Rate (%)
                      </label>
                      <input
                        type="number"
                        step="0.25"
                        min="0"
                        max="30"
                        value={config.taxRatePct}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            taxRatePct: Number(e.target.value),
                          })
                        }
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs font-bold outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-bold text-slate-700">
                        Free Shipping Threshold ({activeCurrencyMeta.symbol})
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={displayThreshold}
                        onChange={(e) => {
                          const entered = Number(e.target.value || 0);
                          const baseUsd = Number(
                            (entered / activeCurrencyMeta.rate).toFixed(2)
                          );
                          setConfig({
                            ...config,
                            freeShippingThreshold: baseUsd,
                          });
                        }}
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-bold outline-none focus:border-blue-600"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700">
                        Standard Shipping Fee ({activeCurrencyMeta.symbol})
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={displayFlatFee}
                        onChange={(e) => {
                          const entered = Number(e.target.value || 0);
                          const baseUsd = Number(
                            (entered / activeCurrencyMeta.rate).toFixed(2)
                          );
                          setConfig({
                            ...config,
                            shippingFlatFee: baseUsd,
                          });
                        }}
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-bold outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-6 lg:col-span-5">
                {/* Live Sync & Database */}
                <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-slate-950">
                      <Database className="h-4 w-4 text-blue-600" />
                      <span>Live Sync &amp; Database</span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        syncOk
                          ? "bg-emerald-50 text-emerald-600"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      ● {syncOk ? "Synced with MongoDB" : "Sync Offline"}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    Status: Connected &amp; Live • Polling every 4s
                  </p>

                  <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-[11px] text-slate-600">
                        http://localhost:3000/api/orders
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            "Webhook URL",
                            "http://localhost:3000/api/orders"
                          )
                        }
                        className="text-slate-400 hover:text-slate-800"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Database Cluster: localhost:27017 / mudasir
                    </p>
                  </div>

                  <div className="space-y-3">
                    {[
                      {
                        key: "inventoryLock",
                        title: "Real-time Inventory Lock",
                        desc: "Prevents overselling during high traffic",
                      },
                      {
                        key: "autoFulfillment",
                        title: "Auto-Fulfillment Alerts",
                        desc: "Notify staff immediately on stock thresholds",
                      },
                      {
                        key: "liveOrderStream",
                        title: "Live Order Stream to MongoDB",
                        desc: "Syncs transactional records instantly",
                      },
                    ].map((item) => (
                      <div
                        key={item.key}
                        className="flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {item.desc}
                          </p>
                        </div>
                        <ToggleSwitch
                          enabled={config[item.key]}
                          onToggle={() =>
                            setConfig({
                              ...config,
                              [item.key]: !config[item.key],
                            })
                          }
                        />
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleTestSync}
                    disabled={syncTesting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        syncTesting ? "animate-spin" : ""
                      }`}
                    />
                    <span>
                      {syncTesting ? "Testing..." : "Test Sync Connection"}
                    </span>
                  </button>
                </div>

                {/* Admin Access & Logging */}
                <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-slate-950">
                    <ShieldCheck className="h-4 w-4 text-blue-600" />
                    <span>Admin Access &amp; Logging</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Require Two-Factor Authentication (2FA)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Enforce OTP verification for admin sessions
                      </p>
                    </div>
                    <ToggleSwitch
                      enabled={config.twoFactor}
                      onToggle={() =>
                        setConfig({ ...config, twoFactor: !config.twoFactor })
                      }
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700">
                      Session Timeout
                    </label>
                    <select
                      value={config.sessionTimeout}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          sessionTimeout: e.target.value,
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs outline-none"
                    >
                      <option>60 Minutes (Recommended)</option>
                      <option>30 Minutes</option>
                      <option>7 Days (Persistent)</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                    <span className="font-semibold text-slate-600">
                      ● {activeCount} Active Admins • {inactiveCount} Inactive
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab("Team & Roles")}
                      className="font-bold text-blue-600 hover:underline"
                    >
                      History
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PAYMENTS & CHECKOUT */}
          {activeTab === "Payments & Checkout" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-7">
                <div className="flex items-center gap-2 text-sm font-extrabold text-slate-950">
                  <CreditCard className="h-4 w-4 text-blue-600" />
                  <span>Active Payment Gateways (Controls Live /checkout)</span>
                </div>
                <p className="text-xs text-slate-500">
                  Toggle which payment methods are shown to customers on your
                  live checkout page.
                </p>

                <div className="divide-y divide-slate-100">
                  {[
                    {
                      key: "enableCards",
                      title: "Credit & Debit Cards (Stripe Encrypted)",
                      desc: "Accept Visa, Mastercard, and Amex via Stripe Elements",
                    },
                    {
                      key: "enableApplePay",
                      title: "Apple Pay Express",
                      desc: "One-tap biometric checkout for Safari & Apple devices",
                    },
                    {
                      key: "enablePayPal",
                      title: "PayPal Checkout",
                      desc: "Official PayPal REST order creation & capture",
                    },
                    {
                      key: "enableCod",
                      title: "Cash on Delivery (COD)",
                      desc: "Allow riders to collect cash upon doorstep delivery",
                    },
                  ].map((gw) => (
                    <div
                      key={gw.key}
                      className="flex items-center justify-between gap-4 py-3.5"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900">
                          {gw.title}
                        </p>
                        <p className="text-[11px] text-slate-500">{gw.desc}</p>
                      </div>
                      <ToggleSwitch
                        enabled={config[gw.key]}
                        onToggle={() =>
                          setConfig({ ...config, [gw.key]: !config[gw.key] })
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-5">
                <h3 className="text-sm font-extrabold text-slate-950">
                  Checkout Security &amp; Rewards
                </h3>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      Require Account Sign-In Before Cart
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                      Active
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Syncs each customer&apos;s cart &amp; saved address to
                    MongoDB.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs">
                  <p className="font-bold text-slate-900">
                    Lumina Circle Loyalty Rewards
                  </p>
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Customers automatically earn 1 Lumina Reward point per $1
                    spent upon order completion.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: DATABASE & API */}
          {activeTab === "Database & API" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-7">
                <h3 className="text-sm font-extrabold text-slate-950">
                  MongoDB Live Collections (mudasir)
                </h3>

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-2xl font-extrabold text-slate-950">
                      {dbStats.products}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-500">
                      products
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-2xl font-extrabold text-slate-950">
                      {dbStats.users}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-500">
                      users
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-2xl font-extrabold text-slate-950">
                      {dbStats.orders}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-500">
                      orders
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 text-xs">
                  {[
                    {
                      label: "Live Store Settings API",
                      url: "/api/admin/settings",
                    },
                    { label: "Products API", url: "/api/products" },
                    { label: "Orders & Dispatch API", url: "/api/orders" },
                    { label: "Admin Invite API", url: "/api/admin/invite" },
                  ].map((ep) => (
                    <div
                      key={ep.url}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900">{ep.label}</p>
                        <p className="truncate font-mono text-[11px] text-slate-500">
                          {ep.url}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(ep.label, ep.url)}
                        className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline"
                      >
                        <Copy className="h-3 w-3" />
                        <span>{copiedKey === ep.label ? "Copied" : "Copy"}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-5">
                <h3 className="text-sm font-extrabold text-slate-950">
                  Connected Environment Keys
                </h3>
                {[
                  {
                    name: "MONGODB_URI",
                    status: "Connected (localhost:27017/mudasir)",
                  },
                  {
                    name: "STRIPE_SECRET_KEY",
                    status: "Active (Stripe Elements & SetupIntents)",
                  },
                  {
                    name: "PAYPAL_CLIENT_ID",
                    status: "Active (PayPal REST Checkout)",
                  },
                ].map((envItem) => (
                  <div
                    key={envItem.name}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs"
                  >
                    <p className="font-mono font-bold text-slate-900">
                      {envItem.name}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold text-emerald-600">
                      ● {envItem.status}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: TEAM & ROLES */}
          {activeTab === "Team & Roles" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-7">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-slate-950">
                      <Users className="h-4 w-4 text-blue-600" />
                      <span>
                        Admin Team &amp; Access History ({teamMembers.length})
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-slate-500">
                      {activeCount} Active • {inactiveCount} Inactive
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100 text-xs">
                    {teamMembers.map((member) => {
                      const isActive = member.status === "Active";
                      const isBusy = actionEmailLoading === member.email;
                      return (
                        <div
                          key={member.email}
                          className={`flex flex-wrap items-center justify-between gap-3 py-3.5 ${
                            !isActive ? "opacity-75" : ""
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            {member.avatar ? (
                              <img
                                src={member.avatar}
                                alt={member.name}
                                className="h-9 w-9 rounded-full object-cover"
                              />
                            ) : (
                              <div
                                className={`flex h-9 w-9 items-center justify-center rounded-full font-bold text-white ${
                                  isActive ? "bg-blue-600" : "bg-slate-400"
                                }`}
                              >
                                {(member.name || "A").charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-bold text-slate-900">
                                  {member.name}
                                </p>
                                {member.isOwner && (
                                  <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                    System Owner
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500">
                                {member.email} • {member.role}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {isActive ? (
                              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                                ● Active
                              </span>
                            ) : (
                              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500">
                                ● Inactive (Credentials Removed)
                              </span>
                            )}

                            {!member.isOwner &&
                              (isActive ? (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleToggleMemberStatus(
                                      member,
                                      "deactivate"
                                    )
                                  }
                                  title="Deactivate & Remove Login Credentials"
                                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1 text-[11px] font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                                >
                                  <UserX className="h-3.5 w-3.5" />
                                  <span>{isBusy ? "..." : "Deactivate"}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleToggleMemberStatus(
                                      member,
                                      "reactivate"
                                    )
                                  }
                                  title="Re-Activate & Generate New Credentials"
                                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                                >
                                  <UserCheck className="h-3.5 w-3.5" />
                                  <span>{isBusy ? "..." : "Re-Activate"}</span>
                                </button>
                              ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Change Current Owner Password */}
                <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-slate-950">
                    <Lock className="h-4 w-4 text-blue-600" />
                    <span>Update Your Owner Login Password</span>
                  </div>
                  <div className="flex gap-2.5">
                    <input
                      type="password"
                      value={newAdminPassword}
                      onChange={(e) => setNewAdminPassword(e.target.value)}
                      placeholder="Enter new password (min 6 characters)"
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-blue-600 focus:bg-white"
                    />
                    <button
                      type="button"
                      disabled={updatingPass}
                      onClick={handleUpdatePassword}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      {updatingPass && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      <span>Update Password</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Invite New Admin Member Card */}
              <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 text-xs shadow-2xs lg:col-span-5">
                <div className="flex items-center gap-2 text-sm font-extrabold text-slate-950">
                  <KeyRound className="h-4 w-4 text-blue-600" />
                  <span>Invite New Admin Member</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Invited members can manage Orders, Products, Customers &amp;
                  Analytics — Settings stays restricted to System Owner.
                </p>

                <div>
                  <label className="font-bold text-slate-700">
                    Staff Full Name
                  </label>
                  <input
                    type="text"
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    placeholder="Ali Raza"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700">Staff Email</label>
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="staff@lumina-curated.com"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700">Role</label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 outline-none"
                  >
                    <option>Fulfillment Manager</option>
                    <option>Catalog Editor</option>
                    <option>Operations Lead</option>
                  </select>
                </div>

                <button
                  type="button"
                  disabled={inviting}
                  onClick={handleInviteMember}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-3 text-xs font-bold text-white shadow-lg shadow-blue-600/25 hover:bg-blue-700 disabled:opacity-60"
                >
                  {inviting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  <span>
                    {inviting ? "Creating Access..." : "Send Admin Invite"}
                  </span>
                </button>

                {activeCredsBanner && (
                  <div className="space-y-1.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-emerald-900">
                    <p className="font-extrabold">
                      ✓ {activeCredsBanner.title}
                    </p>
                    <p className="font-mono text-[11px]">
                      Email: {activeCredsBanner.email}
                    </p>
                    <p className="font-mono text-[11px]">
                      Temp Password: {activeCredsBanner.tempPassword}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          "Admin Login Credentials",
                          `Admin Login: http://localhost:3000/admin/login\nEmail: ${activeCredsBanner.email}\nPassword: ${activeCredsBanner.tempPassword}`
                        )
                      }
                      className="mt-2 inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-700"
                    >
                      <Copy className="h-3 w-3" />
                      <span>Copy Login Credentials</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}