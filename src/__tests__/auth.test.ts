import { describe, it, expect, beforeEach, afterEach } from "vitest";
import crypto from "crypto";
import { verifySecretPassword } from "@/lib/auth/password";
import { signSessionToken, verifySessionToken } from "@/lib/auth/session";

describe("Authentication & Session Security", () => {
  const originalSecret = process.env.AUTH_SESSION_SECRET;

  beforeEach(() => {
    process.env.AUTH_SESSION_SECRET = "vitest-super-secret-session-key-32chars";
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.AUTH_SESSION_SECRET;
    } else {
      process.env.AUTH_SESSION_SECRET = originalSecret;
    }
  });

  it("verifies salted scrypt password hashes and rejects wrong passwords", () => {
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync("CorrectHorseBatteryStaple!", salt, 64).toString("hex");
    const storedHash = `scrypt$${salt}$${derived}`;

    expect(verifySecretPassword("CorrectHorseBatteryStaple!", storedHash)).toBe(true);
    expect(verifySecretPassword("WrongPassword", storedHash)).toBe(false);
    expect(verifySecretPassword("CorrectHorseBatteryStaple!", "scrypt$malformed")).toBe(false);
  });

  it("signs and verifies HMAC session tokens with allowedModes", async () => {
    const token = await signSessionToken({
      username: "owner@gmail.com",
      displayName: "Owner",
      accountType: "group_family",
      allowedModes: ["group_family"],
    });

    expect(token).toBeTruthy();
    const verified = await verifySessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.username).toBe("owner@gmail.com");
    expect(verified?.accountType).toBe("group_family");
    expect(verified?.allowedModes).toEqual(["group_family"]);
  });

  it("rejects tampered or expired session tokens", async () => {
    const token = await signSessionToken(
      {
        username: "owner@gmail.com",
        displayName: "Owner",
        accountType: "individual",
      },
      60
    );
    expect(token).toBeTruthy();

    const [payload, sig] = token!.split(".");
    const tampered = `${payload}.${sig.slice(0, -2)}AA`;
    expect(await verifySessionToken(tampered)).toBeNull();

    const expiredToken = await signSessionToken(
      {
        username: "owner@gmail.com",
        displayName: "Owner",
        accountType: "individual",
      },
      -10
    );
    expect(await verifySessionToken(expiredToken)).toBeNull();
  });
});
