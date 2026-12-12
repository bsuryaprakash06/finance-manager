"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP" | "JPY" | "AED" | "CAD" | "AUD";

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  name: string;
  locale: string;
  rateFromINR: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: { code: "INR", symbol: "₹", name: "Indian Rupee", locale: "en-US", rateFromINR: 1 },
  USD: { code: "USD", symbol: "$", name: "US Dollar", locale: "en-US", rateFromINR: 0.012 },
  EUR: { code: "EUR", symbol: "€", name: "Euro", locale: "en-US", rateFromINR: 0.011 },
  GBP: { code: "GBP", symbol: "£", name: "British Pound", locale: "en-US", rateFromINR: 0.0095 },
  JPY: { code: "JPY", symbol: "¥", name: "Japanese Yen", locale: "en-US", rateFromINR: 1.82 },
  AED: { code: "AED", symbol: "د.إ", name: "UAE Dirham", locale: "en-US", rateFromINR: 0.044 },
  CAD: { code: "CAD", symbol: "CA$", name: "Canadian Dollar", locale: "en-US", rateFromINR: 0.0165 },
  AUD: { code: "AUD", symbol: "AU$", name: "Australian Dollar", locale: "en-US", rateFromINR: 0.0185 },
};

interface CurrencyContextType {
  currency: CurrencyCode;
  currencySymbol: string;
  currencyConfig: CurrencyConfig;
  convertEnabled: boolean;
  setConvertEnabled: (enabled: boolean) => void;
  convertAmount: (amount: number) => number;
  setCurrency: (code: CurrencyCode) => void;
  formatCurrency: (amount: number, minDecimals?: number, maxDecimals?: number) => string;
}

const CurrencyContext = createContext<CurrencyContextType>({
  currency: "INR",
  currencySymbol: "₹",
  currencyConfig: CURRENCIES.INR,
  convertEnabled: false,
  setConvertEnabled: () => {},
  convertAmount: (amount) => amount,
  setCurrency: () => {},
  formatCurrency: (amount) => `₹${amount.toFixed(2)}`,
});

const STORAGE_KEY = "preferred_currency";
const FX_STORAGE_KEY = "preferred_currency_fx";
const EVENT_NAME = "finance_currency_change";

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>("INR");
  const [convertEnabled, setConvertEnabledState] = useState<boolean>(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as CurrencyCode;
      if (saved && CURRENCIES[saved]) {
        setCurrencyState(saved);
      }
      const savedFx = localStorage.getItem(FX_STORAGE_KEY);
      if (savedFx === "true") {
        setConvertEnabledState(true);
      }
    } catch {
      // ignore
    }

    const handleCurrencyEvent = (e: Event) => {
      const customEvent = e as CustomEvent<CurrencyCode>;
      if (customEvent.detail && CURRENCIES[customEvent.detail]) {
        setCurrencyState(customEvent.detail);
      }
    };

    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue && CURRENCIES[e.newValue as CurrencyCode]) {
        setCurrencyState(e.newValue as CurrencyCode);
      }
      if (e.key === FX_STORAGE_KEY) {
        setConvertEnabledState(e.newValue === "true");
      }
    };

    window.addEventListener(EVENT_NAME, handleCurrencyEvent);
    window.addEventListener("storage", handleStorageEvent);

    return () => {
      window.removeEventListener(EVENT_NAME, handleCurrencyEvent);
      window.removeEventListener("storage", handleStorageEvent);
    };
  }, []);

  const setCurrency = (code: CurrencyCode) => {
    if (!CURRENCIES[code]) return;
    setCurrencyState(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
      window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: code }));
    } catch {
      // ignore
    }
  };

  const setConvertEnabled = (enabled: boolean) => {
    setConvertEnabledState(enabled);
    try {
      localStorage.setItem(FX_STORAGE_KEY, enabled ? "true" : "false");
    } catch {
      // ignore
    }
  };

  const currencyConfig = CURRENCIES[currency] || CURRENCIES.INR;
  const currencySymbol = currencyConfig.symbol;

  const convertAmount = (amount: number) => {
    if (!convertEnabled) return amount;
    return amount * currencyConfig.rateFromINR;
  };

  const formatCurrency = (amount: number, minDecimals = 2, maxDecimals = 2) => {
    const val = convertAmount(amount);
    try {
      const formatted = val.toLocaleString(currencyConfig.locale, {
        minimumFractionDigits: minDecimals,
        maximumFractionDigits: maxDecimals,
      });
      return `${currencySymbol}${formatted}`;
    } catch {
      return `${currencySymbol}${val.toFixed(minDecimals)}`;
    }
  };

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        currencySymbol,
        currencyConfig,
        convertEnabled,
        setConvertEnabled,
        convertAmount,
        setCurrency,
        formatCurrency,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
