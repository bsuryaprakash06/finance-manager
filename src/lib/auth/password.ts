import crypto from "crypto";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export interface AuthenticatedPrincipal {
  username: string;
  displayName: string;
  allowedModes: ("individual" | "group_family")[];
}

function safeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Verifies a password against either:
 * - Salted scrypt format: "scrypt$<hex_salt>$<hex_key>"
 * - Or plaintext env value (for quick local dev setup)
 */
export function verifySecretPassword(inputPassword: string, storedHash?: string, storedPlain?: string): boolean {
  if (storedHash && storedHash.startsWith("scrypt$")) {
    const parts = storedHash.split("$");
    if (parts.length !== 3) return false;
    const [, salt, keyHex] = parts;
    try {
      const derived = crypto.scryptSync(inputPassword, salt, 64);
      const expected = Buffer.from(keyHex, "hex");
      if (derived.length !== expected.length) return false;
      return crypto.timingSafeEqual(derived, expected);
    } catch {
      return false;
    }
  }

  if (storedPlain && storedPlain.length > 0) {
    return safeStringEqual(inputPassword, storedPlain);
  }

  return false;
}

export function isServerAuthConfigured(): boolean {
  const hasOwner = Boolean(
    process.env.OWNER_USERNAME &&
      (process.env.OWNER_PASSWORD_HASH || process.env.OWNER_PASSWORD)
  );
  const hasSupabase = Boolean(
    process.env.SUPABASE_URL &&
      !process.env.SUPABASE_URL.includes("your-project-id") &&
      process.env.SUPABASE_ANON_KEY &&
      process.env.OWNER_EMAIL
  );
  return hasOwner || hasSupabase;
}

export async function authenticateUserCredentials(
  usernameInput: string,
  passwordInput: string,
  requestedMode: "individual" | "group_family"
): Promise<{ ok: boolean; principal?: AuthenticatedPrincipal; error?: string; statusCode?: number }> {
  const normalizedInput = usernameInput.trim().toLowerCase();

  if (!isServerAuthConfigured()) {
    return {
      ok: false,
      statusCode: 503,
      error:
        "Server credentials are not configured. Set OWNER_USERNAME and OWNER_PASSWORD_HASH (or OWNER_PASSWORD) in .env.local.",
    };
  }

  // 1. Check Primary Owner Env Credentials (allowed in both Individual & Group/Family modes)
  const ownerUser = process.env.OWNER_USERNAME?.trim().toLowerCase();
  const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
  if (ownerUser && (safeStringEqual(normalizedInput, ownerUser) || (ownerEmail && safeStringEqual(normalizedInput, ownerEmail)))) {
    const valid = verifySecretPassword(
      passwordInput,
      process.env.OWNER_PASSWORD_HASH,
      process.env.OWNER_PASSWORD
    );
    if (valid) {
      const cleanName = ownerUser.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
      return {
        ok: true,
        principal: {
          username: ownerEmail || ownerUser,
          displayName: cleanName,
          allowedModes: ["individual", "group_family"],
        },
      };
    }
  }

  // 2. Check Family Members (only permitted in Multiple Users / group_family mode)
  if (requestedMode === "group_family" && process.env.FAMILY_USERS_JSON) {
    try {
      const familyList: Array<{
        username: string;
        passwordHash?: string;
        password?: string;
        displayName?: string;
      }> = JSON.parse(process.env.FAMILY_USERS_JSON);

      if (Array.isArray(familyList)) {
        for (const member of familyList) {
          if (member.username && safeStringEqual(normalizedInput, member.username.trim().toLowerCase())) {
            const valid = verifySecretPassword(passwordInput, member.passwordHash, member.password);
            if (valid) {
              return {
                ok: true,
                principal: {
                  username: member.username.trim().toLowerCase(),
                  displayName: member.displayName || member.username,
                  allowedModes: ["group_family"],
                },
              };
            }
          }
        }
      }
    } catch (e) {
      console.error("Invalid FAMILY_USERS_JSON format:", e);
    }
  }

  // 3. Optional Server-Only Supabase Auth Check (Strictly Allowlisted to OWNER_EMAIL)
  if (normalizedInput.includes("@") && ownerEmail && safeStringEqual(normalizedInput, ownerEmail)) {
    const supabase = createServerSupabaseClient(true);
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedInput,
        password: passwordInput,
      });

      if (!error && data.user?.email && safeStringEqual(data.user.email.toLowerCase(), ownerEmail)) {
        const displayName =
          data.user.user_metadata?.full_name ||
          normalizedInput.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

        return {
          ok: true,
          principal: {
            username: normalizedInput,
            displayName,
            allowedModes: ["individual", "group_family"],
          },
        };
      }
    }
  }

  return {
    ok: false,
    statusCode: 401,
    error: "Invalid username or password.",
  };
}
