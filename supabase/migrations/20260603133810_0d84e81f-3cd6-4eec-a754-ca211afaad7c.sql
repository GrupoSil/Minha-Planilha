ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS expense_kind TEXT;
UPDATE public.transactions SET expense_kind = 'direta' WHERE type = 'expense' AND expense_kind IS NULL;