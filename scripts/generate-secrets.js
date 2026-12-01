#!/usr/bin/env node
/**
 * Finance Manager — Secret Generation Helper
 *
 * Usage:
 *   node scripts/generate-secrets.js
 *
 * Generates:
 *   - AUTH_SESSION_SECRET (32-byte base64)
 *   - OWNER_PASSWORD_HASH (scrypt) for a given password
 */

import crypto from "crypto";
import readline from "readline/promises";
import { stdin as input, stdout as output } from "process";

function generateSessionSecret() {
  return crypto.randomBytes(32).toString("base64url");
}

function generatePasswordHash(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const key = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${key}`;
}

function verifyPasswordHash(password, hash) {
  if (!hash.startsWith("scrypt$")) return false;
  const [, salt, keyHex] = hash.split("$");
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(keyHex, "hex");
  return crypto.timingSafeEqual(derived, expected);
}

async function main() {
  const rl = readline.createInterface({ input, output });

  console.log("\n╔══════════════════════════════════════════════════════════════╗");
  console.log("║  Finance Manager — Secret Generation Helper                 ║");
  console.log("╚══════════════════════════════════════════════════════════════╝\n");

  // Generate session secret
  const sessionSecret = generateSessionSecret();
  console.log("📋 AUTH_SESSION_SECRET (copy to .env.local):");
  console.log(`   ${sessionSecret}\n`);

  // Ask for password to hash
  const password = await rl.question("Enter owner password to hash (or press Enter to skip): ");
  rl.close();

  if (password.trim()) {
    const hash = generatePasswordHash(password.trim());
    console.log("\n📋 OWNER_PASSWORD_HASH (copy to .env.local):");
    console.log(`   ${hash}\n`);

    // Verify it works
    const valid = verifyPasswordHash(password.trim(), hash);
    console.log(`✅ Verification: ${valid ? "PASSED" : "FAILED"}`);
  }

  console.log("\n📝 Next steps:");
  console.log("   1. Copy the values above to your .env.local file");
  console.log("   2. Set up Supabase project and add SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY");
  console.log("   3. Set up Upstash Redis and add UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN");
  console.log("   4. Run the database schema from database_architecture.md in Supabase SQL Editor");
  console.log("   5. Restart the dev server: npm run dev\n");
}

main().catch(console.error);