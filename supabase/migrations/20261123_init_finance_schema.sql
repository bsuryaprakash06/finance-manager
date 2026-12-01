-- ==============================================================================
-- FINANCE MANAGER — COMPLETE POSTGRESQL & SUPABASE MIGRATION SCRIPT
-- Migration Date: 2026-11-23
-- Includes: Enums, Profiles, Multi-tenant Workspaces, Wallets, Transactions,
--           Budgets, Bills, Loans, Goals, ML Snapshots, Triggers & Strict RLS.
-- ==============================================================================

-- Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================================================
-- 1. CUSTOM ENUMS
-- ==============================================================================

DO $$ BEGIN
    CREATE TYPE workspace_type AS ENUM ('individual', 'group_family');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE member_role AS ENUM ('owner', 'admin', 'member', 'viewer');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE wallet_type AS ENUM ('bank', 'card', 'wallet', 'cash', 'investment');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE transaction_type AS ENUM ('income', 'expense', 'transfer');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE bill_recurrence AS ENUM ('periodic', 'non-periodic');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE bill_period AS ENUM ('month', 'year');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE bill_status AS ENUM ('unpaid', 'paid');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE loan_record_type AS ENUM ('loan', 'borrowing', 'lending');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE loan_status AS ENUM ('active', 'near_payoff', 'paid_off');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ==============================================================================
-- 2. USER PROFILES TABLE (Linked with Supabase auth.users)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    display_name TEXT,
    avatar_url TEXT DEFAULT '/11.jpg',
    default_currency TEXT DEFAULT 'INR',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT check_gmail_domain CHECK (email ILIKE '%@gmail.com')
);

-- ==============================================================================
-- 3. WORKSPACES (Multi-Tenancy: "Individual" vs "Group · Family")
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.workspaces (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    type workspace_type NOT NULL DEFAULT 'individual',
    owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 4. WORKSPACE MEMBERSHIP (Role-Based Access Control)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.workspace_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    role member_role NOT NULL DEFAULT 'member',
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (workspace_id, user_id)
);

-- ==============================================================================
-- 5. WALLETS & ACCOUNTS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.wallets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    type wallet_type NOT NULL DEFAULT 'bank',
    balance NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    currency TEXT NOT NULL DEFAULT 'INR',
    color TEXT DEFAULT '#00c957',
    icon_name TEXT DEFAULT 'bank',
    is_default BOOLEAN DEFAULT FALSE,
    is_frozen BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 6. TRANSACTIONS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE CASCADE,
    budget_id UUID,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    amount NUMERIC(14, 2) NOT NULL,
    type transaction_type NOT NULL,
    category TEXT NOT NULL,
    transaction_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 7. MONTHLY BUDGETS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.budgets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    allocated_amount NUMERIC(12, 2) NOT NULL,
    spent_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    month_year TEXT NOT NULL, -- e.g. '2026-11'
    color TEXT DEFAULT '#00c957',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (workspace_id, category, month_year)
);

-- ==============================================================================
-- 8. UPCOMING BILLS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.bills (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    type bill_recurrence NOT NULL DEFAULT 'periodic',
    period bill_period DEFAULT 'month',
    due_date DATE NOT NULL,
    payment_method TEXT DEFAULT 'Visa Platinum (4242)',
    status bill_status NOT NULL DEFAULT 'unpaid',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 9. LOANS, BORROWING & LENDING
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.loans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    type loan_record_type NOT NULL,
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

-- Loan Payments History
CREATE TABLE IF NOT EXISTS public.loan_payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    loan_id UUID NOT NULL REFERENCES public.loans(id) ON DELETE CASCADE,
    payment_amount NUMERIC(14, 2) NOT NULL,
    payment_date TIMESTAMPTZ DEFAULT NOW(),
    notes TEXT
);

-- ==============================================================================
-- 10. SAVING GOALS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.goals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    target_amount NUMERIC(14, 2) NOT NULL,
    current_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    deadline DATE,
    color TEXT DEFAULT '#00c957',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 11. ML ANALYTICS SNAPSHOTS (Fed by Python Service: Pandas / Scikit-Learn)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.analytics_snapshots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    predicted_cashflow JSONB, -- Array of 30-day forecast points
    anomaly_flags JSONB,      -- IsolationForest detected irregularities
    category_forecast JSONB,
    generated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 12. PERFORMANCE INDEXES
-- ==============================================================================

