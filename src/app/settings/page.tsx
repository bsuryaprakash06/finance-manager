"use client";

import React, { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import { useCurrency, CurrencyCode } from "@/context/CurrencyContext";
import {
  Settings,
  Shield,
  Bell,
  Palette,
  Globe,
  Lock,
  Smartphone,
  Save,
  Check,
  Moon,
} from "lucide-react";

const SETTINGS_STORAGE_KEY = "finance_settings_v1";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<"general" | "security" | "notifications" | "appearance">("general");
  const [saved, setSaved] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState(false);

  // Global Currency State
  const { currency, setCurrency, currencySymbol, convertEnabled, setConvertEnabled, formatCurrency } =
    useCurrency();

  // Form states (persisted in localStorage)
  const [language, setLanguage] = useState("English (US)");
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(true);
  const [twoFactor, setTwoFactor] = useState(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.language === "string") setLanguage(parsed.language);
        if (typeof parsed.emailAlerts === "boolean") setEmailAlerts(parsed.emailAlerts);
        if (typeof parsed.smsAlerts === "boolean") setSmsAlerts(parsed.smsAlerts);
        if (typeof parsed.twoFactor === "boolean") setTwoFactor(parsed.twoFactor);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleSave = () => {
    setCurrency(currency);
    try {
      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({ language, emailAlerts, smsAlerts, twoFactor })
      );
    } catch {
      // ignore
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans antialiased">
      <Sidebar />
      <div className="flex-1 pb-16 md:pl-[100px] flex flex-col min-w-0">
        <Header />
        <main className="flex-1 p-4 md:p-8 max-w-[1600px] mx-auto w-full space-y-6 animate-in fade-in-50 duration-500">
          {/* Page Title */}
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">System Settings</h1>
            <p className="text-xs text-muted-foreground mt-1">
              Home <span className="text-muted-foreground/40">&gt;</span> Settings
            </p>
          </div>

          {/* Settings Tabs Navigation */}
          <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3 overflow-x-auto">
            {[
              { id: "general", label: "General", icon: Globe },
              { id: "security", label: "Security & Login", icon: Shield },
              { id: "notifications", label: "Notifications", icon: Bell },
              { id: "appearance", label: "Appearance", icon: Palette },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-[#00c957] text-black shadow-lg shadow-[#00c957]/20"
                      : "text-muted-foreground hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content Panes */}
          <div className="bg-black border border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-sm">
            {activeTab === "general" && (
              <div className="space-y-6 max-w-2xl">
                <div>
                  <h3 className="text-base font-semibold text-white mb-1">General Preferences</h3>
                  <p className="text-xs text-muted-foreground">
                    Customize your default currency, language, and regional financial settings.
                  </p>
                </div>

                <div className="space-y-4 pt-2">
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                      Base Display Currency
                    </label>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                      className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-white outline-none"
                    >
                      <option value="INR">INR (₹) - Indian Rupee</option>
                      <option value="USD">USD ($) - US Dollar</option>
                      <option value="EUR">EUR (€) - Euro</option>
                      <option value="GBP">GBP (£) - British Pound</option>
                      <option value="JPY">JPY (¥) - Japanese Yen</option>
                      <option value="AED">AED (د.إ) - UAE Dirham</option>
                      <option value="CAD">CAD ($) - Canadian Dollar</option>
                      <option value="AUD">AUD ($) - Australian Dollar</option>
                    </select>

                    {/* Active Currency Preview Badge */}
                    <div className="mt-2.5 p-3 rounded-2xl bg-[#0a180e]/60 border border-white/[0.05] flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-[#00c957]/15 text-[#00c957] font-bold flex items-center justify-center text-sm">
                          {currencySymbol}
                        </div>
                        <div>
                          <span className="font-semibold text-white">
                            {currency === "INR"
                              ? "Indian Rupee (INR - ₹)"
                              : currency === "USD"
                              ? "US Dollar (USD - $)"
                              : currency === "EUR"
                              ? "Euro (EUR - €)"
                              : currency === "GBP"
                              ? "British Pound (GBP - £)"
                              : currency === "JPY"
                              ? "Japanese Yen (JPY - ¥)"
                              : `${currency}`}
                          </span>
                          <p className="text-[11px] text-muted-foreground">
                            Preview (10,000 base): {formatCurrency(10000)}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[#00c957] bg-[#00c957]/10 px-2.5 py-1 rounded-full border border-[#00c957]/20">
                        Active Currency
                      </span>
                    </div>

                    {/* FX Conversion Toggle */}
                    <div className="mt-3 p-3.5 rounded-2xl bg-[#0a180e] border border-white/[0.06] flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold text-white">Convert Amounts with FX Rates</div>
                        <div className="text-[11px] text-muted-foreground">
                          When enabled, converts base INR amounts into {currency} using reference rates
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setConvertEnabled(!convertEnabled)}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                          convertEnabled ? "bg-[#00c957]" : "bg-neutral-800"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-black transition-transform ${
                            convertEnabled ? "translate-x-6" : "translate-x-1"
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                      Interface Language
                    </label>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-white outline-none"
                    >
                      <option>English (US)</option>
                      <option>English (UK)</option>
                      <option>German (Deutsch)</option>
                      <option>Spanish (Español)</option>
                      <option>French (Français)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                      Financial Year Start
                    </label>
                    <input
                      type="text"
                      defaultValue="January 1st (Calendar Year)"
                      disabled
                      className="w-full bg-[#0a180e]/60 border border-white/[0.05] rounded-2xl px-4 py-2.5 text-xs text-muted-foreground cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === "security" && (
              <div className="space-y-6 max-w-2xl">
                <div>
                  <h3 className="text-base font-semibold text-white mb-1">Security &amp; Authentication</h3>
                  <p className="text-xs text-muted-foreground">
                    Control your sign-in methods, session tokens, and multi-factor authentication.
                  </p>
                </div>

                <div className="space-y-4 pt-2">
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-[#0a180e] border border-white/[0.05]">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-[#00c957]/15 text-[#00c957]">
                        <Smartphone className="w-5 h-5 stroke-[2]" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-white">Two-Factor Authentication (2FA)</div>
                        <div className="text-[11px] text-muted-foreground">Require authenticator code on login</div>
                      </div>
                    </div>
                    <button
                      onClick={() => setTwoFactor(!twoFactor)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        twoFactor ? "bg-[#00c957]" : "bg-neutral-800"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-black transition-transform ${
                          twoFactor ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex flex-col gap-3 p-4 rounded-2xl bg-[#0a180e] border border-white/[0.05]">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-[#06b6d4]/15 text-[#22d3ee]">
                          <Lock className="w-5 h-5 stroke-[2]" />
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-white">Change Account Password</div>
                          <div className="text-[11px] text-muted-foreground">Managed via server scrypt credentials</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPasswordNotice((prev) => !prev)}
                        className="px-3.5 py-1.5 rounded-full border border-white/10 hover:border-white/30 text-xs font-semibold text-white transition-colors cursor-pointer"
                      >
                        Update
                      </button>
                    </div>
                    {passwordNotice && (
                      <div className="text-[11px] text-[#00c957] bg-[#00c957]/10 border border-[#00c957]/20 rounded-xl p-3">
                        Run <code className="font-mono">npm run generate:secrets</code> locally and update{" "}
                        <code className="font-mono">OWNER_PASSWORD_HASH</code> in <code className="font-mono">.env.local</code>{" "}
                        (or your Vercel Environment Variables).
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "notifications" && (
              <div className="space-y-6 max-w-2xl">
                <div>
                  <h3 className="text-base font-semibold text-white mb-1">Notification Preferences</h3>
                  <p className="text-xs text-muted-foreground">
                    Select how you want to be notified of account events and large transfers.
                  </p>
                </div>

                <div className="space-y-4 pt-2">
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-[#0a180e] border border-white/[0.05]">
                    <div>
                      <div className="text-xs font-semibold text-white">Email Digest &amp; Summaries</div>
                      <div className="text-[11px] text-muted-foreground">Weekly report every Monday morning</div>
                    </div>
                    <button
                      onClick={() => setEmailAlerts(!emailAlerts)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        emailAlerts ? "bg-[#00c957]" : "bg-neutral-800"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-black transition-transform ${
                          emailAlerts ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-2xl bg-[#0a180e] border border-white/[0.05]">
                    <div>
                      <div className="text-xs font-semibold text-white">SMS Large Transaction Alerts</div>
                      <div className="text-[11px] text-muted-foreground">Instant SMS for any withdrawal exceeding {currencySymbol}500</div>
                    </div>
                    <button
                      onClick={() => setSmsAlerts(!smsAlerts)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        smsAlerts ? "bg-[#00c957]" : "bg-neutral-800"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-black transition-transform ${
                          smsAlerts ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "appearance" && (
              <div className="space-y-6 max-w-2xl">
                <div>
                  <h3 className="text-base font-semibold text-white mb-1">Theme &amp; Display Styling</h3>
                  <p className="text-xs text-muted-foreground">
                    Configured with high-contrast pitch-black cards and emerald highlights.
                  </p>
                </div>

                <div className="space-y-4 pt-2">
                  <div className="p-4 rounded-2xl bg-[#0a180e] border border-[#00c957]/30 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-[#00c957]/15 text-[#00c957]">
                        <Moon className="w-5 h-5 stroke-[2]" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-white">Dark Theme (Default)</div>
                        <div className="text-[11px] text-muted-foreground">#06130b Canvas with #000000 Pitch-Black Cards</div>
                      </div>
                    </div>
                    <span className="text-xs text-[#00c957] font-semibold bg-[#00c957]/10 px-3 py-1 rounded-full border border-[#00c957]/20">
                      Active
                    </span>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <div className="w-6 h-6 rounded-full bg-[#00c957] ring-2 ring-white/20" />
                    <span className="text-xs text-white font-medium">Primary Accent: Emerald (#00c957)</span>
                  </div>
                </div>
              </div>
            )}

            {/* Save Button */}
            <div className="pt-6 mt-6 border-t border-white/[0.08] flex items-center justify-end">
              <button
                onClick={handleSave}
                className="flex items-center gap-2 bg-[#00c957] hover:bg-[#00b04c] text-black font-semibold text-xs px-6 py-2.5 rounded-full transition-colors shadow-lg shadow-[#00c957]/20"
              >
                {saved ? <Check className="w-4 h-4 stroke-[2.5]" /> : <Save className="w-4 h-4 stroke-[2.5]" />}
                <span>{saved ? "Settings Updated!" : "Save Preferences"}</span>
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
