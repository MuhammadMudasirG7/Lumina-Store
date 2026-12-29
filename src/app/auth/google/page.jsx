"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { useStore } from "@/context/StoreContext";

function GoogleGLogo() {
  return (
    <svg className="h-10 w-10" viewBox="0 0 24 24">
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

export default function GoogleAuthRedirectPage() {
  const router = useRouter();
  const { loginUser } = useStore();

  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleEmailNext = (e) => {
    e.preventDefault();
    setErrorMsg("");
    if (!email.trim() || !email.includes("@")) {
      setErrorMsg("Enter a valid email or phone number");
      return;
    }
    setStep("password");
  };

  const handlePasswordNext = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!password.trim()) {
      setErrorMsg("Enter a password");
      return;
    }

    setLoading(true);
    try {
      const displayName = email
        .split("@")[0]
        .replace(/[._-]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "oauth",
          provider: "google",
          name: displayName,
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        setErrorMsg(data.error || "Google sign-in failed");
        setLoading(false);
        return;
      }

      loginUser(data.user);
      router.push("/");
    } catch (err) {
      setErrorMsg(err.message || "Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#f0f4f9] px-4 py-8 text-[#1f1f1f]">
      <div className="w-full max-w-[920px] rounded-[28px] bg-white p-8 shadow-xs sm:p-11">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12">
          <div className="flex flex-col justify-start">
            <GoogleGLogo />
            <h1 className="mt-5 text-[32px] font-normal leading-tight tracking-tight text-[#1f1f1f]">
              {step === "email"
                ? "Sign in to Lumina Curated"
                : "Welcome"}
            </h1>

            {step === "email" ? (
              <p className="mt-3 text-[15px] leading-relaxed text-[#444746]">
                Sign in with your Google Account to sync your personal cart,
                saved wishlist, and live orders on Lumina Curated.
              </p>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  setErrorMsg("");
                }}
                className="mt-4 inline-flex w-fit items-center gap-2 rounded-full border border-[#747775]/40 px-3 py-1 text-xs font-medium text-[#1f1f1f] hover:bg-slate-50"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0b57d0] text-[11px] font-bold text-white">
                  {email.charAt(0).toUpperCase()}
                </span>
                <span>{email}</span>
                <span className="text-[#444746]">▾</span>
              </button>
            )}
          </div>

          <div className="flex flex-col justify-between pt-2 md:pt-14">
            {step === "email" ? (
              <form onSubmit={handleEmailNext} className="space-y-6">
                <div>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      autoFocus
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email or phone"
                      className="w-full rounded-md border border-[#747775] bg-white px-3.5 py-3.5 text-base text-[#1f1f1f] outline-none transition focus:border-2 focus:border-[#0b57d0]"
                    />
                  </div>

                  {errorMsg && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#b3261e]">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errorMsg}</span>
                    </p>
                  )}

                  <Link
                    href="/auth"
                    className="mt-2 inline-block text-sm font-medium text-[#0b57d0] hover:underline"
                  >
                    Forgot email?
                  </Link>
                </div>

                <p className="text-sm leading-relaxed text-[#444746]">
                  Not your computer? Use Guest mode to sign in privately.{" "}
                  <Link
                    href="/"
                    className="font-medium text-[#0b57d0] hover:underline"
                  >
                    Learn more about using Guest mode
                  </Link>
                </p>

                <div className="flex items-center justify-end gap-4 pt-4">
                  <Link
                    href="/auth"
                    className="rounded-full px-5 py-2.5 text-sm font-medium text-[#0b57d0] transition hover:bg-[#0b57d0]/8"
                  >
                    Create account
                  </Link>
                  <button
                    type="submit"
                    className="rounded-full bg-[#0b57d0] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#0842a0] hover:shadow-sm"
                  >
                    Next
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handlePasswordNext} className="space-y-6">
                <div>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoFocus
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-md border border-[#747775] bg-white px-3.5 py-3.5 text-base text-[#1f1f1f] outline-none transition focus:border-2 focus:border-[#0b57d0]"
                  />

                  {errorMsg && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#b3261e]">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errorMsg}</span>
                    </p>
                  )}

                  <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm text-[#1f1f1f]">
                    <input
                      type="checkbox"
                      checked={showPassword}
                      onChange={(e) => setShowPassword(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#0b57d0]"
                    />
                    <span>Show password</span>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-4 pt-6">
                  <Link
                    href="/auth"
                    className="rounded-full px-5 py-2.5 text-sm font-medium text-[#0b57d0] transition hover:bg-[#0b57d0]/8"
                  >
                    Forgot password?
                  </Link>
                  <button
                    type="submit"
                    disabled={loading}
                    className="rounded-full bg-[#0b57d0] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#0842a0] disabled:opacity-50"
                  >
                    {loading ? "Signing in..." : "Next"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 flex w-full max-w-[920px] flex-wrap items-center justify-between px-3 text-xs text-[#444746]">
        <span>English (United States) ▾</span>
        <div className="flex items-center gap-6">
          <Link href="/" className="hover:text-[#1f1f1f]">
            Back to Lumina
          </Link>
          <span>Help</span>
          <span>Privacy</span>
          <span>Terms</span>
        </div>
      </div>
    </div>
  );
}
