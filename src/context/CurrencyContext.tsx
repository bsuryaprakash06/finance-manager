"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP" | "JPY" | "AED" | "CAD" | "AUD";

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  name: string;
  locale: string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: { code: "INR", symbol: "₹", name: "Indian Rupee", locale: "en-US" },
  USD: { code: "USD", symbol: "$", name: "US Dollar", locale: "en-US" },
  EUR: { code: "EUR", symbol: "€", name: "Euro", locale: "en-US" },
  GBP: { code: "GBP", symbol: "£", name: "British Pound", locale: "en-US" },
  JPY: { code: "JPY", symbol: "¥", name: "Japanese Yen", locale: "en-US" },
  AED: { code: "AED", symbol: "د.إ", name: "UAE Dirham", locale: "en-US" },
  CAD: { code: "CAD", symbol: "CA$", name: "Canadian Dollar", locale: "en-US" },
  AUD: { code: "AUD", symbol: "AU$", name: "Australian Dollar", locale: "en-US" },
};

interface CurrencyContextType {
  currency: CurrencyCode;
  currencySymbol: string;
  currencyConfig: CurrencyConfig;
  setCurrency: (code: CurrencyCode) => void;
  formatCurrency: (amount: number, minDecimals?: number, maxDecimals?: number) => string;
}

const CurrencyContext = createContext<CurrencyContextType>({
  currency: "INR",
  currencySymbol: "₹",
  currencyConfig: CURRENCIES.INR,
  setCurrency: () => {},
  formatCurrency: (amount) => `₹${amount.toFixed(2)}`,
});

const STORAGE_KEY = "preferred_currency";
const EVENT_NAME = "finance_currency_change";

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>("INR");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as CurrencyCode;
      if (saved && CURRENCIES[saved]) {
        setCurrencyState(saved);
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

  const currencyConfig = CURRENCIES[currency] || CURRENCIES.INR;
  const currencySymbol = currencyConfig.symbol;

  const formatCurrency = (amount: number, minDecimals = 2, maxDecimals = 2) => {
    try {
      const formatted = amount.toLocaleString(currencyConfig.locale, {
        minimumFractionDigits: minDecimals,
        maximumFractionDigits: maxDecimals,
      });
      return `${currencySymbol}${formatted}`;
    } catch {
      return `${currencySymbol}${amount.toFixed(minDecimals)}`;
    }
  };

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        currencySymbol,
        currencyConfig,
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
