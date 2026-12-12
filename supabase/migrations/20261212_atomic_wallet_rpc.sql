-- ==============================================================================
-- ATOMIC WALLET RPC FUNCTIONS (Row-level locks via SELECT ... FOR UPDATE)
-- Migration Date: 2026-12-12
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.transfer_between_wallets_atomic(
  p_workspace_id UUID,
  p_user_id UUID,
  p_from_wallet_id UUID,
  p_to_wallet_id UUID,
  p_amount NUMERIC,
  p_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_from RECORD;
  v_to RECORD;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Transfer amount must be positive';
  END IF;
  IF p_from_wallet_id = p_to_wallet_id THEN
    RAISE EXCEPTION 'Source and destination wallets must differ';
  END IF;

  -- Lock in deterministic UUID order to avoid deadlocks
  IF p_from_wallet_id < p_to_wallet_id THEN
    SELECT id, name, balance, is_frozen INTO v_from
    FROM public.wallets WHERE id = p_from_wallet_id AND workspace_id = p_workspace_id FOR UPDATE;
    SELECT id, name, balance, is_frozen INTO v_to
    FROM public.wallets WHERE id = p_to_wallet_id AND workspace_id = p_workspace_id FOR UPDATE;
  ELSE
    SELECT id, name, balance, is_frozen INTO v_to
    FROM public.wallets WHERE id = p_to_wallet_id AND workspace_id = p_workspace_id FOR UPDATE;
    SELECT id, name, balance, is_frozen INTO v_from
    FROM public.wallets WHERE id = p_from_wallet_id AND workspace_id = p_workspace_id FOR UPDATE;
  END IF;

  IF v_from.id IS NULL OR v_to.id IS NULL THEN
    RAISE EXCEPTION 'Source or destination wallet not found';
  END IF;
  IF v_from.is_frozen THEN
    RAISE EXCEPTION 'Source wallet is currently frozen';
  END IF;
  IF v_from.balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient funds in source wallet';
  END IF;

  UPDATE public.wallets
  SET balance = balance - p_amount, updated_at = NOW()
  WHERE id = p_from_wallet_id AND workspace_id = p_workspace_id;

  UPDATE public.wallets
  SET balance = balance + p_amount, updated_at = NOW()
  WHERE id = p_to_wallet_id AND workspace_id = p_workspace_id;

  INSERT INTO public.transactions (
    workspace_id, wallet_id, created_by, title, description, amount, type, category
  ) VALUES (
    p_workspace_id,
    p_from_wallet_id,
    p_user_id,
    'Transfer: ' || v_from.name || ' → ' || v_to.name,
    COALESCE(NULLIF(TRIM(p_note), ''), 'Internal transfer from ' || v_from.name || ' to ' || v_to.name),
    p_amount,
    'transfer',
    'Transfer'
  );

  RETURN jsonb_build_object(
    'ok', TRUE,
    'from_balance', v_from.balance - p_amount,
    'to_balance', v_to.balance + p_amount
  );
END;
$$;
