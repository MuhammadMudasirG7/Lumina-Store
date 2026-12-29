"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail,
  Lock,
  User,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  KeyRound,
  Check,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.02v3.14C3.05 21.2 7.24 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.04c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.18H1.02C.37 7.47 0 8.92 0 10.45c0 1.53.37 2.98 1.02 4.27l4.01-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.79 0 3.41.62 4.68 1.82l3.51-3.51C18.07 1.19 15.3 0 12 0 7.24 0 3.05 2.8 1.02 6.82l4.01 3.14c.98-2.94 3.73-5.21 6.97-5.21Z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01ZM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25Z" />
    </svg>
  );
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

function AuthPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginUser } = useStore();
  const hasHandledGoogleRef = useRef(false);

  const [mode, setMode] = useState("login");
  const [forgotStep, setForgotStep] = useState("email");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [passwordFieldError, setPasswordFieldError] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [devPreviewCode, setDevPreviewCode] = useState("");

  const [appleModalOpen, setAppleModalOpen] = useState(false);
  const [appleName, setAppleName] = useState("");
  const [appleEmail, setAppleEmail] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    resetCode: "",
    newPassword: "",
  });

  useEffect(() => {
    const googleUserParam = searchParams.get("googleUser");
    const oauthError = searchParams.get("error");

    if (oauthError) {
      setErrorMsg(oauthError);
    }

    if (googleUserParam && !hasHandledGoogleRef.current) {
      hasHandledGoogleRef.current = true;
      try {
        const parsedUser = JSON.parse(googleUserParam);
        loginUser(parsedUser);
        router.replace("/");
      } catch {
        hasHandledGoogleRef.current = false;
        setErrorMsg("Could not complete Google sign-in.");
      }
    }
  }, [searchParams, loginUser, router]);

  const passwordChecks = getPasswordChecks(formData.password);
  const isPasswordStrong = passwordChecks.every((c) => c.valid);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setPasswordFieldError("");
    setInfoMsg("");

    if (mode === "signup" && !isPasswordStrong) {
      const missing = passwordChecks
        .filter((c) => !c.valid)
        .map((c) => c.label.toLowerCase())
        .join(", ");
      setPasswordFieldError(`Password must include: ${missing}.`);
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          name: formData.name,
          email: formData.email,
          password: formData.password,
        }),
      });

      const data = await res.json();

      if (!data.success) {
        setErrorMsg(data.error || "Authentication failed");
        setLoading(false);
        return;
      }

      loginUser(data.user);
      router.replace("/");
    } catch (err) {
      setErrorMsg(err.message || "Network error");
    } finally {
      setLoading(false);
    }
  };

  const handleSendResetCode = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setDevPreviewCode("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step: "send-code",
          email: formData.email,
        }),
      });
      const data = await res.json();

      if (!data.success) {
        setErrorMsg(data.error || "Could not send reset email");
        setLoading(false);
        return;
      }

      setInfoMsg(data.message);
      if (data.devCode) {
        setDevPreviewCode(data.devCode);
      }
      setForgotStep("verify");
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setPasswordFieldError("");
    setInfoMsg("");

    const resetChecks = getPasswordChecks(formData.newPassword);
    if (!resetChecks.every((c) => c.valid)) {
      setPasswordFieldError(
        "New password must have 8+ chars, 1 uppercase, 1 number, and 1 symbol."
      );
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step: "reset-password",
          email: formData.email,
          code: formData.resetCode,
          newPassword: formData.newPassword,
        }),
      });
      const data = await res.json();

      if (!data.success) {
        setErrorMsg(data.error || "Invalid code");
        setLoading(false);
        return;
      }

      setInfoMsg(data.message);
      setDevPreviewCode("");
      setMode("login");
      setForgotStep("email");
      setFormData({
        ...formData,
        password: formData.newPassword,
        resetCode: "",
        newPassword: "",
      });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAppleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "oauth",
          provider: "apple",
          name: appleName || appleEmail.split("@")[0],
          email: appleEmail,
        }),
      });
      const data = await res.json();

      if (!data.success) {
        setErrorMsg(data.error || "Apple sign-in failed");
        setLoading(false);
        return;
      }

      loginUser(data.user);
      setAppleModalOpen(false);
      router.replace("/");
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-white">
      {appleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setAppleModalOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-white">
                <AppleIcon />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-950">
                  Sign in with Apple ID
                </h3>
                <p className="text-xs text-slate-500">
                  Syncs your personal cart & account to Lumina Curated
                </p>
              </div>
            </div>

            <form onSubmit={handleAppleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={appleName}
                  onChange={(e) => setAppleName(e.target.value)}
                  placeholder="Mudasir Ali"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Apple ID Email
                </label>
                <input
                  type="email"
                  required
                  value={appleEmail}
                  onChange={(e) => setAppleEmail(e.target.value)}
                  placeholder="mudasir@icloud.com"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setAppleModalOpen(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 rounded-xl bg-slate-950 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {loading ? "Connecting..." : "Continue with Apple"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-12 text-white">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600">
            <div className="h-4 w-4 rotate-45 border-2 border-white" />
          </div>
          <div>
            <span className="block text-base font-bold leading-none tracking-wider">
              LUMINA
            </span>
            <span className="text-[10px] font-semibold tracking-[0.2em] text-blue-400">
              // CURATED
            </span>
          </div>
        </Link>

        <div className="max-w-md">
          <span className="inline-block rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold tracking-widest text-blue-400">
            LUMINA CIRCLE // MEMBERSHIP
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight">
            Sign In to Unlock Your Personal Cart & Drops
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Every member gets a dedicated cloud-synced cart, instant order
            tracking, and private access to seasonal hardware releases.
          </p>

          <div className="mt-8 space-y-3 text-sm text-slate-200">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-blue-400" />
              <span>Your personal cart syncs across sessions in real time</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-blue-400" />
              <span>24-hour early access to seasonal capsules</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-blue-400" />
              <span>Instant order tracking & one-click returns</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 text-blue-400" />
          <span>256-Bit Encrypted Member Portal</span>
        </div>
      </div>

      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-20">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
                <div className="h-3.5 w-3.5 rotate-45 border-2 border-blue-400" />
              </div>
              <span className="text-sm font-bold tracking-wider">LUMINA</span>
            </Link>
            <Link
              href="/"
              className="text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              ← Back to Store
            </Link>
          </div>

          {mode !== "forgot" && (
            <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setErrorMsg("");
                  setPasswordFieldError("");
                  setInfoMsg("");
                }}
                className={`rounded-lg py-2.5 text-xs font-bold transition ${
                  mode === "login"
                    ? "bg-white text-slate-950 shadow-2xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setErrorMsg("");
                  setPasswordFieldError("");
                  setInfoMsg("");
                }}
                className={`rounded-lg py-2.5 text-xs font-bold transition ${
                  mode === "signup"
                    ? "bg-white text-slate-950 shadow-2xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-700">
              <p>{infoMsg}</p>
              {devPreviewCode && (
                <p className="mt-1 font-bold text-slate-900">
                  Verification Code: {devPreviewCode}
                </p>
              )}
            </div>
          )}

          {mode === "forgot" ? (
            <div className="mt-8">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setForgotStep("email");
                  setErrorMsg("");
                  setPasswordFieldError("");
                  setInfoMsg("");
                  setDevPreviewCode("");
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Sign In</span>
              </button>

              <h2 className="mt-4 text-2xl font-bold text-slate-950">
                Reset your password
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                {forgotStep === "email"
                  ? "Enter your registered email and we will send a 6-digit reset code to your inbox."
                  : "Enter the 6-digit verification code sent to your email along with your new password."}
              </p>

              {forgotStep === "email" ? (
                <form onSubmit={handleSendResetCode} className="mt-6 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Registered Email Address
                    </label>
                    <div className="relative mt-1.5">
                      <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) =>
                          setFormData({ ...formData, email: e.target.value })
                        }
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-600 focus:bg-white"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 disabled:opacity-50"
                  >
                    <span>
                      {loading ? "Sending Code..." : "Send Reset Code to Email"}
                    </span>
                    {!loading && <ArrowRight className="h-4 w-4" />}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      6-Digit Verification Code
                    </label>
                    <div className="relative mt-1.5">
                      <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={formData.resetCode}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            resetCode: e.target.value,
                          })
                        }
                        placeholder="123456"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm font-bold tracking-widest outline-none transition focus:border-blue-600 focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      New Password
                    </label>
                    <div className="relative mt-1.5">
                      <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="password"
                        required
                        value={formData.newPassword}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            newPassword: e.target.value,
                          })
                        }
                        placeholder="Enter strong new password"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-600 focus:bg-white"
                      />
                    </div>
                    {passwordFieldError && (
                      <p className="mt-1.5 text-xs font-medium text-red-600">
                        {passwordFieldError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 disabled:opacity-50"
                  >
                    <span>
                      {loading ? "Updating Password..." : "Update Password"}
                    </span>
                    {!loading && <ArrowRight className="h-4 w-4" />}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <>
              <div className="mt-8">
                <h2 className="text-2xl font-bold text-slate-950">
                  {mode === "login"
                    ? "Welcome back to Lumina"
                    : "Create your Lumina account"}
                </h2>
                <p className="mt-1.5 text-sm text-slate-500">
                  {mode === "login"
                    ? "Sign in to add items to your cart and track orders."
                    : "Register now to start adding products to your personal cart."}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {mode === "signup" && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Full Name
                    </label>
                    <div className="relative mt-1.5">
                      <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                        placeholder="Mudasir Ali"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-600 focus:bg-white"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Email Address
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700">
                      Password
                    </label>
                    {mode === "login" && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode("forgot");
                          setForgotStep("email");
                          setErrorMsg("");
                          setPasswordFieldError("");
                          setInfoMsg("");
                        }}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative mt-1.5">
                    <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={formData.password}
                      onChange={(e) => {
                        setFormData({ ...formData, password: e.target.value });
                        if (passwordFieldError) setPasswordFieldError("");
                      }}
                      placeholder="••••••••••••"
                      className={`w-full rounded-xl border bg-slate-50 py-3 pl-10 pr-10 text-sm outline-none transition focus:bg-white ${
                        passwordFieldError
                          ? "border-red-400 focus:border-red-500"
                          : "border-slate-200 focus:border-blue-600"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {passwordFieldError && (
                    <p className="mt-1.5 text-xs font-medium text-red-600">
                      {passwordFieldError}
                    </p>
                  )}

                  {mode === "signup" && (
                    <div className="mt-3 space-y-1.5 rounded-xl border border-slate-100 bg-slate-50 p-3">
                      <p className="text-[11px] font-bold text-slate-700">
                        Password Requirements:
                      </p>
                      {passwordChecks.map((rule) => (
                        <div
                          key={rule.id}
                          className={`flex items-center gap-1.5 text-[11px] font-medium ${
                            rule.valid
                              ? "text-emerald-600"
                              : formData.password.length > 0
                              ? "text-red-500"
                              : "text-slate-400"
                          }`}
                        >
                          {rule.valid ? (
                            <Check className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <X className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span>{rule.label}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 disabled:opacity-50"
                >
                  <span>
                    {loading
                      ? "Please wait..."
                      : mode === "login"
                      ? "Sign In to Store"
                      : "Create Account & Continue"}
                  </span>
                  {!loading && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white px-3 font-medium text-slate-400">
                    Or continue with
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <a
                  href="/api/auth/google"
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
                >
                  <GoogleIcon />
                  <span>Google</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setAppleModalOpen(true);
                    setErrorMsg("");
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
                >
                  <AppleIcon />
                  <span>Apple ID</span>
                </button>
              </div>
            </>
          )}

          <div className="mt-6 text-center">
            <Link
              href="/"
              className="text-xs font-semibold text-slate-500 transition hover:text-slate-900"
            >
              ← Browse Storefront
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
          Loading authentication...
        </div>
      }
    >
      <AuthPageContent />
    </Suspense>
  );
}