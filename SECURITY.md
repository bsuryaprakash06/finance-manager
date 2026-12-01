# Security Policy

## Environment & Secret Hygiene

- Store all secrets (`AUTH_SESSION_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `OWNER_PASSWORD_HASH`, etc.) exclusively in `.env.local` or your deployment provider's secret manager.
- Never prefix server secrets with `NEXT_PUBLIC_`.
- `.env*.local` files are ignored by `.gitignore` and must never be committed.

## Session & Authentication Controls

- Session tokens are HMAC-SHA256 signed and stored in `HttpOnly`, `SameSite=Lax` cookies.
- Passwords use salted `scrypt` hashes (`scripts/generate-secrets.js`).
- Login attempts are rate-limited via `src/lib/redis/rateLimit.ts`.

## Reporting a Vulnerability

If you discover a security issue, please report it privately to the repository owner rather than opening a public issue.
