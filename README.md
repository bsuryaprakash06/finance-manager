# Finance Manager

A personal and family wealth management dashboard built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase**, and an optional **Python FastAPI** analytics microservice.

## Features

- **Multi-Mode Workspace:** Individual solo portfolio, Group & Family ledger, and an interactive Live Demo sandbox.
- **Wallets & Cards:** Multi-currency balances, deposits, withdrawals, inter-wallet transfers, and card freeze controls.
- **Bills & Commitments:** Periodic (monthly/yearly) and one-time bill tracking with overdue/due-soon status detection and custom categories.
- **Loans & Lending:** Track institutional loans, private borrowing, and capital lending with payoff progress.
- **Budgets & Goals:** Category spending caps and milestone savings targets.
- **Analytics & Forecasting:** Cash flow insights, expense breakdowns, and ML-assisted forecasting via `ml_service`.

## Tech Stack

- **Frontend:** Next.js 14, React 18, TypeScript, Tailwind CSS, Lucide Icons
- **Auth & Security:** HMAC-signed `HttpOnly` session cookies, `scrypt` password hashing, rate-limited login
- **Database & Cache:** Supabase (PostgreSQL) with in-memory / Redis caching fallback
- **ML Microservice:** Python FastAPI (`ml_service/`)

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.local.example` to `.env.local` and fill in your credentials (never commit `.env.local`).
   ```bash
   cp .env.local.example .env.local
   ```

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

4. **Production build:**
   ```bash
   npm run build
   npm run start
   ```
