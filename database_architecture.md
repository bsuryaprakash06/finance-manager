# Finance Manager — Database & System Architecture Blueprint

This document specifies the end-to-end Database and Infrastructure Architecture for **Finance Manager**, built around **Supabase (PostgreSQL)**, **Vercel (Next.js)**, **Upstash Redis (Caching)**, and a **Python Analytics Service (FastAPI, Pandas, NumPy, Scikit-Learn)**.

---

## 1. High-Level System Architecture

```mermaid
flowchart TD
    subgraph ClientLayer ["Client & Frontend (Vercel)"]
        UI["Next.js 14 App Router (Tailwind + Recharts)"]
        AuthClient["Supabase Auth (Google OAuth @gmail.com)"]
        NextAPI["Next.js Route Handlers / Server Actions"]
    end

    subgraph CacheLayer ["In-Memory Acceleration"]
        Redis["Upstash Redis Cache
(Dashboard metrics, Rate limits, Aggregates)"]
    end

    subgraph DataLayer ["Primary Database (Supabase)"]
        Postgres[("Supabase PostgreSQL Database")]
        RLS["Row Level Security (RLS Engine)"]
        Realtime["Supabase Realtime (WebSockets)"]
    end

    subgraph MLService ["Python AI & Analytics Engine"]
        FastAPI["FastAPI Microservice"]
        PandasEngine["Pandas & NumPy ETL Pipeline"]
        Sklearn["Scikit-Learn ML Models
(Cashflow Forecast, Anomaly Detection)"]
    end

    UI -->|"User Actions & Charts"| NextAPI
    UI <-->|"OAuth Auth Flow"| AuthClient
    NextAPI <-->|"Cached Queries (TTL 5-15m)"| Redis
    NextAPI <-->|"Data Operations (Prisma / Supabase-js)"| RLS
    RLS <--> Postgres
    Postgres -.->|"Webhooks / DB Triggers"| FastAPI
    NextAPI -->|"Async Predictive Analytics API"| FastAPI
    FastAPI --> PandasEngine
    PandasEngine --> Sklearn
    Sklearn -->|"Forecast Snapshots"| Postgres
    Postgres -.->|"Live Sync"| Realtime
    Realtime -.->|"WebSocket Updates"| UI
```

---

