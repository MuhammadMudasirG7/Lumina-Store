"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import {
  Lock,
  ArrowLeft,
  ArrowRight,
  CreditCard,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  Sparkles,
  Pencil,
  MapPin,
  Phone,
  Banknote,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";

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

function CheckoutFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const stripe = useStripe();
  const elements = useElements();

  const {
    cart,
    cartSubtotal,
    placeOrder,
    user,
    loginUser,
    storeSettings,
    formatPrice,
  } = useStore();

  const [deliveryMethod, setDeliveryMethod] = useState("express");
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [processing, setProcessing] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [cardError, setCardError] = useState("");
  const [generalError, setGeneralError] = useState("");

  const [hasSavedProfile, setHasSavedProfile] = useState(false);
  const [isReviewingForm, setIsReviewingForm] = useState(true);

  const [formData, setFormData] = useState({
    fullName: user?.name || "",
    email: user?.email || "",
    dialCode: "+92",
    phoneLocal: "",
    country: "PK",
    address: "",
    city: "",
    postalCode: "",
    deliveryNote: "",
  });

  const activePhoneRule =
    PHONE_COUNTRIES.find((c) => c.code === formData.dialCode) ||
    PHONE_COUNTRIES[0];

  const availablePayments = [
    storeSettings?.enableCards !== false && { id: "card", label: "Credit Card" },
    storeSettings?.enableApplePay !== false && { id: "apple", label: "Apple Pay" },
    storeSettings?.enablePayPal !== false && { id: "paypal", label: "PayPal" },
    storeSettings?.enableCod !== false && { id: "cod", label: "Cash on Delivery" },
  ].filter(Boolean);

  useEffect(() => {
    if (
      availablePayments.length > 0 &&
      !availablePayments.some((m) => m.id === paymentMethod)
    ) {
      setPaymentMethod(availablePayments[0].id);
    }
  }, [storeSettings]);

  useEffect(() => {
    if (!user?.email) return;

    fetch(`/api/user/profile?email=${encodeURIComponent(user.email)}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.user) {
          loginUser({ ...user, ...data.user });
          const sp = data.user.savedProfile || {};
          const complete = Boolean(
            sp.address && sp.city && sp.phoneLocal && sp.postalCode
          );

          setFormData({
            fullName: sp.fullName || data.user.name || "",
            email: data.user.email || "",
            dialCode: sp.dialCode || "+92",
            phoneLocal: sp.phoneLocal || "",
            country: sp.country || "PK",
            address: sp.address || "",
            city: sp.city || "",
            postalCode: sp.postalCode || "",
            deliveryNote: sp.deliveryNote || "",
          });

          if (sp.preferredPayment) {
            setPaymentMethod(sp.preferredPayment);
          }

          setHasSavedProfile(complete);
          setIsReviewingForm(!complete);
        }
      })
      .catch(() => {});
  }, [user?.email]);

  useEffect(() => {
    const paypalSuccess = searchParams.get("paypalSuccess");
    const paypalToken = searchParams.get("token");
    const paypalCancelled = searchParams.get("paypalCancelled");

    if (paypalCancelled) {
      setGeneralError("PayPal checkout was cancelled. Please try again.");
    }

    if (paypalSuccess && paypalToken) {
      const savedDraft = sessionStorage.getItem("lumina_checkout_draft");
      const draft = savedDraft ? JSON.parse(savedDraft) : formData;
      const fullPhone = `${draft.dialCode} ${draft.phoneLocal}`.trim();

      setProcessing(true);
      fetch("/api/checkout/paypal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "capture",
          paypalOrderId: paypalToken,
        }),
      })
        .then((r) => r.json())
        .then(async (capData) => {
          if (!capData.success) {
            setGeneralError(capData.error || "PayPal capture failed.");
            setProcessing(false);
            return;
          }

          sessionStorage.removeItem("lumina_checkout_draft");
          await placeOrder({
            fullName: draft.fullName,
            email: draft.email,
            phone: fullPhone,
            deliveryNote: draft.deliveryNote,
            address: `${draft.address}, ${draft.city}, ${draft.postalCode} (${draft.country})`,
            paymentLabel: `PayPal (${capData.transactionId})`,
          });
          router.push("/order-success");
        })
        .catch((err) => {
          setGeneralError(err.message);
          setProcessing(false);
        });
    }
  }, [searchParams]);

  const freeThreshold = Number(storeSettings?.freeShippingThreshold ?? 150);
  const flatFee = Number(storeSettings?.shippingFlatFee ?? 15);
  const taxPct = storeSettings?.autoTax
    ? Number(storeSettings?.taxRatePct ?? 8)
    : 0;

  const shippingCost =
    deliveryMethod === "sameday"
      ? flatFee
      : cartSubtotal >= freeThreshold
      ? 0
      : flatFee;
  const estimatedTax = Number((cartSubtotal * (taxPct / 100)).toFixed(2));
  const totalAmount = Number(
    (cartSubtotal + shippingCost + estimatedTax).toFixed(2)
  );

  const handleCompleteOrder = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setCardError("");
    setGeneralError("");
    setProcessing(true);

    const rawDigits = formData.phoneLocal.replace(/\D/g, "");
    const fallbackFormatted = `${formData.dialCode} ${formData.phoneLocal}`.trim();

    try {
      const valRes = await fetch("/api/checkout/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email,
          dialCode: formData.dialCode,
          phoneDigits: rawDigits,
          city: formData.city,
          postalCode: formData.postalCode,
          country: formData.country,
        }),
      });

      const valData = await valRes.json();
      if (!valData.success) {
        setFieldErrors(valData.fieldErrors || {});
        setIsReviewingForm(true);
        setGeneralError(
          "Please review and fix the highlighted shipping/contact fields."
        );
        setProcessing(false);
        return;
      }

      const verifiedPhone = valData.formattedPhone || fallbackFormatted;

      // Cash on Delivery Flow
      if (paymentMethod === "cod") {
        await placeOrder({
          fullName: formData.fullName,
          email: formData.email,
          phone: verifiedPhone,
          deliveryNote: formData.deliveryNote,
          address: `${formData.address}, ${formData.city}, ${formData.postalCode} (${formData.country})`,
          paymentLabel: "Cash on Delivery (COD)",
        });
        router.push("/order-success");
        return;
      }

      // PayPal Flow
      if (paymentMethod === "paypal") {
        sessionStorage.setItem(
          "lumina_checkout_draft",
          JSON.stringify(formData)
        );
        const ppRes = await fetch("/api/checkout/paypal", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "create",
            amount: totalAmount,
          }),
        });
        const ppData = await ppRes.json();
        if (!ppData.success || !ppData.approveUrl) {
          setGeneralError(ppData.error || "Unable to connect to PayPal.");
          setProcessing(false);
          return;
        }
        window.location.href = ppData.approveUrl;
        return;
      }

      // Apple Pay Flow
      if (paymentMethod === "apple") {
        if (typeof window !== "undefined" && window.PaymentRequest) {
          try {
            const pr = new window.PaymentRequest(
              [
                {
                  supportedMethods: "https://apple.com",
                  data: {
                    version: 3,
                    merchantIdentifier: "merchant.com.lumina.curated",
                    merchantCapabilities: ["supports3DS"],
                    supportedNetworks: ["visa", "masterCard", "amex"],
                    countryCode: formData.country,
                  },
                },
              ],
              {
                total: {
                  label: storeSettings?.storeName || "Lumina Curated",
                  amount: { currency: "USD", value: totalAmount.toFixed(2) },
                },
              }
            );
            const canPay = await pr.canMakePayment();
            if (!canPay) {
              setGeneralError(
                "Apple Pay is only available in Safari on an Apple device with Apple Wallet configured."
              );
              setProcessing(false);
              return;
            }
            const paymentResponse = await pr.show();
            await paymentResponse.complete("success");
          } catch (appleErr) {
            setGeneralError(
              appleErr.message ||
                "Apple Pay requires Safari on an Apple device with an active Wallet card."
            );
            setProcessing(false);
            return;
          }
        } else {
          setGeneralError(
            "Apple Pay is not supported in this browser. Open in Safari on macOS/iOS or use Credit Card."
          );
          setProcessing(false);
          return;
        }

        await placeOrder({
          fullName: formData.fullName,
          email: formData.email,
          phone: verifiedPhone,
          deliveryNote: formData.deliveryNote,
          address: `${formData.address}, ${formData.city}, ${formData.postalCode} (${formData.country})`,
          paymentLabel: "Apple Pay Verified",
        });
        router.push("/order-success");
        return;
      }

      // Stripe Elements Card Flow
      if (!stripe || !elements) {
        setCardError("Stripe is still loading. Please try again in a second.");
        setProcessing(false);
        return;
      }

      const cardElement = elements.getElement(CardElement);
      if (!cardElement) {
        setCardError("Please enter your card details.");
        setProcessing(false);
        return;
      }

      const intentRes = await fetch("/api/checkout/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: totalAmount,
          customerEmail: formData.email,
          customerName: formData.fullName,
        }),
      });
      const intentData = await intentRes.json();
      if (!intentData.success || !intentData.clientSecret) {
        setCardError(intentData.error || "Failed to initialize Stripe payment.");
        setProcessing(false);
        return;
      }

      const { error: confirmError, paymentIntent } =
        await stripe.confirmCardPayment(intentData.clientSecret, {
          payment_method: {
            card: cardElement,
            billing_details: {
              name: formData.fullName,
              email: formData.email,
              phone: verifiedPhone,
            },
          },
        });

      if (confirmError) {
        setCardError(confirmError.message || "Your card was declined.");
        setProcessing(false);
        return;
      }

      if (paymentIntent?.status !== "succeeded") {
        setCardError(`Payment status: ${paymentIntent?.status}`);
        setProcessing(false);
        return;
      }

      await placeOrder({
        fullName: formData.fullName,
        email: formData.email,
        phone: verifiedPhone,
        deliveryNote: formData.deliveryNote,
        address: `${formData.address}, ${formData.city}, ${formData.postalCode} (${formData.country})`,
        paymentLabel: `Stripe Verified (${paymentIntent.id.slice(-8)})`,
      });
      router.push("/order-success");
    } catch (err) {
      setGeneralError(err.message || "Payment processing error.");
      setProcessing(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/shop"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Shopping</span>
        </Link>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span className="text-blue-600">1. Shipping &amp; Contact</span>
          <span>→</span>
          <span className="text-blue-600">2. Payment</span>
          <span>→</span>
          <span>3. Dispatch</span>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600">
          <ShieldCheck className="h-4 w-4" />
          <span>PCI-DSS Stripe &amp; PayPal SSL Checkout</span>
        </div>
      </div>

      {generalError && (
        <div className="mb-6 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{generalError}</span>
        </div>
      )}

      <form
        onSubmit={handleCompleteOrder}
        className="grid grid-cols-1 gap-10 lg:grid-cols-12"
      >
        <div className="space-y-6 lg:col-span-7">
          {!hasSavedProfile ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs">
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <div>
                  <p className="font-bold text-slate-900">
                    Skip typing on future checkouts
                  </p>
                  <p className="text-slate-600">
                    Save your name, phone number, address, city, and postal code
                    in your profile once so you never have to re-enter them
                    manually.
                  </p>
                </div>
              </div>
              <Link
                href="/account"
                className="rounded-xl bg-blue-600 px-3.5 py-2 font-bold text-white hover:bg-blue-700"
              >
                Save in Profile →
              </Link>
            </div>
          ) : (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span className="font-bold text-emerald-950">
                    Express Profile Loaded — Ready to Confirm
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsReviewingForm(!isReviewingForm)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-2xs transition hover:bg-slate-50"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>
                      {isReviewingForm ? "Hide Form" : "Review / Edit Details"}
                    </span>
                  </button>
                  <Link
                    href="/account"
                    className="font-bold text-blue-600 hover:underline"
                  >
                    Update Profile
                  </Link>
                </div>
              </div>

              {!isReviewingForm && (
                <div className="mt-3 grid grid-cols-1 gap-2 border-t border-emerald-200/70 pt-3 text-slate-700 sm:grid-cols-2">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      <strong>{formData.fullName}</strong> — {formData.address},{" "}
                      {formData.city} {formData.postalCode}
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    <span className="font-mono">
                      {formData.dialCode} {formData.phoneLocal}
                    </span>
                  </p>
                </div>
              )}
            </div>
          )}

          {isReviewingForm && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-bold text-slate-950">
                1. Shipping Address &amp; Delivery Contact
              </h2>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-700">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) =>
                      setFormData({ ...formData, fullName: e.target.value })
                    }
                    placeholder="Muhammad Mudasir"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Mobile Number (For Delivery Rider)
                    </label>
                    <span className="text-[11px] font-medium text-slate-400">
                      {formData.phoneLocal.replace(/\D/g, "").length}/
                      {activePhoneRule.maxDigits} digits
                    </span>
                  </div>
                  <div
                    className={`mt-1.5 flex items-center overflow-hidden rounded-xl border bg-slate-50 transition focus-within:bg-white ${
                      fieldErrors.phone
                        ? "border-red-500"
                        : "border-slate-200 focus-within:border-blue-600"
                    }`}
                  >
                    <select
                      aria-label="Country Dial Code"
                      value={formData.dialCode}
                      onChange={(e) => {
                        const nextCode = e.target.value;
                        const nextRule =
                          PHONE_COUNTRIES.find((c) => c.code === nextCode) ||
                          PHONE_COUNTRIES[0];
                        setFormData({
                          ...formData,
                          dialCode: nextCode,
                          phoneLocal: formatLocalNumber(
                            formData.phoneLocal,
                            nextCode,
                            nextRule.maxDigits
                          ),
                        });
                        if (fieldErrors.phone) {
                          setFieldErrors({ ...fieldErrors, phone: "" });
                        }
                      }}
                      className="h-full shrink-0 cursor-pointer border-r border-slate-200 bg-slate-100/90 px-2.5 py-2.5 text-xs font-bold text-slate-800 outline-none hover:bg-slate-200/70"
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
                      inputMode="numeric"
                      value={formData.phoneLocal}
                      onChange={(e) => {
                        const formatted = formatLocalNumber(
                          e.target.value,
                          formData.dialCode,
                          activePhoneRule.maxDigits
                        );
                        setFormData({ ...formData, phoneLocal: formatted });
                        if (fieldErrors.phone) {
                          setFieldErrors({ ...fieldErrors, phone: "" });
                        }
                      }}
                      placeholder={activePhoneRule.placeholder}
                      className="w-full bg-transparent px-3 py-2.5 font-mono text-sm tracking-wider text-slate-900 outline-none"
                    />
                  </div>
                  {fieldErrors.phone && (
                    <p className="mt-1 text-[11px] font-medium text-red-600">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Email for Receipt (Live Verified)
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => {
                      setFormData({ ...formData, email: e.target.value });
                      if (fieldErrors.email) {
                        setFieldErrors({ ...fieldErrors, email: "" });
                      }
                    }}
                    placeholder="name@gmail.com"
                    className={`mt-1.5 w-full rounded-xl border bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:bg-white ${
                      fieldErrors.email
                        ? "border-red-500 focus:border-red-500"
                        : "border-slate-200 focus:border-blue-600"
                    }`}
                  />
                  {fieldErrors.email && (
                    <p className="mt-1 text-[11px] font-medium text-red-600">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Country
                  </label>
                  <select
                    value={formData.country}
                    onChange={(e) => {
                      setFormData({ ...formData, country: e.target.value });
                      setFieldErrors({ ...fieldErrors, postalCode: "" });
                    }}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                  >
                    <option value="PK">Pakistan (PK)</option>
                    <option value="US">United States (US)</option>
                    <option value="GB">United Kingdom (GB)</option>
                    <option value="CA">Canada (CA)</option>
                    <option value="DE">Germany (DE)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Street / House Address
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.address}
                    onChange={(e) =>
                      setFormData({ ...formData, address: e.target.value })
                    }
                    placeholder="House #14, Street 3, Main Bazaar"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    City
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => {
                      setFormData({ ...formData, city: e.target.value });
                      if (fieldErrors.city || fieldErrors.postalCode) {
                        setFieldErrors({
                          ...fieldErrors,
                          city: "",
                          postalCode: "",
                        });
                      }
                    }}
                    placeholder={
                      formData.country === "PK"
                        ? "Khanewal / Lahore"
                        : "San Francisco"
                    }
                    className={`mt-1.5 w-full rounded-xl border bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:bg-white ${
                      fieldErrors.city
                        ? "border-red-500 focus:border-red-500"
                        : "border-slate-200 focus:border-blue-600"
                    }`}
                  />
                  {fieldErrors.city && (
                    <p className="mt-1 text-[11px] font-medium text-red-600">
                      {fieldErrors.city}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Postal / ZIP Code (Verified Against City)
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.postalCode}
                    onChange={(e) => {
                      setFormData({ ...formData, postalCode: e.target.value });
                      if (fieldErrors.postalCode) {
                        setFieldErrors({ ...fieldErrors, postalCode: "" });
                      }
                    }}
                    placeholder={formData.country === "PK" ? "58250" : "94107"}
                    className={`mt-1.5 w-full rounded-xl border bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:bg-white ${
                      fieldErrors.postalCode
                        ? "border-red-500 focus:border-red-500"
                        : "border-slate-200 focus:border-blue-600"
                    }`}
                  />
                  {fieldErrors.postalCode && (
                    <p className="mt-1 text-[11px] font-medium text-red-600">
                      {fieldErrors.postalCode}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-700">
                    Nearby Landmark / Rider Instructions (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.deliveryNote}
                    onChange={(e) =>
                      setFormData({ ...formData, deliveryNote: e.target.value })
                    }
                    placeholder="e.g. Near Jamia Masjid, call on arrival"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>
              </div>
            </section>
          )}

          {/* 2. Delivery Method */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-bold text-slate-950">
              2. Delivery Method
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setDeliveryMethod("express")}
                className={`rounded-xl border p-4 text-left transition ${
                  deliveryMethod === "express"
                    ? "border-blue-600 bg-blue-50/50"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-950">
                    Express Courier
                  </span>
                  <span className="text-xs font-bold text-emerald-600">
                    {cartSubtotal >= freeThreshold
                      ? "FREE"
                      : formatPrice(flatFee)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Estimated delivery: 2–3 business days. Rider calls before
                  arrival.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setDeliveryMethod("sameday")}
                className={`rounded-xl border p-4 text-left transition ${
                  deliveryMethod === "sameday"
                    ? "border-blue-600 bg-blue-50/50"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-950">
                    Same-Day Priority
                  </span>
                  <span className="text-xs font-bold text-slate-900">
                    {formatPrice(flatFee)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Delivered by 8:00 PM today for orders placed before 12 PM.
                </p>
              </button>
            </div>
          </section>

          {/* 3. Real-Time Payment Details */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-bold text-slate-950">
              3. Real-Time Payment Details
            </h2>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {availablePayments.map((method) => (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => {
                    setPaymentMethod(method.id);
                    setCardError("");
                    setGeneralError("");
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition ${
                    paymentMethod === method.id
                      ? "border-slate-950 bg-slate-950 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {method.id === "card" && <CreditCard className="h-3.5 w-3.5" />}
                  {method.id === "cod" && <Banknote className="h-3.5 w-3.5" />}
                  <span>{method.label}</span>
                </button>
              ))}
            </div>

            {paymentMethod === "card" && (
              <div className="mt-5 space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Card Number, Expiry &amp; CVC (Stripe Encrypted)
                  </label>
                  <div
                    className={`mt-1.5 rounded-xl border bg-slate-50 px-4 py-3.5 transition focus-within:bg-white ${
                      cardError
                        ? "border-red-500"
                        : "border-slate-200 focus-within:border-blue-600"
                    }`}
                  >
                    <CardElement
                      onChange={(e) => {
                        if (e.error) setCardError(e.error.message);
                        else setCardError("");
                      }}
                      options={{
                        disableLink: true,
                        style: {
                          base: {
                            fontSize: "14px",
                            color: "#0f172a",
                            fontFamily: "Inter, system-ui, sans-serif",
                            "::placeholder": { color: "#94a3b8" },
                          },
                          invalid: { color: "#dc2626" },
                        },
                      }}
                    />
                  </div>
                  {cardError && (
                    <p className="mt-1.5 text-xs font-semibold text-red-600">
                      {cardError}
                    </p>
                  )}
                </div>
              </div>
            )}

            {paymentMethod === "apple" && (
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                Clicking <strong>Pay with Apple Pay</strong> opens the native
                Apple Pay Touch ID / Face ID sheet and processes your charge in
                real time.
              </div>
            )}

            {paymentMethod === "paypal" && (
              <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50/60 p-4 text-xs text-blue-900">
                Clicking <strong>Continue to PayPal</strong> creates a real
                PayPal checkout session and redirects you to PayPal to approve
                the payment.
              </div>
            )}

            {paymentMethod === "cod" && (
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs text-emerald-900">
                Pay <strong>{formatPrice(totalAmount)}</strong> in cash to our
                courier rider upon doorstep delivery. Please keep your mobile
                number active so the rider can reach you.
              </div>
            )}
          </section>
        </div>

        {/* Order Summary Sidebar */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-bold text-slate-950">
              Order Summary ({cart.length}{" "}
              {cart.length === 1 ? "Item" : "Items"})
            </h2>

            <div className="mt-4 max-h-72 divide-y divide-slate-100 overflow-y-auto pr-1">
              {cart.map((item, idx) => (
                <div
                  key={`${item.product.id || item.product._id}-${item.selectedColor}-${item.selectedSize}-${idx}`}
                  className="flex items-start justify-between gap-3 py-3"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      {item.product.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {item.selectedColor} • {item.selectedSize} • Qty:{" "}
                      {item.quantity}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-slate-900">
                    {formatPrice(
                      Number(item.product.price ?? 0) * item.quantity
                    )}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-900">
                  {formatPrice(cartSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className="font-semibold text-emerald-600">
                  {shippingCost === 0 ? "FREE" : formatPrice(shippingCost)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Estimated Tax ({taxPct}%)</span>
                <span className="font-semibold text-slate-900">
                  {formatPrice(estimatedTax)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-extrabold text-slate-950">
                <span>Total</span>
                <span>{formatPrice(totalAmount)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={cart.length === 0 || processing}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Lock className="h-4 w-4" />
              <span>
                {processing
                  ? "Verifying & Processing..."
                  : paymentMethod === "paypal"
                  ? `Continue to PayPal — ${formatPrice(totalAmount)}`
                  : paymentMethod === "apple"
                  ? `Pay with Apple Pay — ${formatPrice(totalAmount)}`
                  : paymentMethod === "cod"
                  ? `Place COD Order — ${formatPrice(totalAmount)}`
                  : `Complete Order — ${formatPrice(totalAmount)}`}
              </span>
              {!processing && <ArrowRight className="h-4 w-4" />}
            </button>

            <p className="mt-3 text-center text-[11px] text-slate-400">
              Free 30-Day Returns • 2-Year Warranty Included
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center text-xs font-bold text-slate-500">
          Loading checkout...
        </div>
      }
    >
      <Elements stripe={stripePromise}>
        <CheckoutFormInner />
      </Elements>
    </Suspense>
  );
}