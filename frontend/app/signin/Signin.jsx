"use client";

import React, { useEffect, useState } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FcGoogle } from "react-icons/fc";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { API_URL, apiFetch } from "../lib/api";
import { useAuth } from "../context/AuthContext";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
});

const Signin = () => {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [step, setStep] = useState("register"); // "register" | "otp"
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleGoogleSignIn = () => {
    window.location.href = `${API_URL}/api/auth/google/login`;
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setError("");
    setInfo("");

    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
        }),
      });
      setInfo(data.message || "Verification code sent to your email.");
      setStep("otp");
      setCooldown(45);
    } catch (err) {
      setError(err.message || "Unable to create account.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setError("");
    setInfo("");

    if (!/^\d{6}$/.test(otp.trim())) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch("/api/auth/verify-otp", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          otp: otp.trim(),
        }),
      });
      await refreshUser();
      router.push("/profile/edit");
    } catch (err) {
      setError(err.message || "Invalid or expired verification code.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resending || cooldown > 0) return;
    setResending(true);
    setError("");
    setInfo("");
    try {
      const data = await apiFetch("/api/auth/resend-otp", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          purpose: "signup",
        }),
      });
      setInfo(data.message || "A new verification code has been sent.");
      setCooldown(45);
    } catch (err) {
      setError(err.message || "Could not resend verification code.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className={`${jakarta.className} md:flex min-h-screen max-w-full bg-black`}>
      <div className="md:w-1/2 w-full bg-black min-h-screen flex flex-col justify-center items-center py-10 px-8 sm:px-14 lg:px-28 xl:px-36">
        <Link href="/" aria-label="Rural Scout Home">
          <img src="/white-logo.png" alt="Rural Scout Logo" className="h-10 w-14 mb-9 cursor-pointer" />
        </Link>

        {step === "register" ? (
          <>
            <h1 className="text-white text-3xl text-center font-semibold pb-10">
              Create your free account
            </h1>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="flex flex-row justify-center items-center font-bold border-2 border-neutral-700 rounded-full w-full px-4 py-3 hover:bg-neutral-800 ease-in-out duration-200 cursor-pointer"
            >
              <FcGoogle className="mr-2.5 text-[22px]" />
              <span className="text-white text-center inline">Continue with Google</span>
            </button>

            <p className="py-6 text-neutral-600 text-sm">or</p>

            {error && (
              <div className="w-full mb-4 rounded-2xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleRegister} className="flex flex-col justify-center items-center gap-4 w-full">
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                autoComplete="name"
                className="text-white placeholder:text-neutral-500 bg-[hsl(0_0%_100%/8%)] focus:ring-2 focus:ring-white/85 outline-none w-full rounded-2xl py-3 px-5 text-sm"
                placeholder="Full name"
              />

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="text-white placeholder:text-neutral-500 bg-[hsl(0_0%_100%/8%)] focus:ring-2 focus:ring-white/85 outline-none w-full rounded-2xl py-3 px-5 text-sm"
                placeholder="Enter email address"
              />

              <div className="relative w-full">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className="text-white placeholder:text-neutral-500 bg-[hsl(0_0%_100%/8%)] focus:ring-2 focus:ring-white/85 outline-none w-full rounded-2xl py-3 pl-5 pr-12 text-sm"
                  placeholder="Create password (min. 8 characters)"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white cursor-pointer"
                >
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-white text-black font-semibold text-center px-5 py-3 rounded-full hover:bg-neutral-200 disabled:opacity-50 transition cursor-pointer mt-1"
              >
                {submitting ? "Sending verification code..." : "Continue"}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="text-white text-3xl text-center font-semibold pb-3">
              Verify your email
            </h1>
            <p className="text-neutral-400 text-sm text-center pb-8 max-w-sm">
              Enter the 6-digit verification code sent to{" "}
              <span className="text-white font-medium">{email}</span>.
            </p>

            {error && (
              <div className="w-full mb-4 rounded-2xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-300">
                {error}
              </div>
            )}
            {info && (
              <div className="w-full mb-4 rounded-2xl bg-white/10 border border-white/15 px-4 py-3 text-xs text-neutral-200">
                {info}
              </div>
            )}

            <form onSubmit={handleVerifyOtp} className="flex flex-col justify-center items-center gap-4 w-full">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                required
                className="text-white text-center tracking-[0.4em] text-lg font-semibold placeholder:text-neutral-500 placeholder:tracking-normal bg-[hsl(0_0%_100%/8%)] focus:ring-2 focus:ring-white/85 outline-none w-full rounded-2xl py-3.5 px-5"
                placeholder="000000"
              />

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-white text-black font-semibold text-center px-5 py-3 rounded-full hover:bg-neutral-200 disabled:opacity-50 transition cursor-pointer"
              >
                {submitting ? "Verifying..." : "Verify & Create Account"}
              </button>
            </form>

            <div className="flex items-center justify-between w-full mt-5 text-xs text-neutral-400">
              <button
                type="button"
                onClick={() => {
                  setStep("register");
                  setOtp("");
                  setError("");
                }}
                className="hover:text-white underline cursor-pointer"
              >
                Change email
              </button>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resending || cooldown > 0}
                className="hover:text-white disabled:opacity-50 cursor-pointer"
              >
                {cooldown > 0
                  ? `Resend code in ${cooldown}s`
                  : resending
                  ? "Resending..."
                  : "Resend code"}
              </button>
            </div>
          </>
        )}

        <p className="text-neutral-400 py-5 text-[12px] text-center">
          By continuing, you agree to Our{" "}
          <Link href="/terms" className="underline">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline">
            Privacy Policy
          </Link>
          .
        </p>

        <div className="text-neutral-400 pt-6 text-[14px]">
          <p>
            Already have an account?{" "}
            <Link href="/login" className="font-bold text-white hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>

      {/* Right Editorial Panel */}
      <div
        className="hidden md:flex md:w-1/2 relative bg-neutral-950 bg-cover bg-center items-end p-12"
        style={{ backgroundImage: "url('/signin.png')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
        <div className="relative z-10 max-w-md text-white">
          <p className="text-xs font-semibold uppercase tracking-widest text-neutral-300 mb-2">
            Rural Scout
          </p>
          <h2 className="text-3xl font-bold leading-snug">
            Showcase your sporting journey and get discovered beyond borders.
          </h2>
        </div>
      </div>
    </div>
  );
};

export default Signin;
