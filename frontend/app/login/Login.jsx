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

const OAUTH_ERROR_MESSAGES = {
  google_cancelled: "Google sign-in was cancelled.",
  invalid_oauth_state: "Security check failed during Google sign-in. Please try again.",
  google_token_failed: "Unable to complete Google authentication. Please try again.",
  google_token_missing: "Google authentication did not return a token.",
  google_userinfo_failed: "Could not retrieve your Google profile information.",
  google_email_missing: "No email address was returned by Google.",
};

const Login = () => {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [mode, setMode] = useState("login"); // "login" | "forgot" | "reset"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [resetOtp, setResetOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const errKey = params.get("error");
    if (errKey && OAUTH_ERROR_MESSAGES[errKey]) {
      setError(OAUTH_ERROR_MESSAGES[errKey]);
    }
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleGoogleLogin = () => {
    window.location.href = `${API_URL}/api/auth/google/login`;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setError("");
    setInfo("");
    setSubmitting(true);

    try {
      const user = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });
      await refreshUser();
      if (user.has_athlete_profile) {
        router.push("/talents");
      } else {
        router.push("/profile/edit");
      }
    } catch (err) {
      setError(err.message || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setError("");
    setInfo("");
    setSubmitting(true);

    try {
      const data = await apiFetch("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: email.trim() }),
      });
      setInfo(data.message);
      setMode("reset");
      setCooldown(45);
    } catch (err) {
      setError(err.message || "Could not send reset code.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setError("");
    setInfo("");

    if (!/^\d{6}$/.test(resetOtp.trim())) {
      setError("Please enter the 6-digit reset code.");
      return;
    }
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiFetch("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          otp: resetOtp.trim(),
          new_password: newPassword,
        }),
      });
      setInfo(data.message || "Password updated. You can now log in.");
      setPassword("");
      setResetOtp("");
      setNewPassword("");
      setMode("login");
    } catch (err) {
      setError(err.message || "Could not reset password.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendResetOtp = async () => {
    if (cooldown > 0) return;
    setError("");
    setInfo("");
    try {
      const data = await apiFetch("/api/auth/resend-otp", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          purpose: "password_reset",
        }),
      });
      setInfo(data.message);
      setCooldown(45);
    } catch (err) {
      setError(err.message || "Could not resend code.");
    }
  };

  return (
    <div className={`${jakarta.className} md:flex min-h-screen max-w-full bg-black`}>
      <div className="md:w-1/2 w-full bg-black min-h-screen flex flex-col justify-center items-center py-10 px-8 sm:px-14 lg:px-28 xl:px-36">
        <Link href="/" aria-label="Rural Scout Home">
          <img src="/white-logo.png" alt="Rural Scout Logo" className="h-10 w-14 mb-9 cursor-pointer" />
        </Link>

        {mode === "login" && (
          <>
            <h1 className="text-white text-3xl text-center font-semibold pb-10">
              Welcome Back
            </h1>

            <button
              type="button"
              onClick={handleGoogleLogin}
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
            {info && (
              <div className="w-full mb-4 rounded-2xl bg-white/10 border border-white/15 px-4 py-3 text-xs text-neutral-200">
                {info}
              </div>
            )}

            <form onSubmit={handleLogin} className="flex flex-col justify-center items-center gap-4 w-full">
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
                  autoComplete="current-password"
                  className="text-white placeholder:text-neutral-500 bg-[hsl(0_0%_100%/8%)] focus:ring-2 focus:ring-white/85 outline-none w-full rounded-2xl py-3 pl-5 pr-12 text-sm"
                  placeholder="Enter password"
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

              <div className="w-full flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setInfo("");
                    setMode("forgot");
                  }}
                  className="text-xs text-neutral-400 hover:text-white cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-white text-black font-semibold text-center px-5 py-3 rounded-full hover:bg-neutral-200 disabled:opacity-50 transition cursor-pointer"
              >
                {submitting ? "Logging in..." : "Continue"}
              </button>
            </form>
          </>
        )}

        {mode === "forgot" && (
          <>
            <h1 className="text-white text-3xl text-center font-semibold pb-3">
              Reset your password
            </h1>
            <p className="text-neutral-400 text-sm text-center pb-8 max-w-sm">
              Enter your registered email address and we will send a 6-digit reset code.
            </p>

            {error && (
              <div className="w-full mb-4 rounded-2xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleForgotPassword} className="flex flex-col gap-4 w-full">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="text-white placeholder:text-neutral-500 bg-[hsl(0_0%_100%/8%)] focus:ring-2 focus:ring-white/85 outline-none w-full rounded-2xl py-3 px-5 text-sm"
                placeholder="Enter email address"
              />

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-white text-black font-semibold text-center px-5 py-3 rounded-full hover:bg-neutral-200 disabled:opacity-50 transition cursor-pointer"
              >
                {submitting ? "Sending code..." : "Send Reset Code"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setError("");
                  setMode("login");
                }}
                className="text-xs text-neutral-400 hover:text-white text-center mt-2 cursor-pointer"
              >
                Back to log in
              </button>
            </form>
          </>
        )}

        {mode === "reset" && (
          <>
            <h1 className="text-white text-3xl text-center font-semibold pb-3">
              Enter reset code
            </h1>
            <p className="text-neutral-400 text-sm text-center pb-8 max-w-sm">
              Check <span className="text-white font-medium">{email}</span> for your 6-digit code.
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

            <form onSubmit={handleResetPassword} className="flex flex-col gap-4 w-full">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={resetOtp}
                onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, ""))}
                required
                className="text-white text-center tracking-[0.4em] text-lg font-semibold placeholder:text-neutral-500 placeholder:tracking-normal bg-[hsl(0_0%_100%/8%)] focus:ring-2 focus:ring-white/85 outline-none w-full rounded-2xl py-3 px-5"
                placeholder="000000"
              />

              <div className="relative w-full">
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={8}
                  className="text-white placeholder:text-neutral-500 bg-[hsl(0_0%_100%/8%)] focus:ring-2 focus:ring-white/85 outline-none w-full rounded-2xl py-3 pl-5 pr-12 text-sm"
                  placeholder="New password (min. 8 characters)"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={showNewPassword ? "Hide password" : "Show password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white cursor-pointer"
                >
                  {showNewPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-white text-black font-semibold text-center px-5 py-3 rounded-full hover:bg-neutral-200 disabled:opacity-50 transition cursor-pointer"
              >
                {submitting ? "Updating password..." : "Reset Password"}
              </button>
            </form>

            <div className="flex items-center justify-between w-full mt-5 text-xs text-neutral-400">
              <button
                type="button"
                onClick={() => setMode("login")}
                className="hover:text-white underline cursor-pointer"
              >
                Back to log in
              </button>
              <button
                type="button"
                onClick={handleResendResetOtp}
                disabled={cooldown > 0}
                className="hover:text-white disabled:opacity-50 cursor-pointer"
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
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
            Don&apos;t have an account?{" "}
            <Link href="/signin" className="font-bold text-white hover:underline">
              Get Started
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
            Connecting rural sporting talent directly with scouts and opportunities.
          </h2>
        </div>
      </div>
    </div>
  );
};

export default Login;
