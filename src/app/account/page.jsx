"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import {
  Package,
  Heart,
  MapPin,
  Settings,
  LogOut,
  Camera,
  Phone,
  CreditCard,
  ShieldCheck,
  Bell,
  Sparkles,
  Lock,
  Loader2,
  ArrowRight,
  Trash2,
  Check,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import AvatarCropModal from "@/components/AvatarCropModal";

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ""
);

const PHONE_COUNTRIES = [
  { code: "+92", flag: "🇵🇰", maxDigits: 10, placeholder: "300 8451920" },
  { code: "+1", flag: "🇺🇸", maxDigits: 10, placeholder: "415 5552671" },
  { code: "+44", flag: "🇬🇧", maxDigits: 10, placeholder: "791 1123456" },
  { code: "+971", flag: "🇦🇪", maxDigits: 9, placeholder: "50 1234567" },
];

function formatLocalNumber(rawInput, dialCode, maxDigits) {
  let digits = rawInput.replace(/\D/g, "");
  if (dialCode === "+92" && digits.startsWith("0")) digits = digits.slice(1);
  digits = digits.slice(0, maxDigits);
  if (maxDigits === 9) {
    return digits.length > 2 ? `${digits.slice(0, 2)} ${digits.slice(2)}` : digits;
  }
  return digits.length > 3 ? `${digits.slice(0, 3)} ${digits.slice(3)}` : digits;
}

function getPasswordChecks(pwd) {
  return [
    {
      id: "length",
      label: "At least 8 characters",
      valid: pwd.length >= 8,
    },
    {
      id: "uppercase",
      label: "One uppercase letter (A-Z)",
      valid: /[A-Z]/.test(pwd),
    },
    {
      id: "lowercase",
      label: "One lowercase letter (a-z)",
      valid: /[a-z]/.test(pwd),
    },
    {
      id: "number",
      label: "One number (0-9)",
      valid: /[0-9]/.test(pwd),
    },
    {
      id: "symbol",
      label: "One special symbol (!@#$%^&*)",
      valid: /[^A-Za-z0-9]/.test(pwd),
    },
  ];
}

