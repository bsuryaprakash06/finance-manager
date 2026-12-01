-- =============================================================================
-- Finance Manager — Supabase Database Schema
-- =============================================================================
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard/project/_/sql/new
-- Execute in order: 1. Extensions → 2. Enums → 3. Tables → 4. Indexes → 5. RLS
-- =============================================================================

-- 1. ENABLE EXTENSIONS
-- =============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. ENUM TYPES
-- =============================================================================
CREATE TYPE workspace_type AS ENUM ('individual', 'group_family');
CREATE TYPE member_role AS ENUM ('owner', 'admin', 'member', 'viewer');
CREATE TYPE wallet_type AS ENUM ('bank', 'card', 'wallet', 'cash');
CREATE TYPE transaction_type AS ENUM ('income', 'expense', 'transfer');
CREATE TYPE bill_recurrence AS ENUM ('periodic', 'non-periodic');
CREATE TYPE bill_period AS ENUM ('month', 'year');
CREATE TYPE bill_status AS ENUM ('unpaid', 'paid');
CREATE TYPE loan_record_type AS ENUM ('loan', 'borrowing', 'lending');
CREATE TYPE loan_status AS ENUM ('active', 'near_payoff', 'paid_off', 'in_arrears', 'completed');

-- 3. TABLES
-- =============================================================================

-- 3.1 User Profiles (Synced with Supabase auth.users)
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

-- 3.2 Workspaces (Supports "Individual" and "Group · Family")
CREATE TABLE public.workspaces (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    type workspace_type NOT NULL DEFAULT 'individual',
    owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3.3 Workspace Membership (RBAC)
CREATE TABLE public.workspace_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    role member_role NOT NULL DEFAULT 'member',
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (workspace_id, user_id)
);

-- 3.4 Wallets / Financial Accounts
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
    is_frozen BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3.5 Transactions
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

-- 3.6 Monthly Budgets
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

-- 3.7 Upcoming Bills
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
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3.8 Loans, Borrowing & Lending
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

-- 3.9 Loan Repayment Logs
CREATE TABLE public.loan_payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    loan_id UUID NOT NULL REFERENCES public.loans(id) ON DELETE CASCADE,
    payment_amount NUMERIC(14, 2) NOT NULL,
    payment_date TIMESTAMPTZ DEFAULT NOW(),
    notes TEXT
);

-- 3.10 Saving Goals
CREATE TABLE public.goals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    target_amount NUMERIC(14, 2) NOT NULL,
    current_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    deadline DATE,
    color TEXT DEFAULT '#00c957',
    icon_name TEXT DEFAULT 'sparkles',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3.11 ML & Analytics Snapshots
CREATE TABLE public.analytics_snapshots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    predicted_cashflow JSONB,      -- Output from Pandas/Scikit-Learn time series
    anomaly_flags JSONB,           -- Irregular spending detected by IsolationForest
    category_forecast JSONB,
    generated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. INDEXES FOR PERFORMANCE
-- =============================================================================
CREATE INDEX idx_transactions_workspace ON public.transactions(workspace_id, transaction_date DESC);
CREATE INDEX idx_bills_workspace_date ON public.bills(workspace_id, due_date ASC);
CREATE INDEX idx_loans_workspace ON public.loans(workspace_id);
CREATE INDEX idx_members_user ON public.workspace_members(user_id);
CREATE INDEX idx_wallets_workspace ON public.wallets(workspace_id);
CREATE INDEX idx_budgets_workspace_month ON public.budgets(workspace_id, month_year);
CREATE INDEX idx_goals_workspace ON public.goals(workspace_id);

-- 5. ROW LEVEL SECURITY (RLS)
-- =============================================================================

-- Enable RLS on all tables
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

-- Helper function: Check workspace membership
CREATE OR REPLACE FUNCTION public.is_workspace_member(ws_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.workspace_members
        WHERE workspace_id = ws_id AND user_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles: Users can only see their own profile
CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
USING (id = auth.uid());

CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE
USING (id = auth.uid());

-- Workspaces: Users can view workspaces they belong to
CREATE POLICY "Users can view workspaces they belong to"
ON public.workspaces FOR SELECT
USING (id IN (SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Users can create their own workspaces"
ON public.workspaces FOR INSERT
WITH CHECK (owner_id = auth.uid());

-- Workspace Members: Users can view members of their workspaces
CREATE POLICY "Users can view workspace members"
ON public.workspace_members FOR SELECT
USING (workspace_id IN (SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()));

-- Universal Workspace Data Policy (Wallets, Transactions, Bills, Loans, Budgets, Goals)
CREATE POLICY "Workspace Members can access wallets"
ON public.wallets FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace Members can access transactions"
ON public.transactions FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace Members can access bills"
ON public.bills FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace Members can access loans"
ON public.loans FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace Members can access loan_payments"
ON public.loan_payments FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace Members can access budgets"
ON public.budgets FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace Members can access goals"
ON public.goals FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace Members can access analytics_snapshots"
ON public.analytics_snapshots FOR ALL USING (public.is_workspace_member(workspace_id));

-- 6. TRIGGERS FOR updated_at
-- =============================================================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_workspaces_updated_at
    BEFORE UPDATE ON public.workspaces
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_wallets_updated_at
    BEFORE UPDATE ON public.wallets
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_bills_updated_at
    BEFORE UPDATE ON public.bills
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_loans_updated_at
    BEFORE UPDATE ON public.loans
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_goals_updated_at
    BEFORE UPDATE ON public.goals
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 7. REALTIME PUBLICATION (for live sync)
-- =============================================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.wallets;
ALTER PUBLICATION supabase_realtime ADD TABLE public.transactions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.budgets;
ALTER PUBLICATION supabase_realtime ADD TABLE public.bills;
ALTER PUBLICATION supabase_realtime ADD TABLE public.loans;
ALTER PUBLICATION supabase_realtime ADD TABLE public.goals;

-- 8. SEED DATA (Optional - Run after user signs up)
-- =============================================================================
-- This will be inserted via the API when user first creates workspace
-- See src/lib/db/workspace.ts for auto-creation logic