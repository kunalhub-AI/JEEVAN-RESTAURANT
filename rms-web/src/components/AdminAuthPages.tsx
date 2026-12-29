import React, { useMemo, useState, useEffect } from "react";
import {
  ShieldCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  Building2,
  Phone,
  KeyRound,
  UtensilsCrossed,
} from "lucide-react";
import { supabase, setRememberMePreference } from "../lib/supabase";
import { useRms } from "../context/RmsContext";

function evaluatePasswordStrength(pw: string): {
  score: number;
  label: string;
  color: string;
} {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { score, label: "Weak", color: "bg-red-500" };
  if (score <= 3) return { score, label: "Moderate", color: "bg-amber-500" };
  return { score, label: "Strong", color: "bg-emerald-500" };
}

export function AdminAuthPages() {
  const {
    setupHasAdmin,
    setupLoaded,
    refreshSetupState,
    isPasswordRecovery,
    clearPasswordRecovery,
    showToast,
  } = useRms();
  const [view, setView] = useState<"login" | "signup" | "forgot" | "reset">(
    "login"
  );
  const [userChoseView, setUserChoseView] = useState(false);
  const [needsEmailConfirm, setNeedsEmailConfirm] = useState(false);

  const [fullName, setFullName] = useState("");
  const [restaurantName, setRestaurantName] = useState("Jeevan Restaurant");
  const [email, setEmail] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  useEffect(() => {
    if (isPasswordRecovery || window.location.hash.includes("type=recovery")) {
      setView("reset");
      return;
    }
    if (!setupLoaded || userChoseView) return;
    setView(setupHasAdmin ? "login" : "signup");
  }, [setupHasAdmin, setupLoaded, isPasswordRecovery, userChoseView]);

  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    setInfoMsg("");
    setNeedsEmailConfirm(false);
    setRememberMePreference(rememberMe);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) {
      const msg = error.message || "Unable to sign in.";
      if (msg.toLowerCase().includes("email not confirmed")) {
        setNeedsEmailConfirm(true);
        setErrorMsg(
          "Your admin email is not verified yet. Open the confirmation link in your inbox, or click Resend Confirmation Email below."
        );
      } else if (msg.toLowerCase().includes("invalid login credentials")) {
        setErrorMsg(
          "Invalid email or password. Use the exact email & password created during Initial Admin Setup, or click Forgot Password."
        );
      } else {
        setErrorMsg(msg);
      }
      setBusy(false);
      return;
    }

    // Verify user is an active Admin in admin_profiles
    if (data.user) {
      const { data: prof } = await supabase
        .from("admin_profiles")
        .select("id, is_active")
        .eq("id", data.user.id)
        .maybeSingle();

      if (!prof || !prof.is_active) {
        await supabase.auth.signOut();
        setErrorMsg("Unauthorized account: Admin privileges are required.");
        setBusy(false);
        return;
      }
    }

    showToast("success", "Signed in to Restaurant Management Console.");
    setBusy(false);
  };

  const handleResendConfirmation = async () => {
    if (!email.trim()) {
      setErrorMsg("Enter your registered admin email address first.");
      return;
    }
    setBusy(true);
    setErrorMsg("");
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email.trim().toLowerCase(),
      options: {
        emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
      },
    });
    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
    } else {
      setNeedsEmailConfirm(false);
      setInfoMsg("Verification email re-sent. Check your inbox and spam folder.");
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Password and Confirm Password do not match.");
      return;
    }
    if (setupHasAdmin && !inviteCode.trim()) {
      setErrorMsg(
        "Initial setup is already completed. Enter an authorized Admin Invitation Code."
      );
      return;
    }

    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
        data: {
          full_name: fullName.trim(),
          restaurant_name: restaurantName.trim(),
          mobile_number: mobileNumber.trim(),
          invite_code: inviteCode.trim().toUpperCase(),
        },
      },
    });

    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    await refreshSetupState();
    if (data.session) {
      showToast("success", "Admin account created & signed in!");
    } else {
      setInfoMsg(
        "Admin account registered! Please check your email inbox to verify your email address before logging in."
      );
      setView("login");
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    setInfoMsg("");

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      { redirectTo: `${window.location.origin}${window.location.pathname}#type=recovery` }
    );
    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
    } else {
      setInfoMsg(
        "Password reset instructions have been sent to your registered admin email."
      );
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8 || password !== confirmPassword) {
      setErrorMsg("Passwords must match and be at least 8 characters.");
      return;
    }
    setBusy(true);
    setErrorMsg("");
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
    } else {
      clearPasswordRecovery();
      showToast("success", "Password updated successfully.");
      setView("login");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0B0B12] p-4 text-white relative overflow-hidden">
      <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-[#7C3AED]/20 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#EC4899]/20 blur-[120px]" />

      <div className="relative z-10 w-full max-w-md rounded-3xl bg-[#191925] border border-[#2d2d42] p-7 sm:p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#EC4899] shadow-lg mb-3">
            <UtensilsCrossed className="h-7 w-7 text-white" />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7C3AED]/15 border border-[#7C3AED]/40 px-3 py-0.5 text-[11px] font-semibold text-[#c4b5fd]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin-Only Restaurant Management System
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight">
            {view === "login" && "Admin Sign In"}
            {view === "signup" &&
              (setupHasAdmin ? "Invited Admin Sign Up" : "First-Admin Initial Setup")}
            {view === "forgot" && "Admin Password Recovery"}
            {view === "reset" && "Set New Admin Password"}
          </h1>
          <p className="mt-1 text-xs text-gray-400">
            {view === "signup" && !setupHasAdmin
              ? "Configure the primary Restaurant Admin account. Public signup locks automatically afterward."
              : view === "signup" && setupHasAdmin
              ? "Only needed for additional co-admins. Already created your account? Click Admin Login below."
              : "Unified Supabase Backend for Website & Android App"}
          </p>
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-xl bg-red-500/15 border border-red-500/40 px-3.5 py-2.5 text-xs text-red-200 space-y-2">
            <div>{errorMsg}</div>
            {needsEmailConfirm && (
              <button
                type="button"
                disabled={busy}
                onClick={handleResendConfirmation}
                className="rounded-lg bg-red-500/30 hover:bg-red-500/45 border border-red-400/50 px-3 py-1.5 font-bold text-white cursor-pointer"
              >
                Resend Confirmation Email
              </button>
            )}
          </div>
        )}
        {infoMsg && (
          <div className="mb-4 rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-3.5 py-2.5 text-xs text-emerald-200">
            {infoMsg}
          </div>
        )}

        {view === "login" && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@restaurant.com"
                  className="rms-input !pl-10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type={showPw ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="rms-input !pl-10 !pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Remember Me
              </label>
              <button
                type="button"
                onClick={() => {
                  setUserChoseView(true);
                  setErrorMsg("");
                  setInfoMsg("");
                  setView("forgot");
                }}
                className="font-semibold text-[#EC4899] hover:underline cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rms-btn-primary py-3 text-sm shadow-lg disabled:opacity-60"
            >
              {busy ? "Signing In..." : "Secure Admin Login"}
            </button>

            <div className="pt-3 border-t border-[#2d2d42] text-center text-xs text-gray-400">
              {!setupHasAdmin ? (
                <>
                  First time setting up?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setUserChoseView(true);
                      setErrorMsg("");
                      setInfoMsg("");
                      setView("signup");
                    }}
                    className="font-bold text-[#c4b5fd] hover:underline cursor-pointer"
                  >
                    Complete Initial Admin Setup
                  </button>
                </>
              ) : (
                <>
                  Have an authorized invite code?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setUserChoseView(true);
                      setErrorMsg("");
                      setInfoMsg("");
                      setView("signup");
                    }}
                    className="font-bold text-[#c4b5fd] hover:underline cursor-pointer"
                  >
                    Invited Admin Sign Up
                  </button>
                </>
              )}
            </div>
          </form>
        )}

        {view === "signup" && (
          <form onSubmit={handleSignUp} className="space-y-3.5">
            {setupHasAdmin && (
              <div>
                <label className="block text-xs font-semibold text-[#EC4899] mb-1">
                  Authorized Invitation Code *
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#EC4899]" />
                  <input
                    type="text"
                    required
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="Enter Owner-issued invite code"
                    className="rms-input !pl-10 font-mono"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Admin Name"
                    className="rms-input !pl-9"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Restaurant Name *
                </label>
                <div className="relative">
                  <Building2 className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    required
                    value={restaurantName}
                    onChange={(e) => setRestaurantName(e.target.value)}
                    className="rms-input !pl-9"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@resto.com"
                  className="rms-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Mobile Number *
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="tel"
                    required
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="093594 81210"
                    className="rms-input !pl-9"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Password *
              </label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars, upper/lower, number, symbol"
                  className="rms-input !pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {/* Password Strength Indicator */}
              {password.length > 0 && (
                <div className="mt-2 space-y-1">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((bar) => (
                      <div
                        key={bar}
                        className={`h-1.5 flex-1 rounded-full ${
                          bar <= strength.score ? strength.color : "bg-gray-700"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-gray-400">
                    Password Strength: <strong className="text-white">{strength.label}</strong>
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Confirm Password *
              </label>
              <input
                type={showPw ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="rms-input"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rms-btn-primary py-3 text-sm shadow-lg disabled:opacity-60"
            >
              {busy
                ? "Creating Admin Account..."
                : setupHasAdmin
                ? "Verify Invite & Create Admin"
                : "Create Primary Admin Account"}
            </button>

            <div className="text-center text-xs text-gray-400 pt-2">
              Already registered?{" "}
              <button
                type="button"
                onClick={() => {
                  setUserChoseView(true);
                  setErrorMsg("");
                  setInfoMsg("");
                  setView("login");
                }}
                className="font-bold text-[#c4b5fd] hover:underline cursor-pointer"
              >
                Admin Login
              </button>
            </div>
          </form>
        )}

        {view === "forgot" && (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Registered Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rms-input"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rms-btn-primary py-3 text-sm"
            >
              {busy ? "Sending..." : "Send Password Reset Link"}
            </button>
            <button
              type="button"
              onClick={() => setView("login")}
              className="w-full text-xs text-gray-400 hover:text-white cursor-pointer"
            >
              Back to Login
            </button>
          </form>
        )}

        {view === "reset" && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                New Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="rms-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="rms-input"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rms-btn-primary py-3 text-sm"
            >
              {busy ? "Updating..." : "Update Admin Password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