function AccountContent() {
  const searchParams = useSearchParams();
  const stripe = useStripe();
  const elements = useElements();

  const {
    user,
    loginUser,
    logoutUser,
    userOrders,
    wishlist,
    products,
    toggleWishlist,
    showToast,
  } = useStore();

  const initialTab = searchParams.get("tab") || "orders";
  const [activeTab, setActiveTab] = useState(initialTab);
  const [cropImageSrc, setCropImageSrc] = useState(null);

  const [savingAvatar, setSavingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [removingCard, setRemovingCard] = useState(false);
  const [removingWishId, setRemovingWishId] = useState("");
  const [justSavedCheckoutProfile, setJustSavedCheckoutProfile] = useState(false);

  const [nameInput, setNameInput] = useState("");
  const [orderAlerts, setOrderAlerts] = useState(true);
  const [dropAlerts, setDropAlerts] = useState(true);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [savedCard, setSavedCard] = useState(null);
  const [editingCard, setEditingCard] = useState(false);
  const [cardError, setCardError] = useState("");

  const [profileForm, setProfileForm] = useState({
    fullName: "",
    dialCode: "+92",
    phoneLocal: "",
    country: "PK",
    address: "",
    city: "",
    postalCode: "",
    deliveryNote: "",
    preferredPayment: "card",
  });

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam) setActiveTab(tabParam);
  }, [searchParams]);

  useEffect(() => {
    if (!user?.email) return;
    setNameInput(user.name || "");

    fetch(`/api/user/profile?email=${encodeURIComponent(user.email)}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.user) {
          loginUser({ ...user, ...data.user });
          const sp = data.user.savedProfile || {};
          setProfileForm({
            fullName: sp.fullName || data.user.name || "",
            dialCode: sp.dialCode || "+92",
            phoneLocal: sp.phoneLocal || "",
            country: sp.country || "PK",
            address: sp.address || "",
            city: sp.city || "",
            postalCode: sp.postalCode || "",
            deliveryNote: sp.deliveryNote || "",
            preferredPayment: sp.preferredPayment || "card",
          });
          if (data.user.preferences) {
            setOrderAlerts(data.user.preferences.orderAlerts ?? true);
            setDropAlerts(data.user.preferences.dropNotifications ?? true);
          }
          if (data.user.savedCard?.last4) {
            setSavedCard(data.user.savedCard);
            setEditingCard(false);
          } else {
            setEditingCard(true);
          }
        }
      })
      .catch(() => {});
  }, [user?.email]);

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h2 className="text-xl font-extrabold text-slate-950">
          Sign in to view your profile
        </h2>
        <p className="mt-2 text-xs text-slate-500">
          Manage your saved delivery address, payment cards, and orders.
        </p>
        <Link
          href="/auth"
          className="mt-5 inline-block rounded-xl bg-blue-600 px-6 py-3 text-xs font-bold text-white"
        >
          Go to Sign In
        </Link>
      </div>
    );
  }

  const passwordChecks = getPasswordChecks(passwordForm.newPassword);
  const isPasswordStrong = passwordChecks.every((c) => c.valid);

  const handleAvatarFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCropImageSrc(reader.result);
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSaveCroppedAvatar = async (croppedDataUrl) => {
    setCropImageSrc(null);
    setSavingAvatar(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email, avatar: croppedDataUrl }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        loginUser({ ...user, ...data.user });
        showToast(
          "Your new profile photo is live across the store.",
          "Photo Updated"
        );
      } else {
        showToast(
          data.error || "Could not upload profile photo.",
          "Upload Failed",
          "error"
        );
      }
    } catch {
      showToast("Could not upload profile photo.", "Upload Failed", "error");
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleSaveAddressAndPayment = async (e) => {
    e.preventDefault();
    setCardError("");
    setSavingProfile(true);

    try {
      let latestSavedCard = savedCard;

      if (profileForm.preferredPayment === "card" && editingCard) {
        if (!stripe || !elements) {
          setCardError("Stripe is still loading. Please try again.");
          setSavingProfile(false);
          return;
        }

        const cardElement = elements.getElement(CardElement);
        if (!cardElement) {
          setCardError("Please enter your card details.");
          setSavingProfile(false);
          return;
        }

        const setupRes = await fetch("/api/user/payment-method", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "create-intent",
            email: user.email,
            name: profileForm.fullName || user.name,
          }),
        });
        const setupData = await setupRes.json();

        if (!setupData.success || !setupData.clientSecret) {
          setCardError(setupData.error || "Unable to verify card with Stripe.");
          setSavingProfile(false);
          return;
        }

        const { error: confirmErr, setupIntent } = await stripe.confirmCardSetup(
          setupData.clientSecret,
          {
            payment_method: {
              card: cardElement,
              billing_details: {
                name: profileForm.fullName || user.name,
                email: user.email,
              },
            },
          }
        );

        if (confirmErr) {
          setCardError(confirmErr.message || "Card verification failed.");
          setSavingProfile(false);
          return;
        }

        const finRes = await fetch("/api/user/payment-method", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "finalize",
            email: user.email,
            setupIntentId: setupIntent.id,
          }),
        });
        const finData = await finRes.json();

        if (!finData.success) {
          setCardError(finData.error || "Could not save verified card.");
          setSavingProfile(false);
          return;
        }

        latestSavedCard = finData.savedCard;
        setSavedCard(latestSavedCard);
        setEditingCard(false);
      }

      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          name: profileForm.fullName || user.name,
          savedProfile: profileForm,
        }),
      });
      const data = await res.json();

      if (data.success && data.user) {
        loginUser({
          ...user,
          ...data.user,
          savedCard: latestSavedCard,
        });
        setJustSavedCheckoutProfile(true);
        showToast(
          "Your shipping address & payment profile are saved for 1-click checkout.",
          "Express Profile Saved"
        );
      }
    } catch (err) {
      showToast(err.message || "Failed to save profile.", "Error", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRemoveSavedCard = async () => {
    setRemovingCard(true);
    try {
      await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          savedCard: {
            paymentMethodId: "",
            brand: "",
            last4: "",
            expMonth: 0,
            expYear: 0,
          },
        }),
      });
      setSavedCard(null);
      setEditingCard(true);
      showToast("Saved card removed from your profile.", "Card Removed", "info");
    } catch {
      showToast("Could not remove saved card.", "Error", "error");
    } finally {
      setRemovingCard(false);
    }
  };

  const handleSaveAccountSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          name: nameInput,
          savedProfile: { ...profileForm, fullName: nameInput },
          preferences: {
            orderAlerts,
            dropNotifications: dropAlerts,
          },
        }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        loginUser({ ...user, ...data.user });
        showToast(
          "Display name and notification preferences updated.",
          "Settings Saved"
        );
      }
    } catch {
      showToast("Could not update settings.", "Error", "error");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!isPasswordStrong) {
      const missing = passwordChecks
        .filter((c) => !c.valid)
        .map((c) => c.label.toLowerCase())
        .join(", ");
      showToast(
        `Password must include: ${missing}.`,
        "Weak Password",
        "error"
      );
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast(
        "New password and confirm password do not match.",
        "Password Mismatch",
        "error"
      );
      return;
    }
    setUpdatingPassword(true);
    try {
      const res = await fetch("/api/user/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        showToast(
          data.error || "Could not update password.",
          "Password Error",
          "error"
        );
      } else {
        setPasswordForm({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
        showToast(
          "Your password has been updated in MongoDB.",
          "Password Changed"
        );
      }
    } catch (err) {
      showToast(err.message || "Network error.", "Error", "error");
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleRemoveWishlistItem = async (id) => {
    setRemovingWishId(id);
    await toggleWishlist(id);
    setRemovingWishId("");
  };

  const activeRule =
    PHONE_COUNTRIES.find((c) => c.code === profileForm.dialCode) ||
    PHONE_COUNTRIES[0];
  const savedWishlistItems = products.filter((p) =>
    wishlist.includes(p.id || p._id)
  );
  const hasSavedAddress = Boolean(
    profileForm.address && profileForm.city && profileForm.phoneLocal
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <AvatarCropModal
        imageSrc={cropImageSrc}
        onClose={() => setCropImageSrc(null)}
        onSave={handleSaveCroppedAvatar}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Sidebar */}
        <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs lg:col-span-3">
          <div className="flex flex-col items-center text-center">
            <div className="relative">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="h-24 w-24 rounded-full border-4 border-slate-100 object-cover shadow-sm"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-slate-900 text-2xl font-extrabold text-white">
                  {(user.name || "U").charAt(0).toUpperCase()}
                </div>
              )}

              <label
                title="Change & Adjust Photo"
                className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-blue-600 text-white shadow-md transition hover:bg-blue-700"
              >
                {savingAvatar ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Camera className="h-4 w-4" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  disabled={savingAvatar}
                  onChange={handleAvatarFileSelect}
                  className="hidden"
                />
              </label>
            </div>

            <h2 className="mt-4 text-base font-extrabold text-slate-950">
              {user.name}
            </h2>
            <p className="text-xs text-slate-400">{user.email}</p>

            <span className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-700">
              ★ Lumina Circle • {user.points ?? 100} Pts
            </span>
          </div>

          <nav className="mt-6 space-y-1.5 border-t border-slate-100 pt-5 text-xs font-bold">
            {[
              {
                id: "orders",
                label: `Order History (${userOrders.length})`,
                icon: Package,
              },
              {
                id: "wishlist",
                label: `Saved Wishlist (${savedWishlistItems.length})`,
                icon: Heart,
              },
              {
                id: "addresses",
                label: hasSavedAddress
                  ? "Saved Profile & Card ✓"
                  : "Saved Addresses & Payment",
                icon: MapPin,
              },
              { id: "settings", label: "Account Settings", icon: Settings },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left transition ${
                    isActive
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={logoutUser}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Right Panel */}
        <div className="space-y-6 lg:col-span-9">
          {activeTab === "orders" && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
              <h1 className="text-xl font-extrabold text-slate-950">
                Order History
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Track your recent Lumina Curated shipments.
              </p>

              {userOrders.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  No orders placed yet.
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {userOrders.map((order) => (
                    <div
                      key={order.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-950">
                            #{order.id}
                          </span>
                          <span className="text-slate-400">{order.date}</span>
                        </div>
                        <p className="mt-1 text-slate-600">{order.address}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="rounded-full bg-blue-600 px-3 py-1 text-[11px] font-bold text-white">
                          {order.status}
                        </span>
                        <span className="text-sm font-extrabold text-slate-950">
                          ${Number(order.total ?? 0).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "wishlist" && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
              <h1 className="text-xl font-extrabold text-slate-950">
                Saved Wishlist
              </h1>

              {savedWishlistItems.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  Your wishlist is empty.
                </div>
              ) : (
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {savedWishlistItems.map((item) => {
                    const itemId = item.id || item._id;
                    const isRemoving = removingWishId === itemId;
                    return (
                      <div
                        key={itemId}
                        className="flex flex-col justify-between rounded-2xl border border-slate-200 p-4 text-xs"
                      >
                        <div>
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-36 w-full rounded-xl object-cover"
                          />
                          <h3 className="mt-3 font-extrabold text-slate-950">
                            {item.name}
                          </h3>
                          <p className="mt-0.5 font-bold text-blue-600">
                            ${Number(item.price ?? 0).toFixed(2)}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={isRemoving}
                          onClick={() => handleRemoveWishlistItem(itemId)}
                          className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-2 font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                        >
                          {isRemoving ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          <span>{isRemoving ? "Removing..." : "Remove"}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === "addresses" && (
            <form
              onSubmit={handleSaveAddressAndPayment}
              className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8"
            >
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-700">
                  <Sparkles className="h-3 w-3" />
                  <span>1-Click Express Checkout Profile</span>
                </span>
                <h1 className="mt-2.5 text-xl font-extrabold text-slate-950">
                  Saved Delivery Address &amp; Stripe Card
                </h1>
                <p className="mt-1 text-xs text-slate-500">
                  Save your address, rider phone, and verified Stripe card once.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Recipient Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.fullName}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, fullName: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    <span>Mobile Number</span>
                  </label>
                  <div className="mt-1.5 flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50 focus-within:border-blue-600 focus-within:bg-white">
                    <select
                      value={profileForm.dialCode}
                      onChange={(e) => {
                        const nextCode = e.target.value;
                        const nextRule =
                          PHONE_COUNTRIES.find((c) => c.code === nextCode) ||
                          PHONE_COUNTRIES[0];
                        setProfileForm({
                          ...profileForm,
                          dialCode: nextCode,
                          phoneLocal: formatLocalNumber(
                            profileForm.phoneLocal,
                            nextCode,
                            nextRule.maxDigits
                          ),
                        });
                      }}
                      className="border-r border-slate-200 bg-slate-100 px-2.5 py-2.5 text-xs font-bold outline-none"
                    >
                      {PHONE_COUNTRIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.flag} {c.code}
                        </option>
                      ))}
                    </select>
                    <input
                      type="tel"
                      required
                      value={profileForm.phoneLocal}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          phoneLocal: formatLocalNumber(
                            e.target.value,
                            profileForm.dialCode,
                            activeRule.maxDigits
                          ),
                        })
                      }
                      placeholder={activeRule.placeholder}
                      className="w-full bg-transparent px-3 py-2.5 font-mono text-sm outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Country
                  </label>
                  <select
                    value={profileForm.country}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, country: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                  >
                    <option value="PK">Pakistan (PK)</option>
                    <option value="US">United States (US)</option>
                    <option value="GB">United Kingdom (GB)</option>
                    <option value="CA">Canada (CA)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    City
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.city}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, city: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Postal / ZIP Code
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.postalCode}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        postalCode: e.target.value,
                      })
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Landmark / Rider Note
                  </label>
                  <input
                    type="text"
                    value={profileForm.deliveryNote}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        deliveryNote: e.target.value,
                      })
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Street / House Address
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.address}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, address: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>
              </div>

              <div className="space-y-4 border-t border-slate-100 pt-5">
                <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-950">
                  <CreditCard className="h-4 w-4 text-blue-600" />
                  <span>Default Payment Method</span>
                </h2>

                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                  {[
                    { id: "card", label: "Debit / Credit Card" },
                    { id: "apple", label: "Apple Pay Express" },
                    { id: "paypal", label: "PayPal Account" },
                  ].map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() =>
                        setProfileForm({
                          ...profileForm,
                          preferredPayment: pm.id,
                        })
                      }
                      className={`rounded-xl border p-3.5 text-left font-bold transition ${
                        profileForm.preferredPayment === pm.id
                          ? "border-blue-600 bg-blue-50/70 text-blue-700"
                          : "border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {pm.label}
                    </button>
                  ))}
                </div>

                {profileForm.preferredPayment === "card" && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    {savedCard && !editingCard ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <p className="font-extrabold text-slate-950">
                            {savedCard.brand?.toUpperCase()} ••••{" "}
                            {savedCard.last4}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Expires {savedCard.expMonth}/{savedCard.expYear}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingCard(true)}
                            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-800 hover:bg-slate-100"
                          >
                            Replace Card
                          </button>
                          <button
                            type="button"
                            disabled={removingCard}
                            onClick={handleRemoveSavedCard}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-1.5 font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            {removingCard && (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            )}
                            <span>
                              {removingCard ? "Removing..." : "Remove"}
                            </span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                          <span>Card Details (Stripe SetupIntent)</span>
                          {savedCard && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCard(false);
                                setCardError("");
                              }}
                              className="text-blue-600 hover:underline"
                            >
                              Keep Saved Card
                            </button>
                          )}
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
                          <CardElement
                            onChange={(e) =>
                              setCardError(e.error ? e.error.message : "")
                            }
                            options={{
                              disableLink: true,
                              style: {
                                base: {
                                  fontSize: "14px",
                                  color: "#0f172a",
                                },
                              },
                            }}
                          />
                        </div>
                        {cardError && (
                          <p className="text-[11px] font-semibold text-red-600">
                            {cardError}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
                {justSavedCheckoutProfile ? (
                  <Link
                    href="/checkout"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline"
                  >
                    <span>Go to Express Checkout</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    <span>PCI-DSS Tokenized via Stripe</span>
                  </span>
                )}

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-xs font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 disabled:opacity-50"
                >
                  {savingProfile && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  <span>
                    {savingProfile ? "Saving Profile..." : "Save Express Profile"}
                  </span>
                </button>
              </div>
            </form>
          )}

          {activeTab === "settings" && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveAccountSettings}
                className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8"
              >
                <div>
                  <h1 className="text-xl font-extrabold text-slate-950">
                    Account Settings
                  </h1>
                  <p className="mt-1 text-xs text-slate-500">
                    Update your display name and notification preferences.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Display Name
                    </label>
                    <input
                      type="text"
                      required
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Registered Email
                    </label>
                    <input
                      type="email"
                      disabled
                      value={user.email}
                      className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500 outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-3 border-t border-slate-100 pt-5">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-950">
                    <Bell className="h-4 w-4 text-blue-600" />
                    <span>Notifications &amp; Alerts</span>
                  </h2>
                  <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3">
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Order &amp; Rider Dispatch Alerts
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Get notified when your order is packed or out for delivery
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={orderAlerts}
                      onChange={(e) => setOrderAlerts(e.target.checked)}
                      className="h-4 w-4 accent-blue-600"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3">
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Lumina Circle Early Drop Access
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Receive 24-hour early alerts for new limited releases
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={dropAlerts}
                      onChange={(e) => setDropAlerts(e.target.checked)}
                      className="h-4 w-4 accent-blue-600"
                    />
                  </label>
                </div>

                <div className="flex justify-end border-t border-slate-100 pt-5">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-xs font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 disabled:opacity-50"
                  >
                    {savingSettings && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    <span>
                      {savingSettings ? "Saving Settings..." : "Save Settings"}
                    </span>
                  </button>
                </div>
              </form>

              <form
                onSubmit={handleChangePassword}
                className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8"
              >
                <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-950">
                  <Lock className="h-4 w-4 text-slate-500" />
                  <span>Change Password</span>
                </h2>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <input
                    type="password"
                    required
                    value={passwordForm.currentPassword}
                    onChange={(e) =>
                      setPasswordForm({
                        ...passwordForm,
                        currentPassword: e.target.value,
                      })
                    }
                    placeholder="Current password"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                  />
                  <input
                    type="password"
                    required
                    value={passwordForm.newPassword}
                    onChange={(e) =>
                      setPasswordForm({
                        ...passwordForm,
                        newPassword: e.target.value,
                      })
                    }
                    placeholder="New password"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                  />
                  <input
                    type="password"
                    required
                    value={passwordForm.confirmPassword}
                    onChange={(e) =>
                      setPasswordForm({
                        ...passwordForm,
                        confirmPassword: e.target.value,
                      })
                    }
                    placeholder="Confirm new password"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>

                {passwordForm.newPassword && (
                  <div className="grid grid-cols-1 gap-1.5 rounded-2xl border border-slate-100 bg-slate-50 p-3.5 text-[11px] sm:grid-cols-2">
                    {passwordChecks.map((check) => (
                      <div
                        key={check.id}
                        className={`flex items-center gap-1.5 font-semibold ${
                          check.valid ? "text-emerald-700" : "text-slate-500"
                        }`}
                      >
                        {check.valid ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <X className="h-3.5 w-3.5 text-slate-400" />
                        )}
                        <span>{check.label}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={updatingPassword}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-6 py-3 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
                  >
                    {updatingPassword && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    <span>
                      {updatingPassword ? "Updating..." : "Update Password"}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center text-xs font-semibold text-slate-500">
          Loading account...
        </div>
      }
    >
      <Elements stripe={stripePromise}>
        <AccountContent />
      </Elements>
    </Suspense>
  );
}
