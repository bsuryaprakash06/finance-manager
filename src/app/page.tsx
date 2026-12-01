"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth, AccountType } from "@/context/AuthContext";
import FinanceLiveBackground from "@/components/FinanceLiveBackground";
import {
  TrendingUp,
  Users,
  User,
  Sparkles,
  AlertCircle,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Lock,
  LogIn,
  ShieldCheck,
  Sun,
  Moon,
} from "lucide-react";

type LoginStep = "entry" | "mode" | "credentials";

export default function HomePage() {
  const router = useRouter();
  const { login, loginDemo, validateGmail } = useAuth();

  // Stepped UI state
  const [step, setStep] = useState<LoginStep>("entry");
  const [selectedType, setSelectedType] = useState<"individual" | "group_family">("individual");
  const isDemoEnabled = process.env.NEXT_PUBLIC_ENABLE_DEMO !== "false";

  // Credentials form state
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Live TTL Countdown Timer (active only during lockout)
  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const timer = setInterval(() => {
      setLockoutSeconds((prev) => {
        if (prev <= 1) {
          setError(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [lockoutSeconds]);

  const formatCountdown = (totalSec: number) => {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // Subtle Theme Toggle state (matches Header)
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("theme");
      if (saved === "light") {
        setTheme("light");
      } else {
        setTheme("dark");
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    if (next === "light") {
      document.documentElement.classList.remove("dark");
      document.documentElement.classList.add("light");
    } else {
      document.documentElement.classList.add("dark");
      document.documentElement.classList.remove("light");
    }
    try {
      localStorage.setItem("theme", next);
    } catch {
      // ignore
    }
  };

  // Step 1: Launch Live Demo directly
  const handleStartDemo = async () => {
    setError(null);
    setIsSubmitting(true);
    const ok = await loginDemo("individual");
    if (ok) {
      router.push("/dashboard");
    } else {
      setIsSubmitting(false);
      setError("Live Demo is disabled in this private deployment.");
    }
  };

  // Step 2: Pick Individual or Multiple Users -> go to Username & Password
  const handleSelectMode = (mode: "individual" | "group_family") => {
    setSelectedType(mode);
    setError(null);
    setStep("credentials");
  };

  // Step 3: Submit Username & Password to Server API
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutSeconds > 0) return;
    setError(null);

    const validation = validateGmail(username);
    if (!validation.isValid) {
      setError(validation.error || "Please enter a valid username.");
      return;
    }

    if (!password || password.length < 1) {
      setError("Please enter your password.");
      return;
    }

    setIsSubmitting(true);
    const result = await login(username, password, selectedType);
    if (result.ok) {
      router.push("/dashboard");
    } else {
      setIsSubmitting(false);
      if (result.retryAfterSeconds && result.retryAfterSeconds > 0) {
        setLockoutSeconds(result.retryAfterSeconds);
      }
      setError(result.error || "Authentication failed. Check your credentials.");
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-background relative overflow-hidden font-sans">
      {/* Minimal Low-Memory Finance Live Background */}
      <FinanceLiveBackground />

      {/* Subtle Top-Right Theme Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
        title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
        className="fixed top-5 right-5 z-20 inline-flex items-center justify-center h-9 w-9 rounded-full transition-all cursor-pointer hover:scale-105 bg-card/80 backdrop-blur-md border border-border shadow-sm text-foreground"
      >
        {theme === "dark" ? (
          <Moon className="h-4 w-4 text-white" />
        ) : (
          <Sun className="h-4 w-4 text-amber-500" />
        )}
      </button>

      {/* Scaled-Down Centered Login Card */}
      <div className="max-w-[380px] w-full rounded-3xl border border-border/80 bg-card/90 backdrop-blur-xl p-6 shadow-2xl relative z-10 transition-all duration-300">
        {/* Compact Brand Header */}
        <div className="flex flex-col items-center text-center mb-5">
          <div className="flex items-center justify-center h-10 w-10 rounded-xl bg-[#00c957] shadow-lg shadow-[#00c957]/25 mb-2.5">
            <TrendingUp className="w-5 h-5 text-black stroke-[2.5]" />
          </div>
          <h1 className="text-lg font-bold tracking-tight text-foreground">
            Finance Manager
          </h1>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Personal Wealth &amp; Ledger Hub
          </p>
        </div>

        {/* STEP 1: ENTRY — TWO OPTIONS (Login, Live Demo) */}
        {step === "entry" && (
          <div className="space-y-2.5 animate-in fade-in-0 duration-200">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep("mode");
              }}
              className="w-full p-3.5 rounded-2xl border border-[#00c957]/40 bg-[#00c957]/10 hover:bg-[#00c957]/15 hover:border-[#00c957] transition-all flex items-center justify-between group cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-[#00c957] text-black shrink-0">
                  <LogIn className="w-4 h-4 stroke-[2.25]" />
                </div>
                <div>
                  <div className="text-xs font-bold text-foreground">Login</div>
                  <div className="text-[10px] text-muted-foreground">
                    Access your private workspace
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#00c957] group-hover:translate-x-0.5 transition-transform" />
            </button>

            {isDemoEnabled && (
              <button
                type="button"
                onClick={handleStartDemo}
                disabled={isSubmitting}
                className="w-full p-3.5 rounded-2xl border border-border bg-muted/30 hover:bg-muted/60 hover:border-cyan-500/50 transition-all flex items-center justify-between group cursor-pointer text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-foreground">
                      {isSubmitting ? "Launching..." : "Live Demo"}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      Explore interactive sandbox data
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-all" />
              </button>
            )}

            {error && (
              <p className="text-[11px] text-rose-400 flex items-center gap-1.5 font-medium pt-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </p>
            )}
          </div>
        )}

        {/* STEP 2: ACCOUNT MODE — TWO OPTIONS (Individual, Multiple Users) */}
        {step === "mode" && (
          <div className="space-y-3 animate-in fade-in-0 duration-200">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep("entry")}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <span className="text-[11px] font-semibold text-muted-foreground">
                Select Mode
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleSelectMode("individual")}
                className="p-3.5 rounded-2xl border border-border bg-muted/30 hover:bg-[#00c957]/10 hover:border-[#00c957] transition-all flex flex-col items-start text-left cursor-pointer group"
              >
                <div className="p-2 rounded-xl bg-[#00c957]/15 text-[#00c957] border border-[#00c957]/25 mb-2.5">
                  <User className="w-4 h-4" />
                </div>
                <div className="text-xs font-bold text-foreground group-hover:text-[#00c957] transition-colors">
                  Individual
                </div>
                <div className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
                  Personal solo portfolio
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectMode("group_family")}
                className="p-3.5 rounded-2xl border border-border bg-muted/30 hover:bg-purple-500/10 hover:border-purple-500 transition-all flex flex-col items-start text-left cursor-pointer group"
              >
                <div className="p-2 rounded-xl bg-purple-500/15 text-purple-400 border border-purple-500/25 mb-2.5">
                  <Users className="w-4 h-4" />
                </div>
                <div className="text-xs font-bold text-foreground group-hover:text-purple-400 transition-colors">
                  Multiple Users
                </div>
                <div className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
                  Group · Family ledger
                </div>
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: CREDENTIALS — USERNAME & PASSWORD (NO SIGN UP) */}
        {step === "credentials" && (
          <form onSubmit={handleSignIn} className="space-y-3.5 animate-in fade-in-0 duration-200">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep("mode");
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>

              <span
                className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  selectedType === "group_family"
                    ? "bg-purple-500/15 text-purple-400 border border-purple-500/25"
                    : "bg-[#00c957]/15 text-[#00c957] border border-[#00c957]/25"
                }`}
              >
                {selectedType === "group_family" ? (
                  <>
                    <Users className="w-3 h-3" />
                    Multiple Users
                  </>
                ) : (
                  <>
                    <User className="w-3 h-3" />
                    Individual
                  </>
                )}
              </span>
            </div>

            {/* Username Field */}
            <div>
              <label
                htmlFor="login-username"
                className="block text-[11px] font-semibold text-foreground mb-1"
              >
                Username
              </label>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-username"
                  type="text"
                  required
                  autoFocus
                  autoComplete="username"
                  placeholder="Enter username or @gmail.com"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full bg-muted/40 border border-border focus:border-[#00c957] rounded-xl pl-9 pr-3.5 py-2 text-xs text-foreground placeholder-muted-foreground outline-none transition-all"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label
                htmlFor="login-password"
                className="block text-[11px] font-semibold text-foreground mb-1"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full bg-muted/40 border border-border focus:border-[#00c957] rounded-xl pl-9 pr-9 py-2 text-xs text-foreground placeholder-muted-foreground outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {lockoutSeconds > 0 ? (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-500 dark:text-rose-400 flex items-center justify-between gap-2 font-medium">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Access locked (TTL active)</span>
                </div>
                <span className="font-mono font-bold shrink-0">
                  {formatCountdown(lockoutSeconds)}
                </span>
              </div>
            ) : error ? (
              <p className="text-[11px] text-rose-500 dark:text-rose-400 flex items-center gap-1.5 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </p>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting || lockoutSeconds > 0}
              className="w-full flex items-center justify-center gap-2 bg-[#00c957] hover:bg-[#00b04c] disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold text-xs py-2.5 rounded-full transition-all shadow-lg shadow-[#00c957]/20 cursor-pointer mt-1"
            >
              <span>
                {lockoutSeconds > 0
                  ? `Locked (${formatCountdown(lockoutSeconds)})`
                  : isSubmitting
                  ? "Signing In..."
                  : "Sign In"}
              </span>
              {lockoutSeconds <= 0 && <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />}
            </button>
          </form>
        )}

        {/* Private Access Footer (Strictly No Sign-Up Option) */}
        <div className="mt-5 pt-3.5 border-t border-border/60 flex items-center justify-center gap-1.5 text-[10px] text-muted-foreground">
          <ShieldCheck className="w-3.5 h-3.5 text-[#00c957]" />
          <span>Private Personal Workspace · Owner Access Only</span>
        </div>
      </div>
    </div>
  );
}
