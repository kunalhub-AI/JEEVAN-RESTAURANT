"use client";

import React, { useState } from "react";
import { Shield, Eye, EyeOff, Lock, Mail, KeyRound, AlertTriangle } from "lucide-react";

interface OwnerLoginViewProps {
  ownerProvisioned: boolean;
  onAuthenticated: () => void;
}

export function OwnerLoginView({
  ownerProvisioned,
  onAuthenticated,
}: OwnerLoginViewProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [mfaStep, setMfaStep] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recoveryInfo, setRecoveryInfo] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setRecoveryInfo("");
    try {
      const res = await fetch("/api/v1/owner/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login",
          email,
          password,
          rememberMe,
          totpCode: mfaStep ? totpCode : undefined,
        }),
      });
      const data = await res.json();
      if (res.status === 202 && data?.mfaRequired) {
        setMfaStep(true);
        setError("");
      } else if (!res.ok) {
        setError(data?.error || "Authentication failed.");
      } else if (data?.authenticated) {
        onAuthenticated();
      }
    } catch {
      setError("Unable to reach secure authentication server.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async () => {
    setError("");
    const res = await fetch("/api/v1/owner/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "forgot_password" }),
    });
    const data = await res.json();
    setRecoveryInfo(data?.message || "Contact server administrator.");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#04110b] via-forest-950 to-[#091f15] p-4 text-cream-50">
      <div className="w-full max-w-md rounded-3xl border border-gold-500/40 bg-forest-900/90 backdrop-blur-xl p-8 shadow-[0_30px_90px_rgba(0,0,0,0.65)]">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-gold-400/50 bg-gold-500/15 text-gold-300">
          <Shield className="h-7 w-7" />
        </div>
        <p className="text-center text-[11px] font-bold uppercase tracking-[0.24em] text-gold-400">
          Restricted Owner Portal
        </p>
        <h1 className="mt-1 text-center font-serif text-3xl font-bold text-cream-50">
          JEEVAN RESTAURANT
        </h1>
        <p className="mt-1 text-center text-xs text-cream-200/70">
          Authorized Single-Owner Administration System
        </p>

        {!ownerProvisioned && (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-400/40 bg-amber-500/15 p-3.5 text-xs text-amber-100">
            <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <strong>Owner Not Yet Provisioned:</strong> No default password exists. Provision your single OWNER account on the server terminal via:
              <code className="mt-1.5 block rounded bg-black/40 p-2 font-mono text-[11px] text-gold-300">
                npm.cmd run provision-owner -- --email=&quot;owner@jeevanrestaurant.com&quot; --password=&quot;YourStrongPass123&quot;
              </code>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-red-400/40 bg-red-500/15 px-3.5 py-2.5 text-xs text-red-200">
            {error}
          </div>
        )}
        {recoveryInfo && (
          <div className="mt-4 rounded-xl border border-gold-500/40 bg-forest-950/80 px-3.5 py-2.5 text-xs text-gold-200 leading-relaxed">
            {recoveryInfo}
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gold-300 mb-1">
              Owner Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gold-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@jeevanrestaurant.com"
                className="w-full rounded-xl border border-gold-500/35 bg-forest-950 pl-10 pr-3 py-3 text-sm text-cream-50 focus:border-gold-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gold-300 mb-1">
              Owner Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gold-400" />
              <input
                type={showPw ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-gold-500/35 bg-forest-950 pl-10 pr-10 py-3 text-sm text-cream-50 focus:border-gold-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPw((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-cream-200/70 hover:text-gold-300 cursor-pointer"
                aria-label="Show or hide password"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {mfaStep && (
            <div>
              <label className="block text-xs font-semibold text-gold-300 mb-1">
                <KeyRound className="inline h-3.5 w-3.5 mr-1" />
                6-Digit Authenticator MFA Code
              </label>
              <input
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="123456"
                className="w-full rounded-xl border border-gold-400 bg-forest-950 px-4 py-3 text-center font-mono text-lg tracking-[0.3em] text-gold-300 focus:outline-none"
              />
            </div>
          )}

          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-2 text-cream-200/85 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              Remember Me (14 days)
            </label>
            <button
              type="button"
              onClick={handleForgot}
              className="font-semibold text-gold-300 hover:underline cursor-pointer"
            >
              Forgot Password?
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-gradient-to-r from-gold-500 to-gold-400 py-3.5 text-sm font-bold text-forest-950 shadow-lg hover:brightness-110 transition-all cursor-pointer disabled:opacity-60"
          >
            {loading
              ? "Verifying Owner Credentials..."
              : mfaStep
              ? "Verify MFA & Enter Dashboard"
              : "Sign In as Restaurant Owner"}
          </button>
        </form>

        <p className="mt-6 text-center text-[11px] text-cream-200/50">
          Protected by HttpOnly Strict Cookies, Bcrypt-12, CSRF &amp; Brute-Force Lockout
        </p>
      </div>
    </div>
  );
}