## 2. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    PROFILES ||--o{ WORKSPACE_MEMBERS : "belongs to"
    WORKSPACES ||--o{ WORKSPACE_MEMBERS : "contains"
    WORKSPACES ||--o{ WALLETS : "owns"
    WALLETS ||--o{ TRANSACTIONS : "logs"
    WORKSPACES ||--o{ BUDGETS : "defines"
    WORKSPACES ||--o{ BILLS : "schedules"
    WORKSPACES ||--o{ LOANS : "tracks"
    LOANS ||--o{ LOAN_PAYMENTS : "has"
    WORKSPACES ||--o{ GOALS : "targets"
    WORKSPACES ||--o{ ANALYTICS_SNAPSHOTS : "stores"

    PROFILES {
        uuid id PK
        string email UK
        string display_name
        string avatar_url
        string default_currency
        timestamp created_at
    }

    WORKSPACES {
        uuid id PK
        string name
        enum type "individual | group_family"
        uuid owner_id FK
        timestamp created_at
    }

    WORKSPACE_MEMBERS {
        uuid id PK
        uuid workspace_id FK
        uuid user_id FK
        enum role "owner | admin | member | viewer"
        timestamp joined_at
    }

    WALLETS {
        uuid id PK
        uuid workspace_id FK
        string name
        enum type "bank | card | wallet | cash"
        numeric balance
        string currency
        string color
        string icon_name
        boolean is_default
    }

    TRANSACTIONS {
        uuid id PK
        uuid wallet_id FK
        uuid workspace_id FK
        uuid created_by FK
        string title
        string description
        numeric amount
        enum type "income | expense | transfer"
        string category
        timestamp transaction_date
    }

    BUDGETS {
        uuid id PK
        uuid workspace_id FK
        string category
        numeric allocated_amount
        numeric spent_amount
        string month_year
        string color
    }

    BILLS {
        uuid id PK
        uuid workspace_id FK
        string name
        string category
        numeric amount
        enum type "periodic | non-periodic"
        enum period "month | year"
        date due_date
        string payment_method
        enum status "unpaid | paid"
    }

    LOANS {
        uuid id PK
        uuid workspace_id FK
        enum type "loan | borrowing | lending"
        string title_or_counterparty
        numeric principal_amount
        numeric interest_rate_apr
        numeric total_amount
        numeric already_paid_amount
        date due_date
        enum status "active | near_payoff | paid_off"
    }

    LOAN_PAYMENTS {
        uuid id PK
        uuid loan_id FK
        numeric payment_amount
        date payment_date
        string notes
    }

    GOALS {
        uuid id PK
        uuid workspace_id FK
        string title
        numeric target_amount
        numeric current_amount
        date deadline
        string color
    }

    ANALYTICS_SNAPSHOTS {
        uuid id PK
        uuid workspace_id FK
        jsonb predicted_cashflow
        jsonb anomaly_flags
        jsonb category_distribution
        timestamp generated_at
    }
```

---

## 3. Database Schema Specification (Supabase DDL)

Below is the complete SQL schema ready to execute in the **Supabase SQL Editor**:

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. ENUM TYPES
CREATE TYPE workspace_type AS ENUM ('individual', 'group_family');
CREATE TYPE member_role AS ENUM ('owner', 'admin', 'member', 'viewer');
CREATE TYPE wallet_type AS ENUM ('bank', 'card', 'wallet', 'cash');
CREATE TYPE transaction_type AS ENUM ('income', 'expense', 'transfer');
CREATE TYPE bill_recurrence AS ENUM ('periodic', 'non-periodic');
CREATE TYPE bill_period AS ENUM ('month', 'year');
CREATE TYPE bill_status AS ENUM ('unpaid', 'paid');
CREATE TYPE loan_record_type AS ENUM ('loan', 'borrowing', 'lending');
CREATE TYPE loan_status AS ENUM ('active', 'near_payoff', 'paid_off');

-- 2. USER PROFILES (Synchronized with Supabase auth.users)
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    display_name TEXT,
    avatar_url TEXT,
    default_currency TEXT DEFAULT 'INR',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Domain constraint: Google @gmail.com only
ALTER TABLE public.profiles 
ADD CONSTRAINT check_gmail_domain CHECK (email ILIKE '%@gmail.com');

-- 3. WORKSPACES (Supports "Individual" and "Group · Family")
CREATE TABLE public.workspaces (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    type workspace_type NOT NULL DEFAULT 'individual',
    owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. WORKSPACE MEMBERSHIP (RBAC)
CREATE TABLE public.workspace_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    role member_role NOT NULL DEFAULT 'member',
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (workspace_id, user_id)
);

-- 5. WALLETS / FINANCIAL ACCOUNTS
CREATE TABLE public.wallets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    type wallet_type NOT NULL DEFAULT 'bank',
    balance NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    currency TEXT NOT NULL DEFAULT 'INR',
    color TEXT DEFAULT '#00c957',
    icon_name TEXT DEFAULT 'bank',
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. TRANSACTIONS
CREATE TABLE public.transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE CASCADE,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    amount NUMERIC(14, 2) NOT NULL,
    type transaction_type NOT NULL,
    category TEXT NOT NULL,
    transaction_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. MONTHLY BUDGETS
CREATE TABLE public.budgets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    allocated_amount NUMERIC(12, 2) NOT NULL,
    spent_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    month_year TEXT NOT NULL, -- e.g. '2026-11'
    color TEXT DEFAULT '#00c957',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (workspace_id, category, month_year)
);

-- 8. UPCOMING BILLS
CREATE TABLE public.bills (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    type bill_recurrence NOT NULL DEFAULT 'periodic',
    period bill_period DEFAULT 'month',
    due_date DATE NOT NULL,
    payment_method TEXT DEFAULT 'Visa Card',
    status bill_status NOT NULL DEFAULT 'unpaid',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. LOANS, BORROWING & LENDING
CREATE TABLE public.loans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    type loan_record_type NOT NULL, -- 'loan' (institutional), 'borrowing' (private), 'lending' (receivable)
    title_or_counterparty TEXT NOT NULL,
    principal_amount NUMERIC(14, 2) NOT NULL,
    interest_rate_apr NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    already_paid_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(14, 2) NOT NULL,
    due_date TEXT NOT NULL,
    status loan_status NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. LOAN REPAYMENT LOGS
CREATE TABLE public.loan_payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    loan_id UUID NOT NULL REFERENCES public.loans(id) ON DELETE CASCADE,
    payment_amount NUMERIC(14, 2) NOT NULL,
    payment_date TIMESTAMPTZ DEFAULT NOW(),
    notes TEXT
);

-- 11. SAVING GOALS
CREATE TABLE public.goals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    target_amount NUMERIC(14, 2) NOT NULL,
    current_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    deadline DATE,
    color TEXT DEFAULT '#00c957',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. ML & PYTHON ANALYTICS SNAPSHOTS
CREATE TABLE public.analytics_snapshots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    predicted_cashflow JSONB,      -- Output from Pandas/Scikit-Learn time series
    anomaly_flags JSONB,           -- Irregular spending detected by IsolationForest
    category_forecast JSONB,
    generated_at TIMESTAMPTZ DEFAULT NOW()
);

-- INDEXES FOR PERFORMANCE
CREATE INDEX idx_transactions_workspace ON public.transactions(workspace_id, transaction_date DESC);
CREATE INDEX idx_bills_workspace_date ON public.bills(workspace_id, due_date ASC);
CREATE INDEX idx_loans_workspace ON public.loans(workspace_id);
CREATE INDEX idx_members_user ON public.workspace_members(user_id);
```

---

## 4. Row Level Security (RLS) Implementation

Every table strictly enforces data boundary isolation. A user can only access records if they belong to the workspace in `workspace_members`:

```sql
-- Enable RLS across all tables
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loan_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_snapshots ENABLE ROW LEVEL SECURITY;

-- Helper security function: Check membership
CREATE OR REPLACE FUNCTION public.is_workspace_member(ws_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.workspace_members
        WHERE workspace_id = ws_id AND user_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Workspaces Policy
CREATE POLICY "Users can view workspaces they belong to"
ON public.workspaces FOR SELECT
USING (id IN (SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Users can create their own workspaces"
ON public.workspaces FOR INSERT
WITH CHECK (owner_id = auth.uid());

-- Universal Workspace Data Policy (Wallets, Transactions, Bills, Loans, Budgets, Goals)
CREATE POLICY "Workspace Members can view wallets"
ON public.wallets FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace Members can access transactions"
ON public.transactions FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace Members can access bills"
ON public.bills FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace Members can access loans"
ON public.loans FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace Members can access budgets"
ON public.budgets FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace Members can access goals"
ON public.goals FOR ALL USING (public.is_workspace_member(workspace_id));
```

---

## 5. Redis Acceleration & Caching Strategy

```mermaid
flowchart LR
    Request["GET /api/dashboard/summary"] --> CheckCache{"Redis Cache Hit?"}
    CheckCache -->|"YES (Within 5m TTL)"| ReturnFast["Return JSON in <5ms"]
    CheckCache -->|"NO"| DBQuery["Query Supabase PostgreSQL"]
    DBQuery --> StoreCache["Write to Redis (SETEX 300s)"]
    StoreCache --> ReturnResponse["Return to Next.js Client"]

    Mutation["Write Action (New Bill / Loan / Tx)"] --> SaveDB["Write to Supabase"]
    SaveDB --> Invalidate["DEL cache:dashboard:ws_id*"]
```

### Redis Key Schema & TTL Policy

| Key Pattern | Description | TTL | Invalidation Trigger |
| :--- | :--- | :--- | :--- |
| `cache:dash:metrics:<ws_id>` | Dashboard top 4 stats (balance, change, income, expense) | 5 mins | Any new transaction, wallet balance change |
| `cache:dash:spline:<ws_id>` | Balance spline history data points for Recharts | 15 mins | Nightly roll or balance modification |
| `cache:bills:upcoming:<ws_id>` | Formatted bill alerts (overdue, due soon) | 10 mins | Bill status change, payment or new bill |
| `cache:loans:summary:<ws_id>` | Combined debt, private borrowing, capital lending | 10 mins | Loan payment recorded, new loan added |
| `cache:ml:forecast:<ws_id>` | Python ML cashflow prediction array | 60 mins | Run on-demand or daily batch |

---

## 6. Python Analytics Pipeline (FastAPI + Pandas + Scikit-Learn)

```mermaid
sequenceDiagram
    autonumber
    actor User as Next.js Dashboard
    participant API as Next.js API Route
    participant DB as Supabase PostgreSQL
    participant Py as Python FastAPI Service
    participant ML as Pandas / Scikit-Learn Engine

    User->>API: Request AI Cashflow Forecast & Anomaly Detection
    API->>Py: POST /api/v1/predict/cashflow { workspace_id, token }
    Py->>DB: Fetch historical transactions (Pandas DataFrame)
    DB-->>Py: Raw transaction rows (timestamp, amount, category)
    Py->>ML: Run Pandas rolling aggregate & feature engineering
    ML->>ML: LinearRegression / RandomForest / Prophet prediction
    ML->>ML: IsolationForest anomaly detection on spend spikes
    ML-->>Py: Predicted forecast curve (30-day projection)
    Py->>DB: Upsert into analytics_snapshots
    Py-->>API: Return JSON forecast points
    API-->>User: Render Smooth Recharts Spline & AI Alerts
```

### Python Microservice Core Dependencies:
- **FastAPI + Uvicorn**: High-throughput async REST endpoints.
- **Pandas**: Efficient time-series slicing, rolling 7-day/30-day moving averages, category aggregation.
- **NumPy**: Numerical vector operations for loan amortization schedules and APR yields.
- **Scikit-Learn**: 
  - `LinearRegression` / `RandomForestRegressor` for forecasting future balance trajectories.
  - `IsolationForest` for anomaly detection (flagging unusual transactions).
