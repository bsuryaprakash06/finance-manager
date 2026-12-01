"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type AccountType = "group_family" | "individual" | "demo";
export type DemoMode = "group_family" | "individual";

export interface UserProfile {
  email: string;
  displayName: string;
  accountType: AccountType;
  demoSubMode?: DemoMode;
  avatarUrl?: string;
  isLoggedIn: boolean;
}

interface AuthContextType {
  user: UserProfile | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  accountType: AccountType;
  demoSubMode: DemoMode;
  validateGmail: (email: string) => { isValid: boolean; error?: string };
  login: (
    username: string,
    password: string,
    accountType: "individual" | "group_family"
  ) => Promise<{ ok: boolean; error?: string; retryAfterSeconds?: number; attemptsRemaining?: number }>;
  loginDemo: (subMode?: DemoMode) => Promise<boolean>;
  switchDemoSubMode: (subMode: DemoMode) => Promise<void>;
  switchAccountType: (newType: AccountType) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function validateGmailAddress(email: string): { isValid: boolean; error?: string } {
  if (!email || !email.trim()) {
    return { isValid: false, error: "Please enter your username or Gmail ID." };
  }

  const trimmed = email.trim();

  if (trimmed.includes("@")) {
    const lower = trimmed.toLowerCase();
    const generalEmailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!generalEmailRegex.test(lower)) {
      return { isValid: false, error: "Please enter a valid @gmail.com address or plain username." };
    }
    if (!lower.endsWith("@gmail.com")) {
      const domain = lower.split("@")[1] || "other";
      return {
        isValid: false,
        error: `Domain "@${domain}" is not permitted. Use your username or @gmail.com.`,
      };
    }
    const username = lower.split("@")[0];
    if (username.length < 2) {
      return { isValid: false, error: "Username must be at least 2 characters." };
    }
    return { isValid: true };
  }

  if (trimmed.length < 2) {
    return { isValid: false, error: "Username must be at least 2 characters." };
  }

  return { isValid: true };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [accountType, setAccountType] = useState<AccountType>("individual");
  const [demoSubMode, setDemoSubMode] = useState<DemoMode>("individual");
  const [isLoading, setIsLoading] = useState(true);

  // Sync verified session from server HttpOnly cookie on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        if (res.ok && active) {
          const data = await res.json();
          if (data?.authenticated && data.user) {
            setUser(data.user);
            setAccountType(data.user.accountType);
            if (data.user.demoSubMode) {
              setDemoSubMode(data.user.demoSubMode);
            }
          }
        }
      } catch (e) {
        console.error("Failed to fetch session", e);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = async (
    username: string,
    password: string,
    type: "individual" | "group_family"
  ): Promise<{ ok: boolean; error?: string; retryAfterSeconds?: number; attemptsRemaining?: number }> => {
    const validation = validateGmailAddress(username);
    if (!validation.isValid) {
      return { ok: false, error: validation.error };
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, accountType: type }),
      });

      const data = await res.json();
      if (!res.ok || !data?.authenticated) {
        return {
          ok: false,
          error: data?.error || "Authentication failed.",
          retryAfterSeconds: typeof data?.retryAfterSeconds === "number" ? data.retryAfterSeconds : undefined,
          attemptsRemaining: typeof data?.attemptsRemaining === "number" ? data.attemptsRemaining : undefined,
        };
      }

      setUser(data.user);
      setAccountType(data.user.accountType);
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error while signing in." };
    }
  };

  const loginDemo = async (subMode: DemoMode = "individual"): Promise<boolean> => {
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoSubMode: subMode }),
      });
      if (!res.ok) return false;
      const data = await res.json();
      if (data?.authenticated && data.user) {
        setUser(data.user);
        setAccountType("demo");
        setDemoSubMode(subMode);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const switchDemoSubMode = async (subMode: DemoMode) => {
    setDemoSubMode(subMode);
    try {
      const res = await fetch("/api/auth/session", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountType: "demo", demoSubMode: subMode }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.user) setUser(data.user);
      }
    } catch (e) {
      console.error("Failed to switch demo mode", e);
    }
  };

  const switchAccountType = async (newType: AccountType) => {
    // If currently in Demo mode, switching perspectives only updates demoSubMode (never elevates privileges)
    if (accountType === "demo") {
      if (newType === "group_family" || newType === "individual") {
        await switchDemoSubMode(newType);
      }
      return;
    }

    setAccountType(newType);
    try {
      const res = await fetch("/api/auth/session", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountType: newType, demoSubMode }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.user) {
          setUser(data.user);
          setAccountType(data.user.accountType);
        }
      }
    } catch (e) {
      console.error("Failed to switch account type", e);
    }
  };

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    setUser(null);
    setAccountType("individual");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoggedIn: !!user?.isLoggedIn,
        isLoading,
        accountType,
        demoSubMode,
        validateGmail: validateGmailAddress,
        login,
        loginDemo,
        switchDemoSubMode,
        switchAccountType,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
