export const SESSION_COOKIE_NAME = "finance_session";

export type SessionAccountType = "individual" | "group_family" | "demo";
export type SessionDemoMode = "individual" | "group_family";

export interface SessionPayload {
  username: string;
  displayName: string;
  accountType: SessionAccountType;
  demoSubMode?: SessionDemoMode;
  allowedModes?: ("individual" | "group_family")[];
  exp: number; // Unix timestamp in seconds
}

function getSecretSource(isDemoOnly: boolean): string | null {
  const configured =
    process.env.AUTH_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.OWNER_PASSWORD_HASH ||
    process.env.OWNER_PASSWORD;

  if (configured && configured.length >= 8 && !configured.includes("replace-with")) {
    return configured;
  }

  // Never allow real owner sessions without a configured server secret
  if (!isDemoOnly) {
    return null;
  }

  // Restricted fallback solely for sandbox demo tokens when no env secret is set yet
  return "finance-manager-sandbox-demo-ephemeral-key";
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getHmacKey(secret: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(secret));
  return crypto.subtle.importKey(
    "raw",
    digest,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signSessionToken(
  payload: Omit<SessionPayload, "exp">,
  ttlSeconds: number = 60 * 60 * 24 * 7
): Promise<string | null> {
  const isDemo = payload.accountType === "demo";
  const secret = getSecretSource(isDemo);
  if (!secret) return null;

  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };

  const encoder = new TextEncoder();
  const dataB64 = base64UrlEncode(encoder.encode(JSON.stringify(fullPayload)));
  const key = await getHmacKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(dataB64));
  const sigB64 = base64UrlEncode(new Uint8Array(sig));

  return `${dataB64}.${sigB64}`;
}

export async function verifySessionToken(token?: string | null): Promise<SessionPayload | null> {
  if (!token || !token.includes(".")) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [dataB64, sigB64] = parts;
  if (!dataB64 || !sigB64) return null;

  try {
    const decoder = new TextDecoder();
    const rawJson = decoder.decode(base64UrlDecode(dataB64));
    const parsed: SessionPayload = JSON.parse(rawJson);

    if (!parsed || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    const isDemo = parsed.accountType === "demo";
    const secret = getSecretSource(isDemo);
    if (!secret) return null;

    const encoder = new TextEncoder();
    const key = await getHmacKey(secret);
    const sigBytes = base64UrlDecode(sigB64);
    // Ensure a strict ArrayBuffer slice for Edge/TypeScript Web Crypto compatibility
    const sigBuffer = sigBytes.buffer.slice(sigBytes.byteOffset, sigBytes.byteOffset + sigBytes.byteLength) as ArrayBuffer;
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBuffer,
      encoder.encode(dataB64)
    );

    if (!valid) return null;
    return parsed;
  } catch {
    return null;
  }
}