CREATE INDEX IF NOT EXISTS idx_transactions_ws_date ON public.transactions(workspace_id, transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_bills_ws_duedate ON public.bills(workspace_id, due_date ASC);
CREATE INDEX IF NOT EXISTS idx_loans_ws ON public.loans(workspace_id);
CREATE INDEX IF NOT EXISTS idx_members_user ON public.workspace_members(user_id);
CREATE INDEX IF NOT EXISTS idx_wallets_ws ON public.wallets(workspace_id);

-- ==============================================================================
-- 12B. PRIVATE ACCESS ALLOWLIST (Enforced at Database Level)
-- ==============================================================================
-- Insert your own personal @gmail.com (and any approved family emails) here
-- after running this migration:
--   INSERT INTO public.allowed_emails (email) VALUES ('your.email@gmail.com');
CREATE TABLE IF NOT EXISTS public.allowed_emails (
    email TEXT PRIMARY KEY,
    role_label TEXT DEFAULT 'owner',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.allowed_emails ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 13. AUTOMATIC PROFILE CREATION TRIGGER ON AUTH SIGN-UP
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    new_ws_id UUID;
    clean_name TEXT;
    is_allowed BOOLEAN;
BEGIN
    SELECT EXISTS (
        SELECT 1 FROM public.allowed_emails
        WHERE LOWER(email) = LOWER(new.email)
    ) INTO is_allowed;

    IF NOT is_allowed THEN
        RAISE EXCEPTION 'Unauthorized: this private Finance Manager instance is restricted to allowlisted accounts only.';
    END IF;

    clean_name := COALESCE(
        new.raw_user_meta_data->>'full_name',
        split_part(new.email, '@', 1)
    );

    -- 1. Create Profile
    INSERT INTO public.profiles (id, email, display_name, avatar_url)
    VALUES (new.id, new.email, clean_name, COALESCE(new.raw_user_meta_data->>'avatar_url', '/11.jpg'));

    -- 2. Create Initial Individual Workspace
    INSERT INTO public.workspaces (name, type, owner_id)
    VALUES (clean_name || '''s Workspace', 'individual', new.id)
    RETURNING id INTO new_ws_id;

    -- 3. Add User as Owner
    INSERT INTO public.workspace_members (workspace_id, user_id, role)
    VALUES (new_ws_id, new.id, 'owner');

    -- 4. Create Default Wallet
    INSERT INTO public.wallets (workspace_id, name, type, balance, currency, is_default)
    VALUES (new_ws_id, 'Primary Account', 'bank', 0.00, 'INR', TRUE);

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Bind Trigger to auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==============================================================================
-- 14. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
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

-- Helper Function: Check Workspace Membership + Allowlist Enforcement
CREATE OR REPLACE FUNCTION public.is_member_of(ws_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1
        FROM public.workspace_members wm
        JOIN public.profiles p ON p.id = wm.user_id
        JOIN public.allowed_emails ae ON LOWER(ae.email) = LOWER(p.email)
        WHERE wm.workspace_id = ws_id AND wm.user_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles: Users can view & update their own profile
CREATE POLICY "Users view own profile" ON public.profiles FOR SELECT USING (id = auth.uid());
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (id = auth.uid());

-- Workspaces: Members can view workspaces they belong to
CREATE POLICY "Members view workspaces" ON public.workspaces FOR SELECT
USING (id IN (SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Owners update workspace" ON public.workspaces FOR UPDATE
USING (owner_id = auth.uid());

-- Universal Workspace Isolation Policies
CREATE POLICY "Members access wallets" ON public.wallets FOR ALL USING (public.is_member_of(workspace_id));
CREATE POLICY "Members access transactions" ON public.transactions FOR ALL USING (public.is_member_of(workspace_id));
CREATE POLICY "Members access budgets" ON public.budgets FOR ALL USING (public.is_member_of(workspace_id));
CREATE POLICY "Members access bills" ON public.bills FOR ALL USING (public.is_member_of(workspace_id));
CREATE POLICY "Members access loans" ON public.loans FOR ALL USING (public.is_member_of(workspace_id));
CREATE POLICY "Members access loan payments" ON public.loan_payments FOR ALL 
USING (loan_id IN (SELECT id FROM public.loans WHERE public.is_member_of(workspace_id)));
CREATE POLICY "Members access goals" ON public.goals FOR ALL USING (public.is_member_of(workspace_id));
CREATE POLICY "Members access analytics" ON public.analytics_snapshots FOR ALL USING (public.is_member_of(workspace_id));
